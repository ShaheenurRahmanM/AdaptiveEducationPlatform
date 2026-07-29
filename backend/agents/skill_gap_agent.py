"""
Skill Gap Agent: Detects missing prerequisites before a learner starts a topic.
"""
from typing import List, Dict, Any
from agents.groq_agent import call_groq, extract_json_array


async def detect_skill_gaps(
    topic: str,
    strengths: List[str],
    weaknesses: List[str]
) -> List[Dict[str, str]]:
    """
    Analyzes a learner's profile against a new topic to find critical missing skills.
    Returns a list of {"topic": str, "gapDescription": str}
    """
    prompt = f"""
    You are an AI Educational Diagnostician. 
    A learner wants to study: "{topic}".
    
    Their known Strengths: {strengths}
    Their known Weaknesses: {weaknesses}
    
    Task: Identify exactly 2 critical prerequisite skill gaps this learner likely has before starting "{topic}".
    Output MUST be a raw JSON array of objects. Exactly 2 objects. No markdown formatting.
    
    Format:
    [
      {{
        "topic": "Name of the missing prerequisite skill",
        "gapDescription": "Why they need to learn this first"
      }}
    ]
    """
    try:
        out = await call_groq(prompt)
        gaps = extract_json_array(out)
        if gaps and isinstance(gaps, list):
            return gaps[:2]
        return []
    except Exception as e:
        print(f"[SkillGapAgent] Error: {e}")
        return []
