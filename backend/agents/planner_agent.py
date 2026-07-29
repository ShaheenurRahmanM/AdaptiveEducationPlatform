"""
Planner Agent: Generates the curriculum roadmap.
Incorporates Skill Gap detection to shape early days.
Can also adjust the *titles* based on learning style (e.g., Level 1, Chapter 1, Module 1).
"""
import json
from typing import List, Dict, Any
from agents.groq_agent import call_groq, extract_json_array
from agents.skill_gap_agent import detect_skill_gaps

async def generate_roadmap(
    topic: str,
    days: int,
    skill_level: str = "Beginner",
    learner_insights: Dict[str, Any] = None,
    learning_style: str = "standard"
) -> List[Dict[str, Any]]:
    
    insights = learner_insights or {}
    strengths = insights.get("strengths", [])
    weaknesses = insights.get("weaknesses", [])
    memory = insights.get("conceptualGaps", "")
    
    # Pre-flight skill gap check
    gaps = await detect_skill_gaps(topic, strengths, weaknesses)
    gaps_str = "; ".join([f"{g['topic']} ({g['gapDescription']})" for g in gaps]) if gaps else "None"
    
    style_instruction = ""
    if learning_style.lower() == "game":
        style_instruction = "Give the days fun RPG level names (e.g. 'Level 1: The First Steps', 'Boss Battle: Final App')."
    elif learning_style.lower() == "story":
        style_instruction = "Give the days narrative chapter titles (e.g. 'Chapter 1: The Journey Begins')."
    elif learning_style.lower() == "puzzle":
        style_instruction = "Give the days mysterious titles (e.g. 'Mystery 1: The Missing Logic')."
        
    prompt = f"""
    You are an AI Learning Architect. Generate a {days}-day learning roadmap for: "{topic}".
    Target skill level: "{skill_level}".
    
    Detected Learner Skill Gaps: {gaps_str}
    Historical Gaps: {memory}
    
    REQUIREMENT: Address any detected skill gaps directly in Day 1 and Day 2.
    {style_instruction}

    Output MUST be a valid JSON array of exactly {days} objects.
    Each object structure:
    {{ 
      "dayNumber": number, 
      "title": "Short descriptive title", 
      "description": "1-2 sentence overview" 
    }}
    """
    
    out = await call_groq(prompt)
    json_arr = extract_json_array(out)
    
    if json_arr and len(json_arr) > 0:
        return [
            {
                "dayNumber": item.get("dayNumber", i + 1),
                "title": item.get("title", f"Day {i + 1}"),
                "description": item.get("description", "")
            }
            for i, item in enumerate(json_arr[:days])
        ]
        
    # Fallback
    return [
        {"dayNumber": i+1, "title": f"Day {i+1}: Entry {topic}", "description": "Learning..."}
        for i in range(days)
    ]
