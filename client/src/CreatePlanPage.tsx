import React, { useState } from 'react'
import { createPlan } from './api'

interface CreatePlanPageProps {
  token: string
  onPlanCreated: (planId: number) => void
}

export default function CreatePlanPage({ token, onPlanCreated }: CreatePlanPageProps) {
  const [topic, setTopic] = useState('')
  const [days, setDays] = useState(7)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleCreate = async () => {
    setError('')
    setLoading(true)
    try {
      const res = await createPlan(token, topic, days)
      onPlanCreated(res.planId)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 500, margin: '50px auto', padding: 20 }}>
      <h2>Create Your Learning Plan</h2>
      {error && <div style={{ color: 'red', marginBottom: 10 }}>{error}</div>}
      <div style={{ marginBottom: 12 }}>
        <label>What do you want to learn?</label>
        <br />
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., React, Python, Machine Learning"
          style={{ width: '100%', padding: 8 }}
        />
      </div>
      <div style={{ marginBottom: 12 }}>
        <label>How many days do you have?</label>
        <br />
        <input
          type="number"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          min={1}
          max={90}
          style={{ width: '100%', padding: 8 }}
        />
      </div>
      <button onClick={handleCreate} disabled={loading || !topic}>
        {loading ? 'Creating...' : 'Create Plan'}
      </button>
    </div>
  )
}
