import { callGroq } from './groqAgent';

export async function generateDayContent(topic: string, dayTitle: string, dayNumber: number) {
  const prompt = `Create content for day ${dayNumber} of a course on ${topic}. Include: 1) short theory section, 2) 5 MCQs (with answers), 3) 3 practice problems, and 4) links to YouTube and coding practice (LeetCode/GFG) if relevant. Make the output JSON with fields: title, theory, mcq, practice, links.`;
  const out = await callGroq(prompt);

  // Try to parse JSON from model output; fallback to wrapping text
  try {
    const obj = JSON.parse(out);
    return obj;
  } catch (e) {
    return {
      title: dayTitle,
      theory: out,
      mcq: '[]',
      practice: '[]',
      links: '',
    };
  }
}
