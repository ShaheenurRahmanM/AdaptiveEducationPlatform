"""
SQLAlchemy ORM models mirroring the Prisma schema + new fields.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, Float, DateTime, ForeignKey, Text, TypeDecorator
from sqlalchemy.orm import relationship
from database import Base


class PrismaDateTime(TypeDecorator):
    """
    Transparently converts between Python datetime and Prisma's SQLite 
    integer millisecond representation (or standard string as a fallback).
    """
    impl = Integer
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is not None:
            if isinstance(value, datetime):
                return int(value.timestamp() * 1000)
            return int(value)
        return None

    def process_result_value(self, value, dialect):
        if value is not None:
            if isinstance(value, (int, float)):
                return datetime.fromtimestamp(value / 1000.0)
            elif isinstance(value, str):
                try:
                    return datetime.fromisoformat(value.replace("Z", "+00:00"))
                except ValueError:
                    pass
        return value


class User(Base):
    __tablename__ = "User"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password = Column(String, nullable=False)
    name = Column(String, nullable=True)
    isAdmin = Column(Boolean, default=False)
    createdAt = Column(PrismaDateTime, default=datetime.utcnow)

    plans = relationship("Plan", back_populates="user")
    learnerModel = relationship("LearnerModel", back_populates="user", uselist=False)


class Plan(Base):
    __tablename__ = "Plan"

    id = Column(Integer, primary_key=True, index=True)
    userId = Column(Integer, ForeignKey("User.id"), nullable=False)
    topic = Column(String, nullable=False)
    days = Column(Integer, nullable=False)
    skillLevel = Column(String, default="Intermediate")
    learningStyle = Column(String, default="standard")
    learningStyleConfig = Column(Text, default="{}")
    createdAt = Column(PrismaDateTime, default=datetime.utcnow)
    completed = Column(Boolean, default=False)

    user = relationship("User", back_populates="plans")
    dayContents = relationship("DayContent", back_populates="plan", order_by="DayContent.dayNumber")
    assessments = relationship("Assessment", back_populates="plan")


class DayContent(Base):
    __tablename__ = "DayContent"

    id = Column(Integer, primary_key=True, index=True)
    planId = Column(Integer, ForeignKey("Plan.id"), nullable=False)
    dayNumber = Column(Integer, nullable=False)
    title = Column(String, nullable=False)
    theory = Column(Text, default="")
    mcq = Column(Text, default="[]")
    practice = Column(Text, default="[]")
    links = Column(Text, default="[]")
    videoLinks = Column(Text, default="[]")
    notes = Column(Text, default="")
    score = Column(Integer, default=0)
    completed = Column(Boolean, default=False)
    createdAt = Column(PrismaDateTime, default=datetime.utcnow)

    plan = relationship("Plan", back_populates="dayContents")


class LearnerModel(Base):
    __tablename__ = "LearnerModel"

    id = Column(Integer, primary_key=True, index=True)
    userId = Column(Integer, ForeignKey("User.id"), unique=True, nullable=False)
    strengths = Column(Text, default="[]")
    weaknesses = Column(Text, default="[]")
    preferences = Column(Text, default="{}")
    conceptualGaps = Column(Text, default="")
    learningPace = Column(Float, default=1.0)
    streak = Column(Integer, default=0)
    lastActivity = Column(PrismaDateTime, default=datetime.utcnow)
    achievements = Column(Text, default="[]")
    rlState = Column(Text, default="{}")
    xp = Column(Integer, default=0)
    level = Column(Integer, default=1)
    learningStyle = Column(String, default="standard")
    lastUpdated = Column(PrismaDateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="learnerModel")


class Assessment(Base):
    __tablename__ = "Assessment"

    id = Column(Integer, primary_key=True, index=True)
    planId = Column(Integer, ForeignKey("Plan.id"), nullable=False)
    title = Column(String, nullable=False)
    questions = Column(Text, nullable=False)
    score = Column(Integer, nullable=True)
    feedback = Column(Text, nullable=True)
    interpretableBasis = Column(Text, nullable=True)
    completed = Column(Boolean, default=False)
    createdAt = Column(PrismaDateTime, default=datetime.utcnow)

    plan = relationship("Plan", back_populates="assessments")
