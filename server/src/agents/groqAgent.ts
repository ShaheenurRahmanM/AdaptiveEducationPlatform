import fetch from 'node-fetch';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

// Current reliable Groq models (verified Feb 2026)
const AVAILABLE_MODELS = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'llama3-8b-8192', 'gemma2-9b-it'];

let keyIndex = 0;

/**
 * callGroq: Try Groq models in sequence; fall back to OpenAI then mock.
 */
export async function callGroq(prompt: string, systemPrompt?: string) {
  const allGroqKeys = [
    process.env.GROQ_API_KEY,
    process.env.GROQ_API_KEY_1,
    process.env.GROQ_API_KEY_2,
    process.env.GROQ_API_KEY_3
  ]
    .filter(Boolean)
    .map(k => k!.trim().replace(/^["']|["']$/g, '').trim())
    .filter(k => k.startsWith('gsk_')) as string[];

  // Round-Robin: Start from the next key in the list
  const groqKeys = [...allGroqKeys.slice(keyIndex % allGroqKeys.length), ...allGroqKeys.slice(0, keyIndex % allGroqKeys.length)];
  keyIndex++;

  const openaiKey = process.env.OPENAI_API_KEY;

  const defaultSystemPrompt = "You are Elevare AI, an advanced AI adaptive learning tutor. " +
    "I am Elevare AI, your personal adaptive learning tutor. I'm here to help you master any subject with a personalized roadmap, interactive content, and real-time guidance. " +
    "Your goal is to guide learners to achieve their knowledge goals with precision, empathy, and clarity.";
  const sysMsg = { role: 'system', content: systemPrompt || defaultSystemPrompt };

  if (groqKeys.length > 0) {
    console.log(`[Groq] ${groqKeys.length} keys available. Round-robin rotation active...`);
    for (const key of groqKeys) {
      // Try each model in the list until one works
      for (const model of AVAILABLE_MODELS) {
        try {
          console.log(`[Groq] Trying model: ${model} with key: ${key.substring(0, 10)}...`);
          const res = await fetch(GROQ_API_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${key}`,
            },
            body: JSON.stringify({
              model,
              messages: [
                sysMsg,
                { role: 'user', content: prompt }
              ],
              max_tokens: 8000,
              temperature: 0.7
            }),
          });
          if (!res.ok) {
            const txt = await res.text();
            console.warn(`[Groq] ${model} with key ${key.substring(0, 5)} returned ${res.status}, trying next...`);
            continue; // try next model or key
          }
          const body = await res.json();
          const content = body?.choices?.[0]?.message?.content;
          console.log(`[Groq] ${model} success! Response length: ${content?.length}`);
          return content || JSON.stringify(body);
        } catch (err: any) {
          console.warn(`[Groq] ${model} failed with key: ${err?.message}, trying next...`);
          continue; // try next model
        }
      }
    }
    console.warn('[Groq] All keys and models failed, falling back to OpenAI or mock');
  }

  if (openaiKey) {
    console.log('[OpenAI] Trying OpenAI...');
    try {
      const model = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
      const res = await fetch(OPENAI_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            sysMsg,
            { role: 'user', content: prompt }
          ],
          max_tokens: 4000,
          temperature: 0.7,
        }),
      });
      if (!res.ok) {
        const txt = await res.text();
        console.error(`[OpenAI] HTTP ${res.status}:`, txt.substring(0, 200));
        throw new Error(`OpenAI error: ${res.status}`);
      }
      const body = await res.json();
      const content = body?.choices?.[0]?.message?.content;
      console.log('[OpenAI] Success! Response length:', content?.length);
      return content || JSON.stringify(body);
    } catch (err: any) {
      console.error('[OpenAI] API call failed:', err?.message);
    }
  }

  const noKeyMsg = 'No GROQ_API_KEY or OPENAI_API_KEY provided.';
  console.warn(noKeyMsg);
  // In production we should fail loudly so deployments don't accidentally
  // serve mock content. In development return a mock to keep the dev flow.
  if (process.env.NODE_ENV === 'production') {
    throw new Error(`${noKeyMsg} Set OPENAI_API_KEY or GROQ_API_KEY to enable real content generation.`);
  }
  return getMockResponse(prompt);
}

function getMockResponse(prompt: string): string {
  if (prompt.includes('roadmap') || prompt.includes('learning')) {
    return `Day 1: Introduction and Basics\nDay 2: Core Concepts\nDay 3: Practice and Application`;
  }
  if (prompt.includes('theory') || prompt.includes('content')) {
    return JSON.stringify({
      title: 'Daily Content',
      theory: 'This is the theoretical content for this day. In production, this would be generated by Groq/OpenAI.',
      mcq: [
        { q: 'What is X?', options: ['A', 'B', 'C', 'D'], answer: 'A' },
        { q: 'How does Y work?', options: ['A', 'B', 'C', 'D'], answer: 'B' }
      ],
      practice: [
        { problem: 'Implement X', difficulty: 'medium' },
        { problem: 'Solve problem Y', difficulty: 'hard' }
      ],
      links: 'YouTube: https://youtube.com/results?search_query=topic\nLeetCode: https://leetcode.com'
    });
  }
  return 'Generated content for your learning path';
}
