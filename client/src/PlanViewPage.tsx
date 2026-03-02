import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  ChevronRight,
  Star,
  TrendingUp,
  Award,
  BookOpen,
  ArrowLeft,
  CalendarDays,
  ClipboardCheck,
  Trophy
} from 'lucide-react'
import { getPlan } from './api'

interface PlanViewPageProps {
  token: string
  planId: number
  onDaySelect: (dayNumber: number, totalDays: number) => void
  onStartAssessment: () => void
}

export default function PlanViewPage({ token, planId, onDaySelect, onStartAssessment }: PlanViewPageProps) {
  const [plan, setPlan] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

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

  const stats = useMemo(() => {
    if (!plan) return { total: 0, completed: 0, progress: 0, estimatedDate: '' }
    const total = plan.days
    const completed = (plan.dayContents || []).filter((d: any) => d.theory && d.theory.trim().length > 10).length
    const progress = Math.round((completed / total) * 100)

    // Estimated completion date (1 day per remaining day)
    const remainingDays = total - completed
    const date = new Date()
    date.setDate(date.getDate() + remainingDays)
    const estimatedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

    return { total, completed, progress, estimatedDate }
  }, [plan])

  const filteredDays = useMemo(() => {
    if (!plan) return []
    return plan.dayContents.filter((dc: any) => {
      const isCompleted = dc.theory && dc.theory.trim().length > 10
      if (filter === 'all') return true
      if (filter === 'remaining') return !isCompleted
      if (filter === 'completed') return isCompleted
      return true
    })
  }, [plan, filter])

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          style={{ width: '40px', height: '40px', border: '4px solid #e2e8f0', borderTop: '4px solid #219EBC', borderRadius: '50%' }}
        />
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <div style={{ maxWidth: '400px', width: '100%', background: 'white', padding: '32px', borderRadius: '24px', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>😕</div>
          <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#023047', marginBottom: '8px' }}>Oops! Something went wrong</h3>
          <p style={{ color: '#64748b', marginBottom: '24px' }}>{error}</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>Try Again</button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '40px 20px' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>

        {/* Breadcrumb / Back */}
        <button
          onClick={() => window.history.back()}
          style={{ background: 'none', border: 'none', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px', cursor: 'pointer', fontWeight: 600, fontSize: '14px' }}
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </button>

        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ background: 'white', borderRadius: '32px', padding: '40px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', border: '1px solid #edf2f7', marginBottom: '40px' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '32px', flexWrap: 'wrap' }}>
            <div style={{ flex: 2, minWidth: '300px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <span style={{ padding: '6px 14px', background: '#219EBC15', color: '#219EBC', borderRadius: '100px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Learning Roadmap</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#64748b', fontWeight: 500 }}>
                  <Calendar size={14} /> Created {new Date(plan.createdAt).toLocaleDateString()}
                </span>
              </div>
              <h1 style={{ fontSize: '36px', fontWeight: 800, color: '#023047', marginBottom: '16px', lineHeight: 1.2 }}>{plan.topic}</h1>
              <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b' }}>
                  <TrendingUp size={18} color="#219EBC" />
                  <span style={{ fontWeight: 600, fontSize: '14px' }}>Level: Intermediate</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b' }}>
                  <Clock size={18} color="#219EBC" />
                  <span style={{ fontWeight: 600, fontSize: '14px' }}>Est. Completion: {stats.estimatedDate}</span>
                </div>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: '240px', padding: '24px', background: '#f8fafc', borderRadius: '24px', border: '1px solid #edf2f7' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#023047', textTransform: 'uppercase' }}>Overall Progress</span>
                <span style={{ fontSize: '20px', fontWeight: 800, color: '#219EBC' }}>{stats.progress}%</span>
              </div>
              <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden', marginBottom: '16px' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.progress}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  style={{ height: '100%', background: 'linear-gradient(90deg, #023047 0%, #219EBC 100%)' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#64748b', fontWeight: 500 }}>
                <span>{stats.completed} of {stats.total} days</span>
                <span>{stats.total - stats.completed} left</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Timeline vs Grid Toggle & Filter */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', gap: '20px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', background: 'white', padding: '4px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            {['all', 'remaining', 'completed'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  background: filter === f ? '#023047' : 'transparent',
                  color: filter === f ? 'white' : '#64748b',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  textTransform: 'capitalize'
                }}
              >
                {f}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#64748b', fontSize: '14px', fontWeight: 500 }}>
            <Info size={16} /> Click on a day to view content & practice
          </div>
        </div>

        {/* Timeline View */}
        <div style={{ position: 'relative', paddingLeft: '32px' }}>
          {/* Vertical Line */}
          <div style={{ position: 'absolute', left: '7px', top: '24px', bottom: '24px', width: '2px', background: '#e2e8f0' }}></div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {filteredDays.map((dc: any, index: number) => {
              const isCompleted = dc.theory && dc.theory.trim().length > 10
              const isCurrent = !isCompleted && (index === 0 || (filteredDays[index - 1] && (filteredDays[index - 1].theory && filteredDays[index - 1].theory.trim().length > 10)))

              return (
                <motion.div
                  key={dc.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => onDaySelect(dc.dayNumber, plan.days)}
                  style={{
                    position: 'relative',
                    background: 'white',
                    borderRadius: '24px',
                    padding: '24px 32px',
                    border: '1px solid',
                    borderColor: isCurrent ? '#219EBC' : '#edf2f7',
                    boxShadow: isCurrent ? '0 10px 25px rgba(33, 158, 188, 0.1)' : '0 4px 12px rgba(0,0,0,0.02)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '24px',
                    transition: 'all 0.3s ease'
                  }}
                  whileHover={{ x: 5, borderColor: '#219EBC', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' }}
                >
                  {/* Timeline Node */}
                  <div style={{
                    position: 'absolute',
                    left: '-32px',
                    width: '16px',
                    height: '16px',
                    borderRadius: '50%',
                    background: isCompleted ? '#219EBC' : isCurrent ? 'white' : '#e2e8f0',
                    border: isCurrent ? '4px solid #219EBC' : 'none',
                    boxShadow: isCurrent ? '0 0 0 4px rgba(33, 158, 188, 0.2)' : 'none',
                    zIndex: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {isCompleted && <CheckCircle2 size={10} color="white" />}
                  </div>

                  <div style={{
                    width: '60px',
                    height: '60px',
                    background: isCompleted ? '#219EBC10' : '#f8fafc',
                    borderRadius: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: isCompleted ? '#219EBC' : '#94a3b8'
                  }}>
                    <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', marginBottom: '2px' }}>Day</span>
                    <span style={{ fontSize: '24px', fontWeight: 800 }}>{dc.dayNumber}</span>
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
                      <h3 style={{ fontSize: '18px', fontWeight: 700, color: isCompleted ? '#64748b' : '#023047' }}>
                        {dc.title}
                      </h3>
                      {dc.dayNumber > plan.days && (
                        <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '4px', background: '#fb850020', color: '#fb8500', fontWeight: 700 }}>PRACTICE</span>
                      )}
                    </div>
                    <p style={{ fontSize: '14px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Award size={14} /> 50 XP</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><BookOpen size={14} /> 3 Sections</span>
                    </p>
                  </div>

                  <div style={{ color: isCurrent ? '#219EBC' : '#e2e8f0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {isCompleted ? (
                      <div style={{ background: '#48bb7820', color: '#48bb78', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <CheckCircle2 size={14} /> COMPLETED
                      </div>
                    ) : isCurrent ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700, fontSize: '14px' }}>
                        Resume <ChevronRight size={18} />
                      </div>
                    ) : (
                      <ChevronRight size={24} />
                    )}
                  </div>
                </motion.div>
              )
            })}
          </div>

          {/* Assessment Milestone */}
          {stats.progress === 100 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{ marginTop: '48px', position: 'relative' }}
            >
              <div style={{ position: 'absolute', left: '-32px', width: '16px', height: '16px', borderRadius: '50%', background: '#ffb703', zIndex: 2 }}></div>
              <div
                style={{
                  background: 'linear-gradient(135deg, #023047 0%, #0d47a1 100%)',
                  padding: '40px',
                  borderRadius: '32px',
                  color: 'white',
                  textAlign: 'center',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
                }}
              >
                <Trophy size={64} color="#ffb703" style={{ marginBottom: '20px' }} />
                <h3 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '12px' }}>Final Milestone Reached</h3>
                <p style={{ color: 'rgba(255,255,255,0.7)', marginBottom: '32px', maxWidth: '500px', margin: '0 auto 32px' }}>
                  You have completed all lessons! It's time to validate your knowledge with a comprehensive AI-generated assessment.
                </p>
                <button
                  onClick={onStartAssessment}
                  style={{
                    padding: '16px 48px', borderRadius: '100px', background: '#ffb703', border: 'none',
                    color: '#023047', fontWeight: 800, fontSize: '18px', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '12px', margin: '0 auto'
                  }}
                >
                  <ClipboardCheck size={24} /> Take Final Assessment
                </button>
              </div>
            </motion.div>
          )}
        </div>

        {/* Floating Start/Resume FAB */}
        {!stats.progress ? (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            onClick={() => onDaySelect(1, plan.days)}
            style={{
              position: 'fixed',
              bottom: '40px',
              right: '40px',
              padding: '16px 32px',
              borderRadius: '100px',
              background: '#023047',
              color: 'white',
              border: 'none',
              fontSize: '16px',
              fontWeight: 700,
              boxShadow: '0 15px 35px rgba(2, 48, 71, 0.3)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              zIndex: 100
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Start Learning Path <ArrowLeft size={18} style={{ transform: 'rotate(180deg)' }} />
          </motion.button>
        ) : stats.progress < 100 ? (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            onClick={() => onDaySelect(stats.completed + 1, plan.days)}
            style={{
              position: 'fixed',
              bottom: '40px',
              right: '40px',
              padding: '16px 32px',
              borderRadius: '100px',
              background: '#219EBC',
              color: 'white',
              border: 'none',
              fontSize: '16px',
              fontWeight: 700,
              boxShadow: '0 15px 35px rgba(33, 158, 188, 0.3)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              zIndex: 100
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Resume Learning <ChevronRight size={18} />
          </motion.button>
        ) : null}
      </div>
    </div>
  )
}
