import fetch from 'node-fetch';

const GROQ_API_URL = 'https://api.groq.dev/v1';

export async function callGroq(prompt: string) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY not set');

  const res = await fetch(`${GROQ_API_URL}/complete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: 'groq-mathi-1',
      prompt,
      max_tokens: 800,
    }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Groq error: ${res.status} ${txt}`);
  }

  const body = await res.json();
  return body?.choices?.[0]?.text || body?.result || JSON.stringify(body);
}
