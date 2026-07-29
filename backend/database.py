"""
Database setup: SQLAlchemy engine pointing at the existing SQLite dev.db
Also handles schema migrations (adding new columns if they don't exist).
"""
import os
import sqlite3
from pathlib import Path
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from dotenv import load_dotenv

load_dotenv()

DB_FILE = os.getenv("DATABASE_URL", "../server/prisma/dev.db")

# Resolve relative path from this file's location
BASE_DIR = Path(__file__).parent
DB_PATH = (BASE_DIR / DB_FILE).resolve()

SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def run_migrations():
    """Add new columns to existing tables if they don't already exist."""
    conn = sqlite3.connect(str(DB_PATH))
    cursor = conn.cursor()

    migrations = [
        # Plan table
        ("Plan", "learningStyle", "TEXT DEFAULT 'standard'"),
        ("Plan", "learningStyleConfig", "TEXT DEFAULT '{}'"),
        # DayContent table
        ("DayContent", "videoLinks", "TEXT DEFAULT '[]'"),
        ("DayContent", "score", "INTEGER DEFAULT 0"),
        # LearnerModel table
        ("LearnerModel", "rlState", "TEXT DEFAULT '{}'"),
        ("LearnerModel", "xp", "INTEGER DEFAULT 0"),
        ("LearnerModel", "level", "INTEGER DEFAULT 1"),
        ("LearnerModel", "learningStyle", "TEXT DEFAULT 'standard'"),
    ]

    for table, column, col_def in migrations:
        try:
            cursor.execute(f"ALTER TABLE \"{table}\" ADD COLUMN \"{column}\" {col_def};")
            print(f"[Migration] Added {table}.{column}")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e).lower():
                pass  # Already exists
            else:
                print(f"[Migration] Warning for {table}.{column}: {e}")

    conn.commit()
    conn.close()
    print("[Migration] Schema migration complete.")
