import React, { useState, useEffect } from 'react'
import { getPlan } from './api'

interface PlanViewPageProps {
  token: string
  planId: number
  onDaySelect: (dayNumber: number) => void
}

export default function PlanViewPage({ token, planId, onDaySelect }: PlanViewPageProps) {
  const [plan, setPlan] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const p = await getPlan(token, planId)
        setPlan(p)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [token, planId])

  if (loading) return <div style={{ padding: 20 }}>Loading plan...</div>
  if (error) return <div style={{ padding: 20, color: 'red' }}>Error: {error}</div>

  return (
    <div style={{ maxWidth: 600, margin: '20px auto', padding: 20 }}>
      <h2>{plan?.topic} — {plan?.days} Days</h2>
      <p style={{ color: '#666' }}>Click on a day to start learning</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12 }}>
        {plan?.dayContents?.map((dc: any) => (
          <button
            key={dc.id}
            onClick={() => onDaySelect(dc.dayNumber)}
            style={{
              padding: 16,
              paddingBottom: 20,
              borderRadius: 8,
              border: '1px solid #ddd',
              backgroundColor: '#f5f5f5',
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 'bold'
            }}
          >
            <div style={{ fontSize: 18, marginBottom: 6 }}>Day {dc.dayNumber}</div>
            <div style={{ fontSize: 11, color: '#666' }}>{dc.title}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
