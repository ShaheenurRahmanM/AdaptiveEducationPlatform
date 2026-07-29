"""
Learner Model Agent: Continuously updates the learner's profile
based on their day-to-day performance. Also interfaces with the RL agent state.
"""
import json
from typing import Dict, Any
from agents.groq_agent import call_groq, extract_json


async def analyze_learner_progress(
    current_model: Dict[str, Any],
    recent_activity: str,
    performance_metrics: str
) -> Dict[str, Any]:
    """
    Updates strengths, weaknesses, and conceptual gaps based on recent performance.
    """
    prompt = f"""
    You are an AI Educational Profiler.
    
    Current Learner State:
    {json.dumps(current_model, indent=2)}
    
    Recent Activity: {recent_activity}
    Performance: {performance_metrics}
    
    Update their strengths, weaknesses, conceptual gaps, and suggested learning pace.
    Output MUST be a pure JSON object updating these exact fields:
    
    {{
      "strengths": ["list", "of", "updated", "strengths"],
      "weaknesses": ["list", "of", "updated", "weaknesses"],
      "conceptualGaps": "A short sentence summarizing what they are missing.",
      "learningPace": 1.1  // A float between 0.5 (slow) and 1.5 (fast).
    }}
    """
    try:
        out = await call_groq(prompt, json_mode=True)
        parsed = extract_json(out)
        
        # Merge safely
        return {
            "strengths": parsed.get("strengths", current_model.get("strengths", [])),
            "weaknesses": parsed.get("weaknesses", current_model.get("weaknesses", [])),
            "conceptualGaps": parsed.get("conceptualGaps", current_model.get("conceptualGaps", "")),
            "learningPace": float(parsed.get("learningPace", current_model.get("learningPace", 1.0)))
        }
    except Exception as e:
        print(f"[LearnerModelAgent] Error: {e}")
        return current_model
