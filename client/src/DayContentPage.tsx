import React, { useState, useEffect } from 'react'
import { getDayContent, sendFeedback } from './api'

interface DayContentPageProps {
  token: string
  planId: number
  dayNumber: number
  totalDays: number
  onNext: () => void
  onBack: () => void
}

export default function DayContentPage({
  token,
  planId,
  dayNumber,
  totalDays,
  onNext,
  onBack
}: DayContentPageProps) {
  const [content, setContent] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedbackSent, setFeedbackSent] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await getDayContent(token, planId, dayNumber)
        setContent(data)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [token, planId, dayNumber])

  const handleFeedback = async (struggled: boolean) => {
    try {
      await sendFeedback(token, planId, dayNumber, struggled)
      setFeedbackSent(true)
      setTimeout(() => {
        onNext()
        setFeedbackSent(false)
      }, 1000)
    } catch (err: any) {
      setError(err.message)
    }
  }

  if (loading) return <div style={{ padding: 20 }}>Loading day content...</div>
  if (error) return <div style={{ padding: 20, color: 'red' }}>Error: {error}</div>

  return (
    <div style={{ maxWidth: 700, margin: '20px auto', padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Day {dayNumber}: {content?.title}</h2>
        <span style={{ fontSize: 12, color: '#666' }}>
          {dayNumber} / {totalDays}
        </span>
      </div>

      <section style={{ marginBottom: 20, padding: 12, backgroundColor: '#f9f9f9' }}>
        <h3>Theory</h3>
        <p>{content?.theory}</p>
      </section>

      <section style={{ marginBottom: 20, padding: 12, backgroundColor: '#f9f9f9' }}>
        <h3>Multiple Choice Questions</h3>
        <pre>{content?.mcq || 'No MCQ data'}</pre>
      </section>

      <section style={{ marginBottom: 20, padding: 12, backgroundColor: '#f9f9f9' }}>
        <h3>Practice Problems</h3>
        <pre>{content?.practice || 'No practice data'}</pre>
      </section>

      <section style={{ marginBottom: 20, padding: 12, backgroundColor: '#f9f9f9' }}>
        <h3>Resources</h3>
        <p>{content?.links || 'No links provided'}</p>
      </section>

      <div style={{ marginTop: 24, padding: 12, border: '1px solid #ddd', backgroundColor: '#fffacd' }}>
        <h3>How did you find this?</h3>
        {feedbackSent && <p style={{ color: 'green' }}>Feedback recorded! Moving to next day...</p>}
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            onClick={() => handleFeedback(false)}
            disabled={feedbackSent}
            style={{ padding: '8px 16px', backgroundColor: '#4CAF50', color: 'white', border: 'none', cursor: 'pointer' }}
          >
            I learned well ✓
          </button>
          <button
            onClick={() => handleFeedback(true)}
            disabled={feedbackSent}
            style={{ padding: '8px 16px', backgroundColor: '#ff9800', color: 'white', border: 'none', cursor: 'pointer' }}
          >
            I struggled, need more practice
          </button>
        </div>
      </div>

      <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
        <button onClick={onBack} disabled={feedbackSent}>
          ← Back
        </button>
        {dayNumber < totalDays && (
          <button onClick={onNext} disabled={feedbackSent}>
            Skip to Next →
          </button>
        )}
      </div>
    </div>
  )
}
