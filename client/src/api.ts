const API_BASE = 'http://localhost:8000/api'

async function ensureBaseUrl() {
  return API_BASE
}

export async function login(email: string, password: string) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  if (!res.ok) throw new Error('Login failed')
  return res.json()
}

export async function register(email: string, password: string, name: string) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name })
  })
  if (!res.ok) throw new Error('Registration failed')
  return res.json()
}

export async function getProfile(token: string) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/auth/me`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to fetch profile')
  return res.json()
}

export async function createPlan(token: string, topic: string, days: number, skillLevel: string = 'Intermediate', learningStyle: string = 'standard') {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/plan`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ topic, days, skillLevel, learningStyle })
  })
  if (!res.ok) throw new Error(`Create plan failed: ${res.status}`)
  return res.json()
}

export async function getPlans(token: string) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/plan`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to list plans')
  return res.json()
}

export async function getPlan(token: string, planId: number) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/plan/${planId}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to get plan')
  return res.json()
}

export async function deletePlan(token: string, planId: number) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/plan/${planId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to delete plan')
  return res.json()
}

export async function getDayContent(token: string, planId: number, dayNumber: number) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/plan/${planId}/day/${dayNumber}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to get day content')
  return res.json()
}

export async function sendFeedback(token: string, planId: number, dayNumber: number, struggled: boolean) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/plan/${planId}/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ dayNumber, struggled })
  })
  if (!res.ok) throw new Error('Failed to send feedback')
  return res.json()
}

export async function askAITutor(token: string, message: string, context?: string) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/ai-tutor/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ message, context })
  })
  if (!res.ok) throw new Error('Tutor communication failed')
  const data = await res.json()
  return data.reply || data.message || JSON.stringify(data)
}
export async function getLearnerModel(token: string) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/plan/model`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to get learner model')
  return res.json()
}

export async function completeDay(token: string, planId: number, dayNumber: number, quizScore: number) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/plan/${planId}/complete-day`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ dayNumber, quizScore })
  })
  if (!res.ok) throw new Error('Failed to complete day')
  return res.json()
}

export async function generatePlanAssessment(token: string, planId: number) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/plan/${planId}/assessment/generate`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to generate assessment')
  return res.json()
}

export async function submitAssessment(token: string, assessmentId: number, answers: { questionIndex: number, answer: string }[]) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/plan/assessment/${assessmentId}/submit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ answers })
  })
  if (!res.ok) throw new Error('Failed to submit assessment')
  return res.json()
}

export async function updateDayNotes(token: string, planId: number, dayNumber: number, notes: string) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/plan/${planId}/day/${dayNumber}/notes`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ notes })
  })
  if (!res.ok) throw new Error('Failed to save notes')
  return res.json()
}

export async function getAdminDashboard(token: string) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/admin/dashboard`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to fetch admin data')
  return res.json()
}

export async function getAdminUsers(token: string) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/admin/users`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to list admin users')
  return res.json()
}

export async function deleteAdminUser(token: string, userId: number) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/admin/users/${userId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to delete user')
  return res.json()
}

export async function updateAdminUser(token: string, userId: number, isAdmin: boolean) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/admin/users/${userId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ isAdmin })
  })
  if (!res.ok) throw new Error('Failed to update user')
  return res.json()
}

export async function getAdminPlans(token: string) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/admin/plans`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to fetch admin plans')
  return res.json()
}
export async function deleteAdminPlan(token: string, planId: number) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/admin/plans/${planId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to delete plan')
  return res.json()
}

export async function createAdminUser(token: string, data: any) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  })
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.error || 'Failed to create user')
  }
  return res.json()
}

export async function createAdminPlan(token: string, data: any) {
  const base = await ensureBaseUrl()
  const res = await fetch(`${base}/admin/plans`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  })
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.error || 'Failed to create plan')
  }
  return res.json()
}
