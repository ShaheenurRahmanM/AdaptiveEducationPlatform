"""
Assessment Agent: Generates comprehensive assessments and uses AI
to dynamically evaluate both MCQ and open-ended text answers.
"""
import json
from typing import Dict, Any, List
from agents.groq_agent import call_groq, extract_json

async def generate_assessment(
    topic: str,
    skill_level: str,
    model_insights: str,
    learning_style: str = "standard"
) -> Dict[str, Any]:
    
    style_rule = ""
    if learning_style == "game":
        style_rule = "Frame the questions as Boss Battle challenges."
    elif learning_style == "story":
        style_rule = "Frame the questions as narrative plot points."
    elif learning_style == "puzzle":
        style_rule = "Frame the questions as riddles or logic puzzles."

    prompt = f"""
    You are an AI Assessment Specialist. Create a deep, high-fidelity assessment for: "{topic}" at a "{skill_level}" level.
    
    Context from Learner Model:
    {model_insights}
    
    Requirements:
    1. EXACTLY 8 multiple choice questions (mcq) and 2 open-ended conceptual questions.
    2. Provide detailed, interpretable explanations for every answer.
    3. {style_rule}

    Output format MUST be EXACTLY this JSON structure:
    {{
      "title": "Assessment Title",
      "questions": [
        {{
          "question": "Question text...",
          "type": "mcq",
          "options": ["A", "B", "C", "D"],
          "correctAnswer": "The exact string from options",
          "explanation": "Why..."
        }},
        {{
          "question": "Open ended question text...",
          "type": "open-ended",
          "correctAnswer": "What a good answer should contain conceptually",
          "explanation": "Why this concept matters"
        }}
      ]
    }}
    """
    try:
        out = await call_groq(prompt, json_mode=True)
        data = extract_json(out, fallback={})
        return {
            "title": data.get("title", f"Assessment for {topic}"),
            "questions": data.get("questions", [])
        }
    except Exception as e:
        print(f"[AssessmentAgent] Gen Error: {e}")
        return {"title": f"Assessment: {topic}", "questions": []}


async def evaluate_assessment_answers(
    questions: List[Dict[str, Any]],
    user_answers: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Evaluates learner submissions dynamically. 
    user_answers: [{"questionIndex": i, "answer": "..."}]
    """
    eval_prompt = f"""
    You are an AI Proctor. Evaluate a learner's performance on this assessment.
    
    Questions and Rubric:
    {json.dumps(questions, indent=2)}
    
    Learner's Submissions:
    {json.dumps(user_answers, indent=2)}
    
    Task:
    1. For 'mcq', check if the semantic choice matches exactly.
    2. For 'open-ended', evaluate if the learner demonstrates conceptual mastery even if phrasing differs. Give partial credit if needed.
    3. Calculate final score out of 100.
    4. Provide a constructive feedback summary.

    Output MUST be pure JSON:
    {{
      "score": 85,
      "basis": "Detailed explanation of the marking..."
    }}
    """
    try:
        out = await call_groq(eval_prompt, json_mode=True)
        data = extract_json(out, fallback={})
        return {
            "score": int(data.get("score", 0)),
            "basis": str(data.get("basis", ""))
        }
    except Exception as e:
        print(f"[AssessmentAgent] Eval Error: {e}")
        return {"score": 0, "basis": "Evaluation failed to process."}
