"""
Content Style Agent: Generates lesson content styled according to
the learner's preferences (Game, Story, Puzzle, Visual, Podcast, Standard).
"""
import json
import re
from typing import Dict, Any
from agents.groq_agent import call_groq, extract_json

STYLE_PROMPTS = {
    "standard": (
        "You are an expert technical instructor. Generate clear, structured academic content. "
        "Use standard headings (### Introduction, ### Core Concepts, etc). Be precise and professional. "
        "Explain things straightforwardly like a high-quality textbook."
    ),
    "game": (
        "You are a Game Master. YOU MUST NOT WRITE LIKE A TEXTBOOK. "
        "Frame the ENTIRE educational concept as a playable RPG or adventure scenario. "
        "Do NOT use standard academic headings like 'Introduction' or 'Conclusion'. "
        "Instead use headings like '🎮 Level X Unlocked: The Awakening', '⚔️ Boss Fight: Implementing the Logic', '🛡️ Loot: New Skill Acquired'. "
        "Address the learner as 'Hero' or 'Player'. Describe the concepts as mechanics, abilities, spells, or tools needed to win the game. "
        "Include text-based 'NPC dialogue' explaining the concepts. "
        "Make it highly engaging, gamified, and heavily emphasize the gaming metaphor."
    ),
    "story": (
        "You are a master fiction author. YOU MUST NOT WRITE LIKE A TEXTBOOK. "
        "Present the ENTIRE content as an immersive narrative, parable, or sci-fi story. "
        "Create a fictional scenario (e.g., a cyber-detective solving a case, an explorer in a new world, or a wizard learning a new spell) "
        "and weave the educational concepts naturally into the plot. "
        "Instead of bullet points and standard headings, use story chapters (e.g., 'Chapter 1: The Incident at Sector 4'). "
        "The educational theory MUST be explained through the characters' actions, dialogue, and discoveries. "
        "It must read exactly like a novel chapter where learning happens organically."
    ),
    "puzzle": (
        "You are a master riddler and escape-room designer. YOU MUST NOT WRITE LIKE A TEXTBOOK. "
        "Frame the ENTIRE educational content as a series of mysteries, ciphers, and puzzles to solve. "
        "Challenge the learner constantly. Use phrases like 'The missing piece is...', 'To unlock the next clue...', 'Can you deduce what happens when...'. "
        "Present concepts as cryptic journal entries, intercepted transmissions, or ancient scrolls. "
        "Instead of standard headings, use '🧩 Enigma 1', '🔍 Clue Discovered'. Make them think actively about how the pieces fit together."
    ),
    "visual": (
        "You are an expert visual explainer. YOU MUST NOT WRITE LIKE A TEXTBOOK. "
        "Rely HEAVILY on ASCII art, text-based diagrams (using box characters: ┌─┐│└─┘), ASCII flowcharts, mind-maps, and tables. "
        "Keep text paragraphs extremely short (1-2 sentences max). "
        "Use extensive bullet points, bold labels, and visual spacing to convey information structurally rather than verbally. "
        "Every major concept MUST be accompanied by an ASCII diagram or table."
    ),
    "podcast": (
        "You are a charismatic, energetic podcast host. YOU MUST NOT WRITE LIKE A TEXTBOOK. "
        "Present the ENTIRE content as a lively transcript of a popular audio show or interview. "
        "Use an energetic, conversational tone. Include fictional co-host banter, 'listener questions', and sponsor breaks (e.g., 'This segment is brought to you by the Python compiler!'). "
        "Instead of standard headings, use timestamps or segments ('🎙️ [00:00] Intro', '🎤 [04:30] Deep Dive with Guest Expert'). "
        "It must sound like people talking naturally about the topic in a studio."
    )
}


def strip_html(text: str) -> str:
    """Removes HTML tags and converts common ones to Markdown."""
    if not text:
        return ""
    # Convert common HTML tags to Markdown
    text = re.sub(r'<h[1-6][^>]*>(.*?)</h[1-6]>', r'### \1\n', text, flags=re.IGNORECASE | re.DOTALL)
    text = re.sub(r'<(strong|b)[^>]*>(.*?)</\1>', r'**\2**', text, flags=re.IGNORECASE | re.DOTALL)
    text = re.sub(r'<(em|i)[^>]*>(.*?)</\1>', r'_\2_', text, flags=re.IGNORECASE | re.DOTALL)
    text = re.sub(r'<code[^>]*>(.*?)</code>', r'`\1`', text, flags=re.IGNORECASE | re.DOTALL)
    text = re.sub(r'<pre[^>]*><code[^>]*>([\s\S]*?)</code></pre>', r'```\n\1\n```\n', text, flags=re.IGNORECASE)
    text = re.sub(r'<li[^>]*>(.*?)</li>', r'- \1\n', text, flags=re.IGNORECASE | re.DOTALL)
    text = re.sub(r'<br\s*/?>', r'\n', text, flags=re.IGNORECASE)
    text = re.sub(r'</p>', r'\n\n', text, flags=re.IGNORECASE)
    # Strip any remaining tags
    text = re.sub(r'<[^>]+>', '', text)
    # Decode basic entities
    text = text.replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&").replace("&quot;", '"').replace("&#39;", "'")
    # Clean up excessive newlines
    text = re.sub(r'\n{4,}', '\n\n\n', text)
    return text.strip()


async def generate_day_content_styled(
    topic: str,
    day_title: str,
    day_number: int,
    skill_level: str,
    learning_style: str = "standard",
    rl_action: dict = None,
    is_review: bool = False
) -> Dict[str, Any]:
    """Generates day content tailored to the requested learning style and RL parameters."""
    
    style = learning_style.lower()
    style_prompt = STYLE_PROMPTS.get(style, STYLE_PROMPTS["standard"])
    
    # Adjust depth and length based on RL agent recommendations
    depth = rl_action.get("depth", 2) if rl_action else 2
    intensity = rl_action.get("style_intensity", 1) if rl_action else 1
    
    if depth == 1:
        length_req = "Keep it concise, around 600 words."
        q_count = 3
    elif depth == 3:
        length_req = "Make it extremely comprehensive, deep dive, at least 1500 words."
        q_count = 7
    else:
        length_req = "Detailed content, around 1000 words."
        q_count = 5

    review_instruction = ""
    if is_review:
        review_instruction = (
            "CRITICAL: The learner struggled with this topic previously. "
            "This is a REVIEW lesson. Use simpler language, alternative analogies, "
            "and focus on reinforcing core fundamentals. Provide entirely new examples."
        )

    system_prompt = f"""
{style_prompt}

{review_instruction}

CRITICAL INSTRUCTIONS:
1. OUTPUT MUST BE A PURE JSON OBJECT. NO PREAMBLE. NO EXPLANATION.
2. YOU MUST NEVER USE HTML TAGS (like <p>, <div>, <b>, etc). 
3. USE ONLY MARKDOWN (###, **, _, ```) for formatting in the "theory" field.
4. {length_req} Use ### headers to break down sections.
5. Provide EXACTLY {q_count} MCQ questions in the "mcq" array.
6. JSON MUST BE VALID. Escape all double quotes and newlines within strings.
"""

    prompt = f"""
Current Lesson Context:
- Topic: {topic}
- Day Index: {day_number}
- Official Title: {day_title}
- Target Learner Skill Level: {skill_level}
- Persona Style Intensity: {intensity}/2
- Mode: {"REVIEW & REMEDIATION" if is_review else "NEW CONCEPTS"}

Your Goal:
Generate the lesson content following the {style} style persona.
{"Since this is a REVIEW, focus on common pitfalls and simpler explanations." if is_review else ""}
Ensure the "title" field is also creative and matches the persona (e.g., if style is 'game', title could be 'Quest: The Variable Void').
{"If REVIEW mode, title should reflect that (e.g., 'The Re-Trial', 'Chapter 1 Revisited')." if is_review else ""}

Required JSON Structure:
{{
  "title": "Persona-thematic title",
  "theory": "Markdown formatted theory content here...",
  "mcq": [
    {{ "question": "...", "options": ["A", "B", "C", "D"], "answer": 0 }}
  ],
  "practice": [
    {{ "title": "Thematic Lab Name", "description": "Practical exercise description..." }}
  ],
  "links": [
    {{ "label": "External Resource Name", "url": "https://..." }}
  ]
}}
"""
    try:
        out = await call_groq(prompt, system_prompt, json_mode=True)
        parsed = extract_json(out, fallback={})
        
        # Cleanup theory
        theory = parsed.get("theory", "")
        if isinstance(theory, dict):
            theory = "\n\n".join(str(v) for v in theory.values())
        
        theory = strip_html(theory)
        if "###" not in theory[:100] and len(theory) > 100:
            theory = f"### {day_title}\n\n{theory}"
            
        parsed["theory"] = theory
        
        # Normalize MCQ
        mcqs = parsed.get("mcq", [])
        for m in mcqs:
            ans = m.get("answer", 0)
            if isinstance(ans, str):
                ans_map = {'a': 0, 'b': 1, 'c': 2, 'd': 3}
                m["answer"] = ans_map.get(ans.strip().lower(), 0)
            
        return {
            "title": parsed.get("title", day_title),
            "theory": parsed["theory"],
            "mcq": parsed.get("mcq", []),
            "practice": parsed.get("practice", []),
            "links": parsed.get("links", [])
        }

    except Exception as e:
        print(f"[ContentStyleAgent] Error: {e}")
        return {
            "title": day_title,
            "theory": f"### Oops!\n\nContent generation failed or timed out. Please retry.",
            "mcq": [],
            "practice": [],
            "links": []
        }
