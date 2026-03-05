"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateDayContent = generateDayContent;
const groqAgent_1 = require("./groqAgent");
/**
 * ContentGenerator: Crafts deep, technical, and high-fidelity course content.
 * Fulfills requirements for: technical depth, external resources, and valid formatting.
 */
async function generateDayContent(topic, dayTitle, dayNumber) {
    const prompt = `You are a Senior Technical Content Architect at a premium education platform. 
Create a COMPREHENSIVE educational module for Day ${dayNumber} of a course on "${topic}". 
The specific focus today is: "${dayTitle}".

Return ONLY a valid JSON object. DO NOT include any introductory or concluding text.

STRUCTURE:
{
  "title": "Exact day title",
  "theory": "A deep-dive technical exposition. Minimum 8-10 sections (800-1200 words). Use Markdown headers (###), bold text, and code blocks inside the string. IMPORTANT: Escape double quotes and use \\n for newlines.",
  "mcq": [
    { "question": "Deep conceptual question", "options": ["A", "B", "C", "D"], "answer": 0 }
  ],
  "practice": [
    { "title": "Hands-on Exercise", "description": "Detailed multi-step implementation task." }
  ],
  "links": [
    { "label": "YouTube: [Topic] Expert Guide", "url": "https://www.youtube.com/results?search_query=..." },
    { "label": "Coding Practice: [LeetCode/GFG]", "url": "..." },
    { "label": "Official Docs: [Tech Stack]", "url": "..." },
    { "label": "Technical Article", "url": "..." }
  ]
}

RULES:
- JSON PURITY: No narration. No markdown fences around the JSON.
- THEORY: Technical, professional, and exhaustive (800+ words).
- LINKS: Exactly 4 valid URLs. Must include one YouTube, one Coding Plat, one Official Docs.
- MCQ: Exactly 5 deep questions with numeric answer index 0-3.`;
    console.log(`[ContentGen] Generating for Day ${dayNumber}: "${dayTitle}" (Topic: ${topic})`);
    const out = await (0, groqAgent_1.callGroq)(prompt);
    function extractJson(s) {
        if (!s)
            return null;
        let cleaned = s.replace(/^```[\w]*\n?/gm, '').replace(/\n?```$/gm, '').trim();
        try {
            const p = JSON.parse(cleaned);
            if (typeof p === 'object' && p !== null)
                return p;
        }
        catch (_) { }
        const startIdx = cleaned.indexOf('{');
        const endIdx = cleaned.lastIndexOf('}');
        if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
            const candidate = cleaned.substring(startIdx, endIdx + 1);
            try {
                return JSON.parse(candidate);
            }
            catch (e) {
                try {
                    const fixed = candidate.replace(/,\s*([\]\}])/g, '$1');
                    return JSON.parse(fixed);
                }
                catch (e2) { }
            }
        }
        // Scavenging fallback
        try {
            const scavenged = { theory: '', mcq: [], practice: [], links: [] };
            const theoryMatch = s.match(/"theory":\s*"([\s\S]*?)(?=","|",\s*\n\s*"|\s*\})/);
            if (theoryMatch)
                scavenged.theory = theoryMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
            if (scavenged.theory)
                return scavenged;
        }
        catch (e3) { }
        return null;
    }
    const parsed = extractJson(out);
    if (parsed && typeof parsed === 'object') {
        // Normalization
        let theoryStr = typeof parsed.theory === 'string' ? parsed.theory : JSON.stringify(parsed.theory || '');
        let rawMcq = Array.isArray(parsed.mcq) ? parsed.mcq :
            Array.isArray(parsed.mcqs) ? parsed.mcqs : [];
        const mcqArray = rawMcq.map((item) => ({
            question: item.question || item.q || 'Technical Question',
            options: Array.isArray(item.options) ? item.options.slice(0, 4) : ['A', 'B', 'C', 'D'],
            answer: typeof item.answer === 'number' ? Math.max(0, Math.min(3, item.answer)) : 0
        })).slice(0, 5);
        let rawPractice = Array.isArray(parsed.practice) ? parsed.practice : [];
        const practiceArray = rawPractice.map((item) => ({
            title: item.title || 'Practice Task',
            description: item.description || ''
        }));
        let rawLinks = Array.isArray(parsed.links) ? parsed.links : [];
        const linksArray = rawLinks.map((l) => typeof l === 'string' ? { label: 'Resource', url: l } :
            { label: l.label || l.title || 'Link', url: l.url || '' });
        return {
            title: parsed.title || dayTitle,
            theory: theoryStr,
            mcq: mcqArray,
            practice: practiceArray,
            links: linksArray
        };
    }
    // Final fallback if AI output is totally unusable
    return {
        title: dayTitle,
        theory: out || 'Content generation failed. Please refresh current day.',
        mcq: [],
        practice: [],
        links: []
    };
}
