import { callGroq } from './groqAgent';

/**
 * ContentGenerator: Crafts deep, technical, and high-fidelity course content.
 */
export async function generateDayContent(topic: string, dayTitle: string, dayNumber: number, skillLevel: string = 'Intermediate') {
  const systemPrompt = `You are a Senior Technical Content Architect at a premium education platform. 
Your output must be EXCLUSIVELY a pure JSON object. 
No markdown code fences, no introductory text, no "Here is your JSON". 
Just the raw { ... } object.
You must provide COMPLETE content for all sections including theory (detailed), mcq (5 questions), practice (detailed lab), and links (at least 3-4 valid resources).`;

  const prompt = `Create a COMPREHENSIVE educational module for Day ${dayNumber} of a course on "${topic}". 
The target skill level is: "${skillLevel}".
The specific focus today is: "${dayTitle}".

STRUCTURE:
{
  "title": "${dayTitle}",
  "theory": "Exhaustive technical deep-dive (min 800 words). Use ### for subheaders. Cover concepts, code examples, and architecture.",
  "mcq": [
    { "question": "Deep conceptual question?", "options": ["Option A", "Option B", "Option C", "Option D"], "answer": 0 }
  ],
  "practice": [
    { "title": "Hands-on Lab", "description": "Step-by-step implementation task." }
  ],
  "links": [
    { "label": "Expert Resource", "url": "https://..." }
  ]
}

Ensure all fields are heavily populated. Do not return empty arrays for 'mcq', 'practice', or 'links'.`;

  console.log(`[ContentGen] Generating for Day ${dayNumber}: "${dayTitle}" (Topic: ${topic})`);
  const out = await callGroq(prompt, systemPrompt);

  function extractJson(s: string): any {
    if (!s) return null;

    // Clean potential markdown fences or surrounding noise
    let cleaned = s.replace(/```(json)?/g, '').trim();

    // Find the first { and last }
    const startIdx = cleaned.indexOf('{');
    const endIdx = cleaned.lastIndexOf('}');

    if (startIdx !== -1 && endIdx !== -1) {
      const jsonStr = cleaned.substring(startIdx, endIdx + 1);
      try {
        return JSON.parse(jsonStr);
      } catch (e) {
        console.warn('[ContentGen] Primary parse failed, attempting lazy fix...');
        try {
          // Attempt to fix trailing commas or minor syntax issues
          const fixed = jsonStr.replace(/,\s*([\]\}])/g, '$1');
          return JSON.parse(fixed);
        } catch (e2) {
          console.error('[ContentGen] JSON Extraction failed totally.');
        }
      }
    }
    return null;
  }

  const parsed = extractJson(out);

  if (parsed && typeof parsed === 'object') {
    return {
      title: parsed.title || dayTitle,
      theory: typeof parsed.theory === 'string' ? parsed.theory : JSON.stringify(parsed.theory || 'Detailed content coming soon...'),
      mcq: Array.isArray(parsed.mcq) ? parsed.mcq.map((m: any) => ({
        question: m.question || m.q || 'Test your knowledge',
        options: Array.isArray(m.options) ? m.options.slice(0, 4) : ['A', 'B', 'C', 'D'],
        answer: typeof m.answer === 'number' ? Math.max(0, Math.min(3, m.answer)) : 0
      })) : [],
      practice: Array.isArray(parsed.practice) ? parsed.practice.map((p: any) => ({
        title: p.title || 'Practice Task',
        description: p.description || p.task || 'Apply your knowledge through practice.'
      })) : [],
      links: Array.isArray(parsed.links) ? parsed.links.map((l: any) => ({
        label: l.label || l.title || 'Supplemental Resource',
        url: l.url || '#'
      })) : []
    };
  }

  return {
    title: dayTitle,
    theory: out || 'Content generation failed. Please refresh current day.',
    mcq: [],
    practice: [],
    links: []
  };
}
