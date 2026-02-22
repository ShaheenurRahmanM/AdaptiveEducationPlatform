const API_BASE = 'http://localhost:4000/api'

export async function register(email: string, password: string, name: string) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name })
  })
  if (!res.ok) throw new Error(`Register failed: ${res.status}`)
  return res.json()
}

export async function login(email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  if (!res.ok) throw new Error(`Login failed: ${res.status}`)
  return res.json()
}

export async function createPlan(token: string, topic: string, days: number) {
  const res = await fetch(`${API_BASE}/plan`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ topic, days })
  })
  if (!res.ok) throw new Error(`Create plan failed: ${res.status}`)
  return res.json()
}

export async function getPlan(token: string, planId: number) {
  const res = await fetch(`${API_BASE}/plan/${planId}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error(`Get plan failed: ${res.status}`)
  return res.json()
}

export async function getDayContent(token: string, planId: number, dayNumber: number) {
  const res = await fetch(`${API_BASE}/plan/${planId}/day/${dayNumber}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error(`Get day content failed: ${res.status}`)
  return res.json()
}

export async function sendFeedback(token: string, planId: number, dayNumber: number, struggled: boolean) {
  const res = await fetch(`${API_BASE}/plan/${planId}/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ dayNumber, struggled })
  })
  if (!res.ok) throw new Error(`Feedback failed: ${res.status}`)
  return res.json()
}
