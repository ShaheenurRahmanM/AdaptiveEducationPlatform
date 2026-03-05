import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles,
  Clock,
  Target,
  BrainCircuit,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Zap,
  BarChart,
  Edit2
} from 'lucide-react'
import { createPlan } from './api'

interface CreatePlanPageProps {
  token: string
  onPlanCreated: (planId: number, days?: number) => void
}

const TOPIC_CHIPS = [
  "React & TypeScript",
  "Python for Data Science",
  "Machine Learning Basics",
  "Tailwind CSS Layouts",
  "Node.js Backend Dev",
  "UI/UX Design Principles"
]

export default function CreatePlanPage({ token, onPlanCreated }: CreatePlanPageProps) {
  const [topic, setTopic] = useState('')
  const [days, setDays] = useState<number | 'custom'>(7)
  const [customDays, setCustomDays] = useState('21')
  const [skillLevel, setSkillLevel] = useState('Intermediate')
  const [loading, setLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [error, setError] = useState('')

  const effectiveDays = days === 'custom' ? parseInt(customDays) || 7 : days

  const loadingSteps = [
    "Analyzing your learning goals...",
    "Curating high-quality resources...",
    "Structuring your daily roadmap...",
    "Generating interactive quizzes...",
    "Finalizing your personalized plan..."
  ]

  const handleCreate = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic to learn.')
      return
    }
    if (effectiveDays < 7 || effectiveDays > 365) {
      setError('Duration must be between 7 and 365 days.')
      return
    }
    setError('')
    setLoading(true)

    // Animate loading steps
    const stepInterval = setInterval(() => {
      setLoadingStep(prev => (prev < loadingSteps.length - 1 ? prev + 1 : prev))
    }, 2000)

    try {
      const res = await createPlan(token, topic, effectiveDays, skillLevel)
      clearInterval(stepInterval)
      onPlanCreated(res.planId, effectiveDays)
    } catch (err: any) {
      clearInterval(stepInterval)
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      padding: '40px 20px',
      background: '#f8fafc',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Inter', sans-serif"
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        style={{
          maxWidth: '680px',
          width: '100%',
          background: 'white',
          borderRadius: '32px',
          padding: '48px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.05)',
          border: '1px solid #edf2f7'
        }}
      >
        <AnimatePresence mode="wait">
          {!loading ? (
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  background: 'rgba(33, 158, 188, 0.1)',
                  borderRadius: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 20px',
                  color: '#219EBC'
                }}>
                  <Sparkles size={32} />
                </div>
                <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#023047', marginBottom: '12px' }}>
                  What's your next goal?
                </h2>
                <p style={{ color: '#64748b', fontSize: '16px' }}>
                  Our AI will architect a custom curriculum tailored to your needs.
                </p>
              </div>

              {error && (
                <div style={{
                  background: '#fef2f2',
                  color: '#ef4444',
                  padding: '16px',
                  borderRadius: '12px',
                  marginBottom: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  border: '1px solid #fee2e2'
                }}>
                  <AlertCircle size={20} />
                  <span style={{ fontSize: '14px', fontWeight: 500 }}>{error}</span>
                </div>
              )}

              <div style={{ marginBottom: '32px' }}>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, color: '#023047', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Learning Topic
                </label>
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Advanced TypeScript Patterns"
                  style={{
                    width: '100%',
                    padding: '16px 20px',
                    borderRadius: '16px',
                    border: '2px solid #e2e8f0',
                    fontSize: '16px',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                    marginBottom: '16px'
                  }}
                  className="create-input"
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {TOPIC_CHIPS.map(chip => (
                    <button
                      key={chip}
                      onClick={() => setTopic(chip)}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '100px',
                        background: topic === chip ? '#023047' : '#f1f5f9',
                        color: topic === chip ? 'white' : '#64748b',
                        border: 'none',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '40px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, color: '#023047', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Course Duration
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Clock size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <select
                      value={days}
                      onChange={(e) => setDays(e.target.value === 'custom' ? 'custom' : Number(e.target.value))}
                      style={{
                        width: '100%',
                        padding: '14px 16px 14px 48px',
                        borderRadius: '16px',
                        border: '2px solid #e2e8f0',
                        fontSize: '15px',
                        outline: 'none',
                        appearance: 'none',
                        background: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <option value={7}>7 Days (Crash Course)</option>
                      <option value={14}>14 Days (Standard)</option>
                      <option value={30}>30 Days (Deep Dive)</option>
                      <option value="custom">Custom Duration</option>
                    </select>
                    <div style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }}>
                      <Edit2 size={16} />
                    </div>
                  </div>
                  {days === 'custom' && (
                    <div style={{ marginTop: '12px', position: 'relative' }}>
                      <input
                        type="number"
                        min={7}
                        max={365}
                        value={customDays}
                        onChange={(e) => setCustomDays(e.target.value)}
                        placeholder="Enter 7 - 365 days"
                        style={{
                          width: '100%',
                          padding: '14px 16px',
                          borderRadius: '16px',
                          border: '2px solid #219EBC',
                          fontSize: '15px',
                          outline: 'none',
                          background: 'white',
                          boxSizing: 'border-box',
                          textAlign: 'left'
                        }}
                        className="create-input"
                      />
                      <span style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', fontSize: '13px', color: '#219EBC', fontWeight: 600 }}>days</span>
                    </div>
                  )}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, color: '#023047', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Skill Level
                  </label>
                  <div style={{ position: 'relative' }}>
                    <BarChart size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <select
                      value={skillLevel}
                      onChange={(e) => setSkillLevel(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '14px 16px 14px 48px',
                        borderRadius: '16px',
                        border: '2px solid #e2e8f0',
                        fontSize: '15px',
                        outline: 'none',
                        appearance: 'none',
                        background: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                onClick={handleCreate}
                disabled={!topic.trim()}
                style={{
                  width: '100%',
                  padding: '18px',
                  borderRadius: '16px',
                  background: !topic.trim() ? '#cbd5e0' : '#023047',
                  color: 'white',
                  fontSize: '18px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: !topic.trim() ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  transition: 'all 0.3s ease',
                  boxShadow: !topic.trim() ? 'none' : '0 10px 20px rgba(2, 48, 71, 0.15)'
                }}
                className="btn-generate"
              >
                Generate Plan <ChevronRight size={20} />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ textAlign: 'center', padding: '40px 0' }}
            >
              <div style={{ position: 'relative', width: '120px', height: '120px', margin: '0 auto 40px' }}>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    border: '4px solid #f1f5f9',
                    borderTop: '4px solid #219EBC',
                    borderRadius: '50%'
                  }}
                />
                <div style={{
                  position: 'absolute',
                  inset: '15px',
                  background: 'white',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#023047',
                  boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.05)'
                }}>
                  <BrainCircuit size={48} />
                </div>
              </div>

              <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#023047', marginBottom: '16px' }}>
                Crafting Your Roadmap
              </h3>

              <div style={{ maxWidth: '300px', margin: '0 auto' }}>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={loadingStep}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    style={{ color: '#64748b', fontSize: '15px', height: '40px' }}
                  >
                    {loadingSteps[loadingStep]}
                  </motion.p>
                </AnimatePresence>
              </div>

              <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'center', gap: '8px' }}>
                {loadingSteps.map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      scale: i === loadingStep ? 1.2 : 1,
                      background: i <= loadingStep ? '#219EBC' : '#e2e8f0'
                    }}
                    style={{ width: '8px', height: '8px', borderRadius: '50%' }}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <style>{`
        .create-input:focus {
          border-color: #219EBC !important;
          box-shadow: 0 0 0 4px rgba(33, 158, 188, 0.1) !important;
        }
        .btn-generate:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 15px 30px rgba(2, 48, 71, 0.25) !important;
        }
      `}</style>
    </div>
  )
}
