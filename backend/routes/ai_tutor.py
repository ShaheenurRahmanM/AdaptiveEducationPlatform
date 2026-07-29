"""
AI Tutor chat route.
Migrated from Node.js with full feature parity:
  - Context-aware system prompt using learner model
  - Conversation history support
  - Auto plan-creation detection (Node.js feature ported to Python)
Named persona: Aura (Python exclusive)
"""
import re
import json
import logging
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from auth import get_current_user
from agents.groq_agent import call_groq

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post("/")
@router.post("/chat")
async def chat_with_tutor(
    req: schemas.TutorMessageRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Conversational AI Tutor endpoint.

    Supports two calling conventions:
      - Node.js style: { message, context }  (context = current lesson text)
      - Python style:  { message, history }  (history = conversation turns)

    Special feature (ported from Node.js):
      If the AI response contains __CREATE_PLAN_{...}__ it automatically
      creates a new learning plan for the user.
    """
    learner_model = db.query(models.LearnerModel).filter(
        models.LearnerModel.userId == current_user.id
    ).first()

    strengths = learner_model.strengths if learner_model else "[]"
    weaknesses = learner_model.weaknesses if learner_model else "[]"
    xp = learner_model.xp if learner_model else 0
    level = learner_model.level if learner_model else 1

    # Build system prompt — include lesson context if provided (Node.js client behaviour)
    context_block = ""
    if req.context:
        context_block = (
            f"\n\nCURRENT LESSON CONTEXT:\n"
            f"Use the following information about the current lesson to answer accurately:\n"
            f"{req.context}\n"
        )

    system_prompt = f"""You are **Aura**, the highly intelligent and empathetic AI Mentor for {current_user.name or 'the learner'}.

YOUR PERSONALITY:
- Insightful, encouraging, and slightly witty.
- You don't just give answers; you guide the learner to discover them.
- You use the learner's specific context to make explanations relatable.

LEARNER CONTEXT:
- Name: {current_user.name or 'Learner'}
- Strengths: {strengths}
- Weaknesses: {weaknesses}
- Current XP: {xp} | Level: {level}
{context_block}
GUIDELINES:
1. If they ask conceptual questions, explain them using metaphors related to their strengths.
2. If they struggle (weaknesses), be extra patient and break things down into tiny steps.
3. Use Markdown for formatting. NEVER use HTML tags.
4. If asked 'Who are you?', introduce yourself as Aura, their personal Elevare Mentor.

ACTION DETECTION:
If the user explicitly asks to create a learning plan, course, or roadmap (e.g., 'Create a 10 day plan for Python'),
you MUST append a special JSON tag at the VERY end of your response:
__CREATE_PLAN_{{"topic":"...","days":...,"skillLevel":"...","learningStyle":"standard"}}__
Do NOT include any text AFTER this tag. Ensure topics are specific."""

    # Build prompt with conversation history
    history_str = ""
    for msg in (req.history or [])[-6:]:  # Last 6 turns to stay within context limit
        role = msg.get("role", "user").capitalize()
        content = msg.get("content", "")
        history_str += f"{role}: {content}\n\n"

    prompt = f"{history_str}User: {req.message}"

    try:
        reply = await call_groq(prompt=prompt, system_prompt=system_prompt)

        # ── Auto Plan Creation Detection (ported from Node.js) ──────────────
        plan_match = re.search(r'__CREATE_PLAN_(\{[\s\S]*?\})__', reply)
        if plan_match:
            try:
                plan_data = json.loads(plan_match.group(1))
                topic = plan_data.get("topic", "New Topic")
                days = int(plan_data.get("days", 7))
                skill_level = plan_data.get("skillLevel", "Intermediate")
                learning_style = plan_data.get("learningStyle", "standard")

                logger.info(f"[AuraTutor] Auto plan creation detected: '{topic}' for {days} days")

                # Import here to avoid circular dependency
                from routes.plans import _create_plan_service
                await _create_plan_service(
                    user_id=current_user.id,
                    topic=topic,
                    days=days,
                    skill_level=skill_level,
                    learning_style=learning_style,
                    db=db
                )

                # Clean the tag from the reply
                reply = reply.replace(plan_match.group(0), "").strip()
                if "Success!" not in reply and "success" not in reply.lower():
                    reply += (
                        f"\n\n✅ **Success!** I've created your new learning plan: **{topic}**. "
                        f"You can find it on your dashboard now."
                    )
            except Exception as parse_err:
                logger.error(f"[AuraTutor] Failed to parse plan tag: {parse_err}")

        return {"reply": reply}

    except Exception as e:
        logger.error(f"[AuraTutor] Error: {e}")
        return {"reply": f"I'm sorry, I encountered an error: {str(e)}. Please try again."}
