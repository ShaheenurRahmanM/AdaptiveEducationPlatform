"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRoadmap = generateRoadmap;
const groqAgent_1 = require("./groqAgent");
async function generateRoadmap(topic, days) {
    const prompt = `Create a ${days}-day learning roadmap for the topic: ${topic}. Return a JSON array of objects with fields {"day": <number>, "title": "short title", "objective": "1-2 sentence objective"}. Example: [{"day":1,"title":"Intro","objective":"..."}, ...]`;
    const out = await (0, groqAgent_1.callGroq)(prompt);
    // Try to parse JSON robustly — models sometimes wrap JSON in text or code fences.
    try {
        const json = JSON.parse(out);
        if (Array.isArray(json)) {
            return json.slice(0, days).map((it, idx) => ({ day: it.day ?? idx + 1, title: it.title ?? `Day ${idx + 1}`, objective: it.objective ?? '' }));
        }
    }
    catch (e) {
        // attempt to extract JSON substring
        const m = out.match(/(\[\s*\{[\s\S]*\}\s*\])/);
        if (m) {
            try {
                const json2 = JSON.parse(m[1]);
                if (Array.isArray(json2)) {
                    return json2.slice(0, days).map((it, idx) => ({ day: it.day ?? idx + 1, title: it.title ?? `Day ${idx + 1}`, objective: it.objective ?? '' }));
                }
            }
            catch (_) { }
        }
    }
    // Fallback: simple line-based parsing
    const lines = out.split(/\r?\n/).filter(Boolean);
    const dayItems = lines
        .map((l) => l.replace(/^\d+\.\s*/, '').trim())
        .slice(0, days);
    return dayItems.map((title, idx) => ({ day: idx + 1, title }));
}
