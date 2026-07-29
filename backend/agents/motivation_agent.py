"""
Motivation Agent: Generates daily custom nudges based on streaks, scores, and gamification XP.
"""
import json
from agents.groq_agent import call_groq

async def generate_motivation_nudge(
    user_name: str,
    streak: int,
    day_diff: int,
    recent_score: int,
    xp: int = 0,
    level: int = 1
) -> str:
    """Generate a quick encouraging message."""
    
    context = []
    if streak > 2:
        context.append(f"They are on a 🔥 {streak}-day streak!")
    elif day_diff == 0:
        context.append("They just completed a lesson today.")
    elif day_diff > 3:
        context.append(f"They haven't studied in {day_diff} days. They need gentle encouragement.")
        
    if recent_score >= 90:
        context.append(f"They aced their last assessment with a {recent_score}%!")
    elif recent_score > 0 and recent_score < 60:
        context.append(f"They struggled on their last assessment ({recent_score}%). Reassure them that failure is part of learning.")
        
    if xp > 0:
        context.append(f"They are at Level {level} with {xp} XP.")

    context_str = " ".join(context)
    
    prompt = f"""
    You are an inspiring mentor and coach.
    Learner: {user_name}
    Context: {context_str}
    
    Task: Write a single, punchy, motivating sentence (max 20 words) to display on their dashboard today.
    Do not use quotes. Use emojis if appropriate. Be extremely personalized.
    """
    
    try:
        out = await call_groq(prompt, max_tokens=100)
        return out.strip().strip('"').strip()
    except Exception:
        return f"Keep going, {user_name}! You're doing great."
