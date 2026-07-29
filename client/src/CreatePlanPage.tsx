import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles,
  Clock,
  Target,
  BrainCircuit,
  ChevronRight,
  AlertCircle,
  BarChart,
  Edit2,
  Gamepad2,
  BookOpen,
  Puzzle,
  Eye,
  Mic,
  GraduationCap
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
  "UI/UX Design"
]

const LEARNING_STYLES = [
  { id: 'standard', title: 'Standard', icon: <GraduationCap size={24} />, desc: 'Classic academic structure.' },
  { id: 'game', title: 'Game Mode', icon: <Gamepad2 size={24} />, desc: 'Levels, XP, and boss battles.' },
  { id: 'story', title: 'Story Mode', icon: <BookOpen size={24} />, desc: 'Narrative-driven journey.' },
  { id: 'puzzle', title: 'Puzzle Mode', icon: <Puzzle size={24} />, desc: 'Learn through solving mysteries.' },
  { id: 'visual', title: 'Visual Mode', icon: <Eye size={24} />, desc: 'Diagrams and flowcharts.' },
  { id: 'podcast', title: 'Podcast Style', icon: <Mic size={24} />, desc: 'Conversational reading.' }
]

export default function CreatePlanPage({ token, onPlanCreated }: CreatePlanPageProps) {
  const [topic, setTopic] = useState('')
  const [days, setDays] = useState<number | 'custom'>(7)
  const [customDays, setCustomDays] = useState('21')
  const [skillLevel, setSkillLevel] = useState('Intermediate')
  const [learningStyle, setLearningStyle] = useState('standard')
  const [loading, setLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [error, setError] = useState('')

  const effectiveDays = days === 'custom' ? parseInt(customDays) || 7 : days

  const loadingSteps = [
    "Analyzing your learning goals...",
    "Adapting to your preferred style...",
    "Structuring your daily roadmap...",
    "Finding the best video resources...",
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

    const stepInterval = setInterval(() => {
      setLoadingStep(prev => (prev < loadingSteps.length - 1 ? prev + 1 : prev))
    }, 2000)

    try {
      const res = await createPlan(token, topic, effectiveDays, skillLevel, learningStyle)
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
          maxWidth: '800px',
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
                  Our AI will architect a custom curriculum tailored to your unique style.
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
                    marginBottom: '16px',
                    boxSizing: 'border-box'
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

              <div style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '24px', marginBottom: '40px', display: 'grid' }}>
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
                        cursor: 'pointer',
                        boxSizing: 'border-box'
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
                        cursor: 'pointer',
                        boxSizing: 'border-box'
                      }}
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Learning Style Selector */}
              <div style={{ marginBottom: '40px' }}>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, color: '#023047', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Learning Style
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                  {LEARNING_STYLES.map(style => (
                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      key={style.id}
                      onClick={() => setLearningStyle(style.id)}
                      style={{
                        padding: '20px',
                        borderRadius: '20px',
                        border: `2px solid ${learningStyle === style.id ? '#219EBC' : '#e2e8f0'}`,
                        background: learningStyle === style.id ? '#F0F9FB' : 'white',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        textAlign: 'center',
                        gap: '12px',
                        boxShadow: learningStyle === style.id ? '0 4px 12px rgba(33, 158, 188, 0.15)' : 'none'
                      }}
                    >
                      <div style={{ 
                        color: learningStyle === style.id ? '#219EBC' : '#94a3b8',
                        background: learningStyle === style.id ? 'white' : '#f8fafc',
                        padding: '12px',
                        borderRadius: '16px',
                        boxShadow: learningStyle === style.id ? '0 2px 8px rgba(0,0,0,0.05)' : 'none'
                      }}>
                        {style.icon}
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '15px', color: '#023047', marginBottom: '4px' }}>{style.title}</div>
                        <div style={{ fontSize: '12px', color: '#64748b', lineHeight: 1.4 }}>{style.desc}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              <button
                onClick={handleCreate}
                disabled={!topic.trim()}
                style={{
                  width: '100%',
                  padding: '20px',
                  borderRadius: '20px',
                  background: !topic.trim() ? '#cbd5e0' : 'linear-gradient(135deg, #023047 0%, #219EBC 100%)',
                  color: 'white',
                  fontSize: '18px',
                  fontWeight: 800,
                  border: 'none',
                  cursor: !topic.trim() ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  transition: 'all 0.3s ease',
                  boxShadow: !topic.trim() ? 'none' : '0 10px 30px rgba(33, 158, 188, 0.3)'
                }}
                className="btn-generate"
              >
                Generate Personalized Plan <ChevronRight size={20} />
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

              <h3 style={{ fontSize: '28px', fontWeight: 800, color: '#023047', marginBottom: '16px' }}>
                Crafting Your Roadmap
              </h3>

              <div style={{ maxWidth: '400px', margin: '0 auto' }}>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={loadingStep}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    style={{ color: '#64748b', fontSize: '18px', height: '40px', fontWeight: 500 }}
                  >
                    {loadingSteps[loadingStep]}
                  </motion.p>
                </AnimatePresence>
              </div>

              <div style={{ marginTop: '50px', display: 'flex', justifyContent: 'center', gap: '10px' }}>
                {loadingSteps.map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      scale: i === loadingStep ? 1.3 : 1,
                      background: i <= loadingStep ? '#219EBC' : '#e2e8f0',
                      opacity: Math.max(0.3, 1 - Math.abs(i - loadingStep) * 0.2)
                    }}
                    style={{ width: '10px', height: '10px', borderRadius: '50%' }}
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
          box-shadow: 0 15px 40px rgba(33, 158, 188, 0.4) !important;
        }
      `}</style>
    </div>
  )
}
