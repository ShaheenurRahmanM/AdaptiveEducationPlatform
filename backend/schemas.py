"""
Pydantic schemas for all request/response bodies.
"""
from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import datetime


# ─── Auth ──────────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    email: str
    password: str
    name: Optional[str] = None


class UserLogin(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    name: Optional[str]
    isAdmin: bool

    class Config:
        from_attributes = True


class TokenOut(BaseModel):
    token: str
    id: int
    email: str
    name: Optional[str] = None
    isAdmin: bool


# ─── Plans ─────────────────────────────────────────────────────────────────

class PlanCreate(BaseModel):
    topic: str
    days: int
    skillLevel: Optional[str] = "Intermediate"
    learningStyle: Optional[str] = "standard"


class PlanUpdate(BaseModel):
    topic: Optional[str] = None
    days: Optional[int] = None


class DayContentOut(BaseModel):
    id: int
    planId: int
    dayNumber: int
    title: str
    theory: str
    mcq: str
    practice: str
    links: Optional[str] = "[]"
    videoLinks: Optional[str] = "[]"
    notes: Optional[str] = ""
    score: Optional[int] = 0
    completed: bool

    class Config:
        from_attributes = True


class PlanOut(BaseModel):
    id: int
    userId: int
    topic: str
    days: int
    skillLevel: str
    learningStyle: str
    completed: bool
    createdAt: datetime
    dayContents: List[DayContentOut] = []

    class Config:
        from_attributes = True


class CompleteDayRequest(BaseModel):
    dayNumber: int
    quizScore: int = 0


class NotesRequest(BaseModel):
    notes: str


class FeedbackRequest(BaseModel):
    dayNumber: int
    struggled: bool


# ─── Assessment ─────────────────────────────────────────────────────────────

class AssessmentOut(BaseModel):
    id: int
    planId: int
    title: str
    questions: str
    score: Optional[int]
    feedback: Optional[str]
    interpretableBasis: Optional[str]
    completed: bool

    class Config:
        from_attributes = True


class SubmitAnswerItem(BaseModel):
    questionIndex: int
    answer: str


class SubmitAssessmentRequest(BaseModel):
    answers: List[SubmitAnswerItem]


# ─── AI Tutor ───────────────────────────────────────────────────────────────

class TutorMessageRequest(BaseModel):
    message: str
    context: Optional[str] = None           # lesson context (from Node.js client)
    history: Optional[List[Dict[str, str]]] = []


# ─── Admin ──────────────────────────────────────────────────────────────────

class AdminUserCreate(BaseModel):
    email: str
    password: str
    name: Optional[str] = None
    isAdmin: bool = False


class AdminUserUpdate(BaseModel):
    isAdmin: bool


class AdminPlanAssign(BaseModel):
    userId: int
    topic: str
    days: int
    skillLevel: str = "Intermediate"
    learningStyle: str = "standard"


class AdminPlanCreate(BaseModel):
    """Used by frontend admin panel to create a plan for a specific user."""
    targetUserId: int
    topic: str
    days: int
    skillLevel: str = "Intermediate"
    learningStyle: str = "standard"
