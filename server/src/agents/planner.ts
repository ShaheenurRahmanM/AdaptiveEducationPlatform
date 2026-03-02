import { callGroq } from './groqAgent';
import { detectSkillGaps } from './skillGapAgent';

type DayItem = { dayNumber: number; title: string; description: string; };

export async function generateRoadmap(
  topic: string,
  days: number,
  skillLevel: string = 'Beginner',
  learnerInsights: any = {}
): Promise<DayItem[]> {
  // 1. Proactively detect skill gaps
  const gaps = await detectSkillGaps(topic, learnerInsights.strengths || [], learnerInsights.weaknesses || []);
  const gapsSummary = gaps.length > 0
    ? `Detected Skill Gaps for this learner: ${gaps.map(g => `${g.topic} (${g.gapDescription})`).join('; ')}`
    : 'No major skill gaps detected.';

  const prompt = `
    You are an expert AI Learning Architect. Generate a ${days}-day learning roadmap for the topic: "${topic}".
    The target skill level is: "${skillLevel}".
    
    ${gapsSummary}
    ${learnerInsights?.conceptualGaps ? `Memory of previous gaps: ${learnerInsights.conceptualGaps}` : ''}

    REQUIRED: Ensure Day 1 and Day 2 address any critical skill gaps or prerequisites detected.

    Output MUST be a valid JSON array of exactly ${days} objects. 
    DO NOT include any text before or after the JSON. 
    DO NOT use markdown code blocks (unless the model requires it for raw output).
    
    Each object structure: 
    { 
      "dayNumber": number, 
      "title": "Short descriptive title (properly capitalized)", 
      "description": "1-2 sentence overview of what will be learned" 
    }

    Example:
    [{"dayNumber":1,"title":"Introduction to Topic","description":"Understand the core concepts and history."}]`;

  const out = await callGroq(prompt);

  const extractJsonArray = (input: string): any[] | null => {
    try {
      // 1. Direct parse
      const direct = JSON.parse(input.trim());
      if (Array.isArray(direct)) return direct;
    } catch (_) { }

    // 2. Regex for [...] block
    const arrayMatch = input.match(/\[\s*\{[\s\S]*\}\s*\]/);
    if (arrayMatch) {
      try {
        const parsed = JSON.parse(arrayMatch[0]);
        if (Array.isArray(parsed)) return parsed;
      } catch (_) { }
    }
    return null;
  };

  const json = extractJsonArray(out);
  if (json) {
    return json.slice(0, days).map((it: any, idx: number) => ({
      dayNumber: typeof it.dayNumber === 'number' ? it.dayNumber : (it.day ?? idx + 1),
      title: it.title || `Day ${idx + 1}`,
      description: it.description || it.objective || ''
    }));
  }

  // Fallback: simple line-based parsing if JSON fails completely
  const lines = out.split(/\r?\n/).filter((line: string) => line.trim() && !line.startsWith('[') && !line.startsWith(']'));
  return Array.from({ length: days }).map((_, idx) => {
    const line = lines[idx] || `Day ${idx + 1}: Introduction to ${topic}`;
    return {
      dayNumber: idx + 1,
      title: line.replace(/^\d+[\.\:]\s*/, '').split(':')[0].trim(),
      description: line.includes(':') ? line.split(':')[1].trim() : ''
    };
  });
}
