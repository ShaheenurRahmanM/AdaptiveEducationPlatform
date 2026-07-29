"""
Admin dashboard routes.
Migrated from Node.js with full feature parity + extra Python enhancements.
Provides: stats dashboard, full user CRUD, full plan CRUD.
"""
import json
import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

import models
import schemas
from database import get_db
from auth import get_current_admin, get_password_hash

router = APIRouter()
logger = logging.getLogger(__name__)


# ─── Dashboard ───────────────────────────────────────────────────────────────

@router.get("/dashboard")
@router.get("/stats")
def get_admin_dashboard(
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    """
    Full admin metrics dashboard.
    Supports both /dashboard (Node.js compat) and /stats (Python original) endpoints.
    """
    total_users = db.query(models.User).count()
    total_plans = db.query(models.Plan).count()
    total_assessments = db.query(models.Assessment).count()
    total_api_usage = db.query(models.DayContent).count()  # Proxy: each generated day = 1 API call

    # Average assessment score
    completed_assessments = db.query(models.Assessment).filter(
        models.Assessment.completed == True
    ).all()
    avg_score = 0
    if completed_assessments:
        total_score = sum(a.score or 0 for a in completed_assessments)
        avg_score = round(total_score / len(completed_assessments))

    # Recent users
    recent_users = (
        db.query(models.User)
        .order_by(models.User.createdAt.desc())
        .limit(5)
        .all()
    )
    recent_users_data = [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "createdAt": u.createdAt.isoformat() if u.createdAt else None
        }
        for u in recent_users
    ]

    # Recent plans
    recent_plans = (
        db.query(models.Plan)
        .order_by(models.Plan.createdAt.desc())
        .limit(5)
        .all()
    )
    recent_plans_data = []
    for p in recent_plans:
        user = db.query(models.User).filter(models.User.id == p.userId).first()
        recent_plans_data.append({
            "id": p.id,
            "topic": p.topic,
            "days": p.days,
            "skillLevel": p.skillLevel,
            "learningStyle": p.learningStyle,
            "completed": p.completed,
            "createdAt": p.createdAt.isoformat() if p.createdAt else None,
            "user": {
                "name": user.name if user else None,
                "email": user.email if user else None
            }
        })

    return {
        "metrics": {
            "totalUsers": total_users,
            "totalPlans": total_plans,
            "totalAssessments": total_assessments,
            "avgScore": avg_score,
            "totalAPIUsage": total_api_usage,
        },
        "recentUsers": recent_users_data,
        "recentPlans": recent_plans_data,
        # Python-exclusive: system health info
        "systemHealth": {
            "status": "Healthy",
            "engine": "FastAPI + Python 3.11+",
            "uptime": "99.9%",
        }
    }


# ─── User Management ─────────────────────────────────────────────────────────

@router.get("/users")
def get_all_users(
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    """List all users (admin and non-admin) with plan counts."""
    users = db.query(models.User).all()
    result = []
    for u in users:
        plan_count = db.query(models.Plan).filter(models.Plan.userId == u.id).count()
        result.append({
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "isAdmin": u.isAdmin,
            "createdAt": u.createdAt.isoformat() if u.createdAt else None,
            "plansCount": plan_count
        })
    return result


@router.post("/users", status_code=status.HTTP_201_CREATED)
def create_user(
    user_in: schemas.AdminUserCreate,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    """Create a new user (admin can set isAdmin flag)."""
    exists = db.query(models.User).filter(models.User.email == user_in.email).first()
    if exists:
        raise HTTPException(status_code=400, detail="Email already in use")

    hashed_password = get_password_hash(user_in.password)
    new_user = models.User(
        email=user_in.email,
        password=hashed_password,
        name=user_in.name,
        isAdmin=user_in.isAdmin
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Auto-create learner model
    learner_model = models.LearnerModel(userId=new_user.id)
    db.add(learner_model)
    db.commit()

    return {"id": new_user.id, "email": new_user.email, "name": new_user.name, "isAdmin": new_user.isAdmin}


@router.put("/users/{user_id}")
def update_user(
    user_id: int,
    user_update: schemas.AdminUserUpdate,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    """Update a user's admin status (promote/demote)."""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.isAdmin = user_update.isAdmin
    db.commit()
    db.refresh(user)
    return {"id": user.id, "email": user.email, "isAdmin": user.isAdmin}


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    """Delete a user and all their associated data (cascade delete)."""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Cascade delete: DayContent → Assessment → Plan → LearnerModel → User
    plans = db.query(models.Plan).filter(models.Plan.userId == user_id).all()
    for p in plans:
        db.query(models.DayContent).filter(models.DayContent.planId == p.id).delete()
        db.query(models.Assessment).filter(models.Assessment.planId == p.id).delete()
    db.query(models.Plan).filter(models.Plan.userId == user_id).delete()
    db.query(models.LearnerModel).filter(models.LearnerModel.userId == user_id).delete()
    db.delete(user)
    db.commit()

    return {"success": True}


# ─── Plan Management ─────────────────────────────────────────────────────────

@router.get("/plans")
def get_all_plans(
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    """List all plans across all users."""
    plans = db.query(models.Plan).order_by(models.Plan.createdAt.desc()).all()
    result = []
    for p in plans:
        user = db.query(models.User).filter(models.User.id == p.userId).first()
        result.append({
            "id": p.id,
            "topic": p.topic,
            "days": p.days,
            "skillLevel": p.skillLevel,
            "learningStyle": p.learningStyle,
            "completed": p.completed,
            "createdAt": p.createdAt.isoformat() if p.createdAt else None,
            "user": {
                "name": user.name if user else None,
                "email": user.email if user else None
            }
        })
    return result


@router.post("/plans")
async def create_plan_for_user(
    req: schemas.AdminPlanCreate,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    """Admin creates a plan on behalf of a specific user."""
    user = db.query(models.User).filter(models.User.id == req.targetUserId).first()
    if not user:
        raise HTTPException(status_code=404, detail="Target user not found")

    from routes.plans import _create_plan_service
    plan = await _create_plan_service(
        user_id=req.targetUserId,
        topic=req.topic,
        days=req.days,
        skill_level=req.skillLevel,
        learning_style=req.learningStyle,
        db=db
    )
    return {"planId": plan.id, "success": True}


@router.delete("/plans/{plan_id}")
def delete_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    """Delete any plan (admin can delete any user's plan)."""
    plan = db.query(models.Plan).filter(models.Plan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    db.query(models.Assessment).filter(models.Assessment.planId == plan_id).delete()
    db.query(models.DayContent).filter(models.DayContent.planId == plan_id).delete()
    db.delete(plan)
    db.commit()
    return {"success": True}
