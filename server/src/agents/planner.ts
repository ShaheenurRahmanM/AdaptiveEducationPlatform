import { callGroq } from './groqAgent';

export async function generateRoadmap(topic: string, days: number) {
  const prompt = `Create a ${days}-day learning roadmap for the topic: ${topic}. For each day output a short title and 1-2 sentence objective. Number the days and separate entries with a newline.`;
  const out = await callGroq(prompt);
  // Simple parsing: return lines
  const lines = out.split(/\r?\n/).filter(Boolean);
  const dayItems = lines
    .map((l) => l.replace(/^\d+\.\s*/, '').trim())
    .slice(0, days);
  return dayItems.map((title, idx) => ({ day: idx + 1, title }));
}
