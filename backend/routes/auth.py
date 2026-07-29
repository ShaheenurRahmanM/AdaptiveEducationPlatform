"""
Auth routes: Register, Login, Me
"""
from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from auth import (
    verify_password,
    get_password_hash,
    create_access_token,
    get_current_user,
    ACCESS_TOKEN_EXPIRE_MINUTES,
)

router = APIRouter()


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(user_in: schemas.UserRegister, db: Session = Depends(get_db)):
    """Register a new learner. Returns JWT token immediately (auto-login)."""
    user = db.query(models.User).filter(models.User.email == user_in.email).first()
    if user:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = get_password_hash(user_in.password)
    new_user = models.User(
        email=user_in.email,
        password=hashed_password,
        name=user_in.name,
        isAdmin=False
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Auto-create empty learner model
    learner_model = models.LearnerModel(userId=new_user.id)
    db.add(learner_model)
    db.commit()

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"userId": new_user.id, "isAdmin": new_user.isAdmin},
        expires_delta=access_token_expires
    )

    # Return in the same shape as Node.js for frontend compatibility
    return {
        "token": access_token,
        "id": new_user.id,
        "email": new_user.email,
        "name": new_user.name,
        "isAdmin": new_user.isAdmin,
    }


@router.post("/login")
def login(user_in: schemas.UserLogin, db: Session = Depends(get_db)):
    """Authenticate user, return JWT token."""
    user = db.query(models.User).filter(models.User.email == user_in.email).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not verify_password(user_in.password, user.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"userId": user.id, "isAdmin": user.isAdmin},
        expires_delta=access_token_expires
    )

    # Return in the same shape as Node.js for frontend compatibility
    return {
        "token": access_token,
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "isAdmin": user.isAdmin,
    }


@router.get("/me", response_model=schemas.UserOut)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    """Return the currently authenticated user's profile."""
    return current_user
