"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateDayContent = generateDayContent;
const groqAgent_1 = require("./groqAgent");
async function generateDayContent(topic, dayTitle, dayNumber) {
    const prompt = `Create content for day ${dayNumber} of a course on ${topic}. Include: 1) short theory section, 2) 5 MCQs (with answers), 3) 3 practice problems, and 4) links to YouTube and coding practice (LeetCode/GFG) if relevant. Make the output JSON with fields: title, theory, mcq, practice, links.`;
    const out = await (0, groqAgent_1.callGroq)(prompt);
    // Try to parse JSON from model output; fallback to wrapping text
    // Models sometimes include surrounding text or code fences. Try to extract JSON.
    function extractJson(s) {
        // first try direct parse
        try {
            return JSON.parse(s);
        }
        catch (e) { }
        // try to find {...} or [...] blocks
        const objMatch = s.match(/(\{[\s\S]*\})/m);
        if (objMatch) {
            try {
                return JSON.parse(objMatch[1]);
            }
            catch (e) { }
        }
        const arrMatch = s.match(/(\[[\s\S]*\])/m);
        if (arrMatch) {
            try {
                return JSON.parse(arrMatch[1]);
            }
            catch (e) { }
        }
        return null;
    }
    const parsed = extractJson(out);
    if (parsed && typeof parsed === 'object')
        return parsed;
    return {
        title: dayTitle,
        theory: out,
        mcq: [],
        practice: [],
        links: '',
    };
}
