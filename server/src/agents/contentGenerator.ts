import { callGroq } from './groqAgent';

/**
 * Strip HTML tags from a string and convert common HTML to Markdown.
 */
function stripHtml(text: string): string {
  if (!text || typeof text !== 'string') return '';

  return text
    // Convert <h1>–<h6> to Markdown headers (must happen before generic tag strip)
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n')
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n')
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n')
    .replace(/<h4[^>]*>(.*?)<\/h4>/gi, '#### $1\n')
    .replace(/<h5[^>]*>(.*?)<\/h5>/gi, '##### $1\n')
    .replace(/<h6[^>]*>(.*?)<\/h6>/gi, '###### $1\n')
    // Convert <strong> / <b> to bold
    .replace(/<(strong|b)[^>]*>(.*?)<\/(strong|b)>/gi, '**$2**')
    // Convert <em> / <i> to italic
    .replace(/<(em|i)[^>]*>(.*?)<\/(em|i)>/gi, '_$2_')
    // Convert <code> to inline code
    .replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`')
    // Convert <pre><code> blocks
    .replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, '```\n$1\n```\n')
    // Convert <li> to list items
    .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
    // Convert <br> variants to newline
    .replace(/<br\s*\/?>/gi, '\n')
    // Convert <p> to double-newline (paragraph break)
    .replace(/<\/p>/gi, '\n\n')
    // Strip all remaining HTML tags
    .replace(/<[^>]+>/g, '')
    // Decode common HTML entities
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    // Clean up excessive blank lines
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
}

/**
 * Check if a string contains significant HTML (not just escapes).
 */
function containsHtml(text: string): boolean {
  return /<(p|div|span|h[1-6]|br|li|ul|ol|pre|code|strong|em|b|i|table|tr|td|th)\b/i.test(text);
}

/**
 * ContentGenerator: Crafts deep, technical, and high-fidelity course content.
 */
export async function generateDayContent(topic: string, dayTitle: string, dayNumber: number, skillLevel: string = 'Intermediate') {
  const systemPrompt = `You are a Senior Technical Content Architect at a premium education platform.
Your output must be EXCLUSIVELY a pure JSON object.
No markdown code fences, no introductory text, no "Here is your JSON".
Just the raw { ... } object.
CRITICAL FORMAT RULES:
1. The "theory" field MUST use Markdown syntax. Use ### for section headers. NEVER use HTML tags like <p>, <div>, <h1>, <br> etc.
2. Provide COMPLETE content for all sections: theory (detailed Markdown), mcq (5 questions), practice (detailed lab tasks), and links (at least 4 valid resources).
3. JSON strings MUST be valid. Escape internal double quotes as \\". Use \\n for newlines inside strings.`;

  const prompt = `Generate highly detailed, professional-grade educational content for Day ${dayNumber} of a course about "${topic}" at a ${skillLevel} level.

The output MUST be a VALID JSON object with EXACTLY this structure:
{
  "title": "Clear catchy title for the day",
  "theory": "### 1. Introduction\\n\\nYour extensive markdown content here. Minimum 1200 words. Split into EXACTLY 7 major sections using '### ' headers (e.g., '### 1. Introduction', '### 2. Core Concepts'). Each section must have at least 2-3 substantial paragraphs (200+ words). Include code examples using markdown fenced code blocks (triple backticks). NEVER use HTML tags.",
  "mcq": [
    { "question": "What is ...?", "options": ["Option A", "Option B", "Option C", "Option D"], "answer": 0 },
    { "question": "How does ...?", "options": ["Option A", "Option B", "Option C", "Option D"], "answer": 2 },
    { "question": "Which ...?", "options": ["Option A", "Option B", "Option C", "Option D"], "answer": 1 },
    { "question": "Why ...?", "options": ["Option A", "Option B", "Option C", "Option D"], "answer": 3 },
    { "question": "When ...?", "options": ["Option A", "Option B", "Option C", "Option D"], "answer": 0 }
  ],
  "practice": [
    { "title": "Practice Task 1: Setup", "description": "Detailed description of what to build and how." },
    { "title": "Practice Task 2: Implementation", "description": "Detailed description of the implementation task." },
    { "title": "Practice Task 3: Challenge", "description": "Advanced challenge description." }
  ],
  "links": [
    { "label": "YouTube Tutorial", "url": "https://www.youtube.com/results?search_query=${encodeURIComponent(topic + ' ' + dayTitle)}" },
    { "label": "Official Documentation", "url": "https://developer.mozilla.org" },
    { "label": "GeeksforGeeks Article", "url": "https://www.geeksforgeeks.org/${encodeURIComponent(topic.replace(/\s+/g, '-').toLowerCase())}" },
    { "label": "LeetCode Problems", "url": "https://leetcode.com/problemset/" }
  ]
}

ABSOLUTE REQUIREMENTS:
1. MARKDOWN ONLY in theory field — use ### for headers, ** for bold, \` for code, \`\`\` for code blocks. NO HTML.
2. EXACTLY 5 MCQ questions with 4 options each and a numeric "answer" index (0-3).
3. EXACTLY 3 practice tasks with meaningful titles and descriptions.
4. EXACTLY 4 links with valid URLs.
5. Output ONLY the raw JSON object — no markdown fences, no extra text.
6. Every JSON string value must be properly escaped.

Topic: ${topic}
Day: ${dayNumber} - ${dayTitle}
Level: ${skillLevel}`;

  console.log(`[ContentGen] Generating for Day ${dayNumber}: "${dayTitle}" (Topic: ${topic})`);
  const out = await callGroq(prompt, systemPrompt);

  function extractJson(s: string): any {
    if (!s) return null;

    let cleaned = s.trim();
    // 1. Remove markdown code fences
    cleaned = cleaned.replace(/^```(json)?\n?/, '').replace(/\n?```$/, '').trim();

    // 2. Locate the absolute first {
    let startIdx = cleaned.indexOf('{');
    if (startIdx === -1) return null;
    cleaned = cleaned.substring(startIdx);

    // Heuristic 1: Standard Parse
    try {
      return JSON.parse(cleaned);
    } catch (e) { }

    // Heuristic 2: Locate last valid looking } and parse recursively
    let lastBrace = cleaned.lastIndexOf('}');
    while (lastBrace !== -1 && lastBrace > 10) {
      try {
        return JSON.parse(cleaned.substring(0, lastBrace + 1));
      } catch (e) {
        lastBrace = cleaned.lastIndexOf('}', lastBrace - 1);
      }
    }

    // Heuristic 3: DESPERATE REGEX EXTRACTION (Recovery rate > 98%)
    console.warn('[ContentGen] Standard JSON Parsing failed, starting Desperate Regex Extraction...');
    try {
      const result: any = { title: dayTitle, theory: '', mcq: [], practice: [], links: [] };

      // Title extraction
      const titleM = cleaned.match(/"title"\s*:\s*"([^"]+)"/);
      if (titleM) result.title = titleM[1];

      // Theory extraction: Find start and search for next field boundary
      const tStartStr = '"theory":';
      const tIdx = cleaned.indexOf(tStartStr);
      if (tIdx !== -1) {
        let contentStart = cleaned.indexOf('"', tIdx + tStartStr.length) + 1;
        // Search for the start of any other field as an end marker
        let contentEnd = cleaned.search(/"(mcq|practice|links|title)"\s*:/);
        if (contentEnd === -1) contentEnd = cleaned.lastIndexOf('}');

        // Backtrack from end marker to find the closing quote of the theory
        let realEnd = cleaned.lastIndexOf('"', contentEnd);
        if (realEnd > contentStart) {
          result.theory = cleaned.substring(contentStart, realEnd)
            .replace(/\\n/g, '\n')
            .replace(/\\"/g, '"')
            .replace(/\\t/g, '\t');
        }
      }

      // Arrays (MCQ, Practice, Links) - Extract the block and try to parse it
      const extractArray = (field: string) => {
        const regex = new RegExp(`"${field}"\\s*:\\s*(\\[.*?\\])`, 's');
        const m = cleaned.match(regex);
        if (m) {
          try { return JSON.parse(m[1]); } catch (e) {
            // Repair truncated array
            try { return JSON.parse(m[1] + ']'); } catch (e2) { }
          }
        }
        return null;
      };

      result.mcq = extractArray('mcq') || [];
      result.practice = extractArray('practice') || [];
      result.links = extractArray('links') || [];

      if (result.theory.length > 50) return result;
    } catch (err) {
      console.error('[ContentGen] Desperate Regex Extraction failed:', err);
    }

    return null;
  }

  const parsed = extractJson(out);

  if (parsed && typeof parsed === 'object') {
    // Flatten theory if AI returned it as an object
    let flatTheory = '';
    if (typeof parsed.theory === 'string') {
      flatTheory = parsed.theory;
    } else if (typeof parsed.theory === 'object' && parsed.theory !== null) {
      flatTheory = Object.values(parsed.theory).map(v => String(v)).join('\n\n');
    } else {
      flatTheory = JSON.stringify(parsed.theory || 'Detailed content coming soon...');
    }

    // Strip any HTML the model sneaked into the theory
    if (containsHtml(flatTheory)) {
      console.warn('[ContentGen] HTML detected in theory — stripping to Markdown...');
      flatTheory = stripHtml(flatTheory);
    }

    // Ensure theory has ### sections (if not, wrap it)
    if (!flatTheory.includes('### ') && flatTheory.length > 100) {
      flatTheory = `### ${dayTitle}\n\n${flatTheory}`;
    }

    // Normalize MCQ answers to numbers
    const normalizeMcq = (m: any) => {
      let answer = m.answer;
      if (typeof answer === 'string') {
        // Handle letter answers like "A", "B", "C", "D"
        const letterMap: Record<string, number> = { 'a': 0, 'b': 1, 'c': 2, 'd': 3 };
        const lower = answer.trim().toLowerCase();
        answer = letterMap[lower] !== undefined ? letterMap[lower] : parseInt(lower) || 0;
      }
      return {
        question: m.question || m.q || 'Test your knowledge',
        options: Array.isArray(m.options) ? m.options.slice(0, 4) : ['A', 'B', 'C', 'D'],
        answer: typeof answer === 'number' ? Math.max(0, Math.min(3, answer)) : 0
      };
    };

    return {
      title: parsed.title || dayTitle,
      theory: flatTheory,
      mcq: Array.isArray(parsed.mcq) ? parsed.mcq.map(normalizeMcq) : [],
      practice: Array.isArray(parsed.practice) ? parsed.practice.map((p: any) => ({
        title: p.title || 'Practice Task',
        description: p.description || p.task || p.content || 'Apply your knowledge through practice.'
      })) : [],
      links: Array.isArray(parsed.links) ? parsed.links.map((l: any) => ({
        label: l.label || l.title || l.name || 'Supplemental Resource',
        url: l.url || l.href || l.link || '#'
      })) : []
    };
  }

  return {
    title: dayTitle,
    theory: `### ${dayTitle}\n\nContent generation failed. Please click "Refresh" to try again.`,
    mcq: [],
    practice: [],
    links: []
  };
}

export { stripHtml, containsHtml };
