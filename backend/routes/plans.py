"""
Core Plans Router:
Orchestrates PlannerAgent, ContentStyleAgent, RLAgent, and YouTubeAgent.
Migrated from Node.js Express + all Python-exclusive advanced features retained.
"""
import json
import logging
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from auth import get_current_user

# Agents
from agents.planner_agent import generate_roadmap
from agents.content_style_agent import generate_day_content_styled
from agents.youtube_agent import get_youtube_video_links
from agents.rl_agent import get_rl_recommendation, update_rl_after_day, get_recommended_next_topic, _get_state_key
from agents.learner_model_agent import analyze_learner_progress
from agents.assessment_agent import generate_assessment, evaluate_assessment_answers
from agents.motivation_agent import generate_motivation_nudge
from agents.skill_gap_agent import detect_skill_gaps

router = APIRouter()

logger = logging.getLogger(__name__)


# ─── Helpers ────────────────────────────────────────────────────────────────

def ensure_str(val) -> str:
    """Ensure a value is a JSON string (not a Python object)."""
    if isinstance(val, str):
        return val
    return json.dumps(val or [])


async def _create_plan_service(
    user_id: int,
    topic: str,
    days: int,
    skill_level: str,
    learning_style: str,
    db: Session
) -> models.Plan:
    """
    Shared service to create a plan (used by both the API route and AI Tutor auto-creation).
    Implements caching: if a fully-generated plan for the same topic+level+style exists, copy it.
    """
    logger.info(f"[PlansService] Creating plan: topic='{topic}', days={days}, level={skill_level}, style={learning_style}")

    plan = models.Plan(
        userId=user_id,
        topic=topic,
        days=days,
        skillLevel=skill_level,
        learningStyle=learning_style,
        learningStyleConfig="{}"
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)

    # Fetch learner model for context-aware roadmap generation
    learner_model = db.query(models.LearnerModel).filter(models.LearnerModel.userId == user_id).first()
    insights = {}
    if learner_model:
        try:
            insights["strengths"] = json.loads(learner_model.strengths)
        except Exception:
            insights["strengths"] = []
        try:
            insights["weaknesses"] = json.loads(learner_model.weaknesses)
        except Exception:
            insights["weaknesses"] = []
        insights["conceptualGaps"] = learner_model.conceptualGaps

    # Check for a cached plan with fully generated content (exact match on topic + level + style)
    existing_plan = db.query(models.Plan).filter(
        models.Plan.topic == topic,
        models.Plan.skillLevel == skill_level,
        models.Plan.learningStyle == learning_style,
        models.Plan.id != plan.id
    ).first()

    copied = False
    if existing_plan:
        existing_days = (
            db.query(models.DayContent)
            .filter(models.DayContent.planId == existing_plan.id)
            .order_by(models.DayContent.dayNumber)
            .all()
        )
        if len(existing_days) >= days and existing_days[0].theory:
            logger.info(f"[PlansService] Cache hit for '{topic}'. Copying {days} days.")
            for ed in existing_days[:days]:
                new_day = models.DayContent(
                    planId=plan.id,
                    dayNumber=ed.dayNumber,
                    title=ed.title,
                    theory=ed.theory,
                    mcq=ed.mcq,
                    practice=ed.practice,
                    links=ed.links,
                    videoLinks=ed.videoLinks,
                    completed=False
                )
                db.add(new_day)
            db.commit()
            copied = True

    if not copied:
        logger.info(f"[PlansService] Cache miss for '{topic}'. Generating AI roadmap...")
        roadmap = await generate_roadmap(
            topic=topic,
            days=days,
            skill_level=skill_level,
            learner_insights=insights,
            learning_style=learning_style
        )
        for idx, item in enumerate(roadmap[:days]):
            db_day = models.DayContent(
                planId=plan.id,
                dayNumber=item.get("dayNumber", idx + 1),
                title=item.get("title", f"Day {idx + 1}"),
                theory="",
                mcq="[]",
                practice="[]",
                links="[]",
                videoLinks="[]",
                completed=False
            )
            db.add(db_day)
        db.commit()

    return plan


# ─── Plan CRUD ───────────────────────────────────────────────────────────────

@router.post("/", response_model=dict)
async def create_plan(
    req: schemas.PlanCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Creates a new learning plan and generates the AI-powered outline (roadmap)."""
    plan = await _create_plan_service(
        user_id=current_user.id,
        topic=req.topic,
        days=req.days,
        skill_level=req.skillLevel or "Intermediate",
        learning_style=req.learningStyle or "standard",
        db=db
    )
    return {"planId": plan.id}


@router.get("/", response_model=list[schemas.PlanOut])
def get_plans(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """List all learning plans for the current user."""
    plans = db.query(models.Plan).filter(models.Plan.userId == current_user.id).all()
    for p in plans:
        _ = p.dayContents  # Force lazy load
    return plans


@router.put("/{planId}")
def update_plan(
    planId: int,
    req: schemas.PlanUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Update a plan's topic or days count."""
    plan = db.query(models.Plan).filter(
        models.Plan.id == planId,
        models.Plan.userId == current_user.id
    ).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    if req.topic is not None:
        plan.topic = req.topic
    if req.days is not None:
        plan.days = req.days
    db.commit()
    db.refresh(plan)
    return plan


@router.delete("/{planId}")
def delete_plan(
    planId: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Delete a plan and all its associated day contents and assessments."""
    plan = db.query(models.Plan).filter(
        models.Plan.id == planId,
        models.Plan.userId == current_user.id
    ).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    db.query(models.DayContent).filter(models.DayContent.planId == plan.id).delete()
    db.query(models.Assessment).filter(models.Assessment.planId == plan.id).delete()
    db.delete(plan)
    db.commit()
    return {"ok": True}


# ─── Learner Model ────────────────────────────────────────────────────────────

@router.get("/model")
async def get_model(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Return the current user's full Learner Model profile + motivation nudge + RL next topic."""
    user = db.query(models.User).filter(models.User.id == current_user.id).first()
    l_model = db.query(models.LearnerModel).filter(models.LearnerModel.userId == current_user.id).first()

    if not l_model:
        l_model = models.LearnerModel(userId=current_user.id)
        db.add(l_model)
        db.commit()
        db.refresh(l_model)

    latest_plan = (
        db.query(models.Plan)
        .filter(models.Plan.userId == current_user.id)
        .order_by(models.Plan.createdAt.desc())
        .first()
    )

    # Motivation nudge
    nudge = await generate_motivation_nudge(
        user_name=user.name.split(" ")[0] if user.name else "Learner",
        streak=l_model.streak,
        day_diff=1,
        recent_score=80,
        xp=l_model.xp,
        level=l_model.level
    )

    # RL-driven next topic recommendation
    recommended_next = None
    if latest_plan:
        recommended_next = get_recommended_next_topic(
            l_model.rlState, latest_plan.topic, latest_plan.skillLevel
        )
    if not recommended_next:
        recommended_next = "Keep going! Review your recent days."

    # Skill gap detection for the most recent plan
    gaps = []
    if latest_plan:
        try:
            strengths = json.loads(l_model.strengths or "[]")
            weaknesses = json.loads(l_model.weaknesses or "[]")
            gaps = await detect_skill_gaps(latest_plan.topic, strengths, weaknesses)
        except Exception as e:
            logger.warning(f"[Model] Skill gap detection failed: {e}")

    return {
        "id": l_model.id,
        "strengths": l_model.strengths,
        "weaknesses": l_model.weaknesses,
        "conceptualGaps": l_model.conceptualGaps,
        "learningPace": l_model.learningPace,
        "streak": l_model.streak,
        "xp": l_model.xp,
        "level": l_model.level,
        "achievements": l_model.achievements,
        "lastActivity": l_model.lastActivity.isoformat() if l_model.lastActivity else None,
        "motivation": nudge,
        "recommendedNext": recommended_next,
        "skillGaps": gaps
    }


# ─── Single Plan ─────────────────────────────────────────────────────────────

@router.get("/{planId}", response_model=schemas.PlanOut)
def get_plan(
    planId: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get a single plan with all its day content stubs."""
    plan = db.query(models.Plan).filter(
        models.Plan.id == planId,
        models.Plan.userId == current_user.id
    ).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    return plan


# ─── Day Content ──────────────────────────────────────────────────────────────

@router.get("/{planId}/day/{dayNumber}")
async def get_day_content(
    planId: int,
    dayNumber: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Fetch or lazily generate a day's lesson content.
    Integrates: RL Agent (content depth/pace), ContentStyleAgent (6 learning styles),
    YouTubeAgent (video recommendations), and adaptive review logic.
    """
    plan = db.query(models.Plan).filter(
        models.Plan.id == planId,
        models.Plan.userId == current_user.id
    ).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    day = db.query(models.DayContent).filter(
        models.DayContent.planId == planId,
        models.DayContent.dayNumber == dayNumber
    ).first()
    if not day:
        raise HTTPException(status_code=404, detail="Day not found")

    # Validate existing content — reject if it's corrupt JSON, HTML, or too short
    is_valid = (
        day.theory
        and len(day.theory) > 300
        and "### " in day.theory
        and not day.theory.strip().startswith("{")
        and not day.theory.strip().startswith("```json")
        and "<div" not in day.theory
        and "<p>" not in day.theory
    )

    if is_valid:
        res = schemas.DayContentOut.model_validate(day).model_dump()
        res["planTopic"] = plan.topic
        res["learningStyle"] = plan.learningStyle
        return res

    # ─── AI Content Generation ─────────────────────────────────────────────

    # Get RL recommendation for this learner state
    l_model = db.query(models.LearnerModel).filter(
        models.LearnerModel.userId == current_user.id
    ).first()
    rl_state = l_model.rlState if l_model else "{}"
    quiz_avg = 80.0 if (l_model and l_model.streak > 0) else 50.0

    rl_action = get_rl_recommendation(
        rl_state_json=rl_state,
        topic=plan.topic,
        skill_level=plan.skillLevel,
        learning_style=plan.learningStyle,
        quiz_avg=quiz_avg
    )
    logger.info(f"[Day {dayNumber}] RL Action: depth={rl_action.get('depth')}, pace={rl_action.get('pace')}")

    # Adaptive review: if previous day score < 60%, trigger a review lesson
    is_review = False
    target_title = day.title

    if dayNumber > 1:
        prev_day = db.query(models.DayContent).filter(
            models.DayContent.planId == planId,
            models.DayContent.dayNumber == dayNumber - 1
        ).first()
        if prev_day and ((prev_day.score or 0) < 60 or rl_action.get("depth") == 1):
            is_review = True
            target_title = prev_day.title
            logger.info(f"[Day {dayNumber}] REVIEW MODE triggered for '{target_title}' (prev score: {prev_day.score})")

    # Fire YouTube search concurrently with content generation
    import asyncio
    yt_task = asyncio.create_task(
        get_youtube_video_links(plan.topic, target_title, dayNumber, plan.skillLevel)
    )

    content = await generate_day_content_styled(
        topic=plan.topic,
        day_title=target_title,
        day_number=dayNumber,
        skill_level=plan.skillLevel,
        learning_style=plan.learningStyle,
        rl_action=rl_action,
        is_review=is_review
    )

    yt_links = await yt_task

    # Persist generated content
    day.theory = content.get("theory", "")
    day.mcq = ensure_str(content.get("mcq", []))
    day.practice = ensure_str(content.get("practice", []))
    day.links = ensure_str(content.get("links", []))
    day.videoLinks = json.dumps(yt_links)

    db.commit()
    db.refresh(day)

    res = schemas.DayContentOut.model_validate(day).model_dump()
    res["planTopic"] = plan.topic
    res["learningStyle"] = plan.learningStyle
    res["rl_action"] = rl_action  # Expose RL context for debugging / frontend display
    return res


# ─── Notes ───────────────────────────────────────────────────────────────────

@router.put("/{planId}/day/{dayNumber}/notes")
def update_notes(
    planId: int,
    dayNumber: int,
    req: schemas.NotesRequest,
    db: Session = Depends(get_db)
):
    """Save personal notes for a specific day."""
    day = db.query(models.DayContent).filter(
        models.DayContent.planId == planId,
        models.DayContent.dayNumber == dayNumber
    ).first()
    if day:
        day.notes = req.notes
        db.commit()
    return {"ok": True}


# ─── Feedback ────────────────────────────────────────────────────────────────

@router.post("/{planId}/feedback")
def submit_feedback(
    planId: int,
    req: schemas.FeedbackRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Handle learner struggle feedback.
    If struggled=True, inserts an extra practice day after the current last day.
    This mirrors the Node.js behaviour exactly.
    """
    if req.struggled:
        plan = db.query(models.Plan).filter(
            models.Plan.id == planId,
            models.Plan.userId == current_user.id
        ).first()
        if not plan:
            raise HTTPException(status_code=404, detail="Plan not found")

        all_days = (
            db.query(models.DayContent)
            .filter(models.DayContent.planId == planId)
            .all()
        )
        if not all_days:
            raise HTTPException(status_code=404, detail="No days found for this plan")

        max_day = max(d.dayNumber for d in all_days)
        new_day_number = max_day + 1

        extra_day = models.DayContent(
            planId=planId,
            dayNumber=new_day_number,
            title=f"Extra Practice for Day {req.dayNumber}",
            theory="",
            mcq="[]",
            practice="[]",
            links="[]",
            videoLinks="[]",
            completed=False
        )
        db.add(extra_day)
        db.commit()
        db.refresh(extra_day)
        logger.info(f"[Feedback] Inserted extra practice day {new_day_number} for plan {planId}")
        return {"created": schemas.DayContentOut.model_validate(extra_day).model_dump()}

    return {"ok": True, "message": "Feedback received"}


# ─── Day Completion ────────────────────────────────────────────────────────────

@router.post("/{planId}/complete-day")
def complete_day(
    planId: int,
    req: schemas.CompleteDayRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Mark a day as complete. Updates:
    - Day score + completed flag
    - Streak logic (carries over from Node.js)
    - XP + Level gamification (Python exclusive)
    - Achievements (score >= 90 → Master badge)
    - RL state update for future content personalization
    - Learner model profile (background task)
    """
    day = db.query(models.DayContent).filter(
        models.DayContent.planId == planId,
        models.DayContent.dayNumber == req.dayNumber
    ).first()
    if not day:
        raise HTTPException(status_code=404, detail="Day not found")

    day.completed = True
    day.score = req.quizScore

    plan = db.query(models.Plan).filter(models.Plan.id == planId).first()
    l_model = db.query(models.LearnerModel).filter(
        models.LearnerModel.userId == current_user.id
    ).first()
    if not l_model:
        l_model = models.LearnerModel(userId=current_user.id)
        db.add(l_model)
        db.commit()
        db.refresh(l_model)

    # ── Streak Logic (matches Node.js behaviour) ───────────────────────────
    from datetime import datetime
    now = datetime.utcnow()
    last_activity = l_model.lastActivity
    day_diff = 0
    if last_activity:
        day_diff = (now - last_activity).days

    new_streak = l_model.streak
    if day_diff == 1:
        new_streak += 1
    elif day_diff > 1:
        new_streak = 1
    elif l_model.streak == 0:
        new_streak = 1

    l_model.streak = new_streak
    l_model.lastActivity = now

    # ── XP & Level Gamification (Python exclusive) ─────────────────────────
    l_model.xp += 100 + req.quizScore  # Base 100 XP + quiz score bonus
    if l_model.xp >= l_model.level * 1000:
        l_model.level += 1
        l_model.xp = 0
        logger.info(f"[Gamification] User {current_user.id} levelled up to {l_model.level}!")

    # ── Achievements ───────────────────────────────────────────────────────
    achievements = []
    try:
        achievements = json.loads(l_model.achievements or "[]")
    except Exception:
        pass

    if req.quizScore >= 90:
        ach = f"Master of Day {req.dayNumber}"
        if ach not in achievements:
            achievements.append(ach)
            l_model.achievements = json.dumps(achievements)

    # ── RL State Update ────────────────────────────────────────────────────
    try:
        state_key = _get_state_key(
            plan.topic, plan.skillLevel, plan.learningStyle, req.quizScore
        )
        new_rl_state = update_rl_after_day(
            rl_state_json=l_model.rlState,
            state_key=state_key,
            action_idx=1,  # Default normal action
            quiz_score=req.quizScore,
            completed=True
        )
        l_model.rlState = new_rl_state
    except Exception as e:
        logger.warning(f"[RL Update Warning]: {e}")

    db.commit()

    # ── Background: Update AI Learner Profile ──────────────────────────────
    async def bg_profile_update():
        from database import SessionLocal
        bg_db = SessionLocal()
        try:
            lm = bg_db.query(models.LearnerModel).filter(
                models.LearnerModel.userId == current_user.id
            ).first()
            if lm:
                cur_mdl = {
                    "strengths": json.loads(lm.strengths) if lm.strengths and lm.strengths != "[]" else [],
                    "weaknesses": json.loads(lm.weaknesses) if lm.weaknesses and lm.weaknesses != "[]" else [],
                    "conceptualGaps": lm.conceptualGaps or "",
                    "learningPace": lm.learningPace or 1.0,
                    "preferences": {}
                }
                new_prof = await analyze_learner_progress(
                    cur_mdl,
                    f"Completed Day {req.dayNumber} of '{plan.topic}'",
                    f"Quiz score: {req.quizScore}/100"
                )
                lm.strengths = json.dumps(new_prof.get("strengths", []))
                lm.weaknesses = json.dumps(new_prof.get("weaknesses", []))
                lm.conceptualGaps = new_prof.get("conceptualGaps", "")
                lm.learningPace = new_prof.get("learningPace", 1.0)
                bg_db.commit()
        except Exception as e:
            logger.error(f"[BgProfileUpdate] Error: {e}")
        finally:
            bg_db.close()

    background_tasks.add_task(bg_profile_update)

    return {
        "ok": True,
        "streak": new_streak,
        "xp": l_model.xp,
        "level": l_model.level,
        "achievements": achievements
    }


# ─── Assessment ────────────────────────────────────────────────────────────────

@router.post("/{planId}/assessment/generate")
async def create_assessment(
    planId: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Generate an adaptive AI assessment for the plan based on learner profile."""
    plan = db.query(models.Plan).filter(models.Plan.id == planId).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    l_model = db.query(models.LearnerModel).filter(
        models.LearnerModel.userId == current_user.id
    ).first()
    insights = f"Strengths: {l_model.strengths}, Gaps: {l_model.conceptualGaps}" if l_model else ""

    assess_data = await generate_assessment(
        plan.topic,
        plan.skillLevel,
        insights,
        plan.learningStyle
    )

    asmnt = models.Assessment(
        planId=planId,
        title=assess_data.get("title", f"Assessment for {plan.topic}"),
        questions=json.dumps(assess_data.get("questions", []))
    )
    db.add(asmnt)
    db.commit()
    db.refresh(asmnt)
    return asmnt


@router.post("/assessment/{assessmentId}/submit")
async def submit_assessment(
    assessmentId: int,
    req: schemas.SubmitAssessmentRequest,
    db: Session = Depends(get_db)
):
    """
    Submit assessment answers. Uses AI to grade open-ended questions.
    If score >= 60, marks the plan as completed.
    """
    asmnt = db.query(models.Assessment).filter(models.Assessment.id == assessmentId).first()
    if not asmnt:
        raise HTTPException(status_code=404, detail="Assessment not found")

    questions = json.loads(asmnt.questions)
    answers_dicts = [{"questionIndex": a.questionIndex, "answer": a.answer} for a in req.answers]

    eval_res = await evaluate_assessment_answers(questions, answers_dicts)
    score = eval_res.get("score", 0)
    basis = eval_res.get("basis", "")
    passed = score >= 60

    asmnt.score = score
    asmnt.interpretableBasis = basis
    asmnt.completed = True

    if passed:
        plan = db.query(models.Plan).filter(models.Plan.id == asmnt.planId).first()
        if plan:
            plan.completed = True

    db.commit()

    res = schemas.AssessmentOut.model_validate(asmnt).model_dump()
    res["passed"] = passed
    return res
