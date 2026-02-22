import React, { useState, useEffect } from 'react'
import AuthPage from './AuthPage'
import CreatePlanPage from './CreatePlanPage'
import PlanViewPage from './PlanViewPage'
import DayContentPage from './DayContentPage'

type Page = 'auth' | 'create' | 'plan' | 'day'

export default function App() {
  const [page, setPage] = useState<Page>('auth')
  const [token, setToken] = useState('')
  const [planId, setPlanId] = useState<number | null>(null)
  const [dayNumber, setDayNumber] = useState(1)
  const [totalDays, setTotalDays] = useState(7)

  useEffect(() => {
    const saved = localStorage.getItem('token')
    if (saved) {
      setToken(saved)
      setPage('create')
    }
  }, [])

  const handleLogin = (t: string) => {
    setToken(t)
    setPage('create')
  }

  const handlePlanCreated = (pid: number) => {
    setPlanId(pid)
    setPage('plan')
  }

  const handleDaySelect = (day: number) => {
    setDayNumber(day)
    setPage('day')
  }

  const handleNext = () => {
    if (dayNumber < totalDays) {
      setDayNumber(dayNumber + 1)
    } else {
      setPage('plan')
    }
  }

  const handleBack = () => {
    if (dayNumber > 1) {
      setDayNumber(dayNumber - 1)
    } else {
      setPage('plan')
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    setToken('')
    setPage('auth')
  }

  return (
    <div>
      {token && (
        <div style={{ padding: '10px 20px', backgroundColor: '#333', color: 'white', display: 'flex', justifyContent: 'space-between' }}>
          <span>AI Edu</span>
          <button onClick={handleLogout} style={{ backgroundColor: '#f44336', color: 'white', border: 'none', padding: '6px 12px', cursor: 'pointer' }}>
            Logout
          </button>
        </div>
      )}
      {page === 'auth' && <AuthPage onLogin={handleLogin} />}
      {page === 'create' && <CreatePlanPage token={token} onPlanCreated={handlePlanCreated} />}
      {page === 'plan' && planId && (
        <PlanViewPage token={token} planId={planId} onDaySelect={handleDaySelect} />
      )}
      {page === 'day' && planId && (
        <DayContentPage
          token={token}
          planId={planId}
          dayNumber={dayNumber}
          totalDays={totalDays}
          onNext={handleNext}
          onBack={handleBack}
        />
      )}
    </div>
  )
}
