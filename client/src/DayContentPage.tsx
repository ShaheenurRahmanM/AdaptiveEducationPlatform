import React, { useState, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Zap,
  Target,
  StickyNote,
  Trophy,
  Save,
  Play,
  RefreshCw,
  Check,
  Download
} from 'lucide-react'
import { getDayContent, sendFeedback, completeDay, updateDayNotes } from './api'

interface DayContentPageProps {
  token: string
  planId: number
  dayNumber: number
  totalDays: number
  onNext: () => void
  onBack: () => void
}

interface MCQItem {
  question: string
  options: string[]
  answer: number
}

interface PracticeItem {
  title: string
  description: string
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
  const [timeSpent, setTimeSpent] = useState(0)
  const [notes, setNotes] = useState('')
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({})
  const [completedSections, setCompletedSections] = useState<Record<string, boolean>>({})
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle')

  const timerRef = useRef<any>(null)

  useEffect(() => {
    timerRef.current = setInterval(() => setTimeSpent(t => t + 1), 1000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [])

  useEffect(() => {
    const savedNotes = localStorage.getItem(`notes_${planId}_${dayNumber}`)
    setNotes(savedNotes || '')

    const savedProgress = localStorage.getItem(`progress_${planId}_${dayNumber}`)
    setCompletedSections(savedProgress ? JSON.parse(savedProgress) : {})
  }, [planId, dayNumber])

  const loadContent = React.useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getDayContent(token, planId, dayNumber)
      setContent(data)
      setNotes(data.notes || '')
    } catch (err: any) {
      setError(err.message || String(err))
    } finally {
      setLoading(false)
    }
  }, [token, planId, dayNumber])

  useEffect(() => { loadContent() }, [loadContent])

  const downloadNotes = () => {
    if (!notes.trim()) return;
    const blob = new Blob([notes], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Notes_Day${dayNumber}_${planId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const saveNotes = async () => {
    setSaveStatus('saving')
    try {
      if (token) {
        await updateDayNotes(token, planId, dayNumber, notes)
      }
      localStorage.setItem(`notes_${planId}_${dayNumber}`, notes)
      setSaveStatus('saved')

      // Also trigger download as requested
      downloadNotes();

      setTimeout(() => setSaveStatus('idle'), 3000)
    } catch (err) {
      setSaveStatus('idle')
      alert('Failed to save notes to server, but they are saved locally.')
    }
  }

  const toggleSection = (section: string) => {
    const newProgress = { ...completedSections, [section]: !completedSections[section] }
    setCompletedSections(newProgress)
    localStorage.setItem(`progress_${planId}_${dayNumber}`, JSON.stringify(newProgress))
  }

  const handleFeedback = async (struggled: boolean) => {
    try {
      // Calculate real score from MCQs
      const mcqs: MCQItem[] = JSON.parse(content?.mcq || '[]')
      let correct = 0
      mcqs.forEach((m, i) => {
        if (selectedAnswers[i] === m.answer) correct++
      })
      const score = mcqs.length > 0 ? Math.round((correct / mcqs.length) * 100) : 100

      // Call the new completeDay endpoint to trigger AI model update
      await completeDay(token, planId, dayNumber, score)

      // Also send basic feedback for additional logic if needed
      await sendFeedback(token, planId, dayNumber, struggled)

      setFeedbackSent(true)

      if (!struggled && dayNumber === totalDays) {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#023047', '#219EBC', '#8ECAE6', '#fb8500', '#ffb703']
        })
      }

      setTimeout(() => {
        onNext()
        setFeedbackSent(false)
      }, 2000)
    } catch (err: any) {
      setError(err.message)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${String(secs).padStart(2, '0')}s`
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
      <div style={{ textAlign: 'center' }}>
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }} style={{ width: 60, height: 60, border: '4px solid #e2e8f0', borderTop: '4px solid #219EBC', borderRadius: '50%', margin: '0 auto 24px' }} />
        <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#023047' }}>AI is crafting your lesson...</h3>
      </div>
    </div>
  )

  const safeParse = (val: any) => {
    if (Array.isArray(val)) return val
    if (typeof val === 'object' && val !== null) return val
    try {
      if (!val || val === '[]' || val === '""') return []
      const parsed = JSON.parse(val)
      return Array.isArray(parsed) ? parsed : []
    } catch (e) {
      console.error('[DayContent] Parse error for value:', val, e)
      return []
    }
  }

  const mcqs = safeParse(content?.mcq)
  const practices = safeParse(content?.practice)
  const links = safeParse(content?.links)

  // Critical fix: If the content object itself is missing these keys, it might be an older DB record
  const hasContent = content?.theory && content.theory.length > 50

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: '100px', fontFamily: "'Inter', sans-serif" }}>
      {/* Top Nav */}
      <div style={{ position: 'sticky', top: 0, zIndex: 100, background: 'rgba(255, 255, 255, 0.8)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #edf2f7', padding: '16px 24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 600 }}>
            <ChevronLeft size={20} /> Back
          </button>
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#023047' }}>Day {dayNumber}: {content.title}</h2>
            <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={14} /> {formatTime(timeSpent)}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle2 size={14} /> {Object.values(completedSections).filter(Boolean).length} / 3 Complete</span>
            </div>
          </div>
          <div style={{ width: '80px' }}></div> {/* Spacer */}
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '40px auto', padding: '0 20px', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 350px', gap: '40px' }}>
        {/* Main Content Areas */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>

          {/* Theory Section */}
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'white', borderRadius: '32px', padding: '40px', border: '1px solid #edf2f7', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ background: '#219EBC15', color: '#219EBC', padding: '10px', borderRadius: '12px' }}><BookOpen size={24} /></div>
                <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#023047' }}>Core Concepts</h3>
              </div>
              <button
                onClick={() => toggleSection('theory')}
                style={{
                  background: completedSections.theory ? '#48bb78' : '#f1f5f9',
                  color: completedSections.theory ? 'white' : '#64748b',
                  border: 'none', padding: '8px 16px', borderRadius: '100px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px'
                }}
              >
                {completedSections.theory ? <CheckCircle2 size={16} /> : <div style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid' }} />}
                {completedSections.theory ? 'Done' : 'Mark Complete'}
              </button>
            </div>

            <div className="theory-markdown" style={{ fontSize: '16px', lineHeight: 1.8, color: '#4a5568' }}>
              <ReactMarkdown
                children={(() => {
                  let raw = content.theory || ''
                  if (typeof raw !== 'string') return String(raw)

                  // If it looks like a full JSON object (even inside code fences), try to extract just the theory
                  const cleanRaw = raw.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim()
                  if (cleanRaw.startsWith('{') && cleanRaw.includes('"theory"')) {
                    try {
                      const parsed = JSON.parse(cleanRaw)
                      if (parsed.theory) return parsed.theory
                    } catch (e) {
                      console.warn('[DayContent] Failed to parse theory as JSON fallback')
                    }
                  }

                  return raw
                })()}
                components={{
                  code({ node, inline, className, children, ...props }: any) {
                    const match = /language-(\w+)/.exec(className || '')
                    return !inline && match ? (
                      <SyntaxHighlighter
                        children={String(children).replace(/\n$/, '')}
                        style={atomDark}
                        language={match[1]}
                        PreTag="div"
                        {...props}
                      />
                    ) : (
                      <code className={className} {...props} style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontStyle: 'normal' }}>
                        {children}
                      </code>
                    )
                  }
                }}
              />
            </div>
          </motion.section>

          {/* External Resources */}
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} style={{ background: 'white', borderRadius: '32px', padding: '40px', border: '1px solid #edf2f7', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
              <div style={{ background: '#219EBC15', color: '#219EBC', padding: '10px', borderRadius: '12px' }}><ExternalLink size={24} /></div>
              <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#023047' }}>Resources & External Links</h3>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' }}>
              {links.map((link: { label: string, url: string }, idx: number) => (
                <a
                  key={idx}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    textDecoration: 'none',
                    padding: '20px',
                    borderRadius: '20px',
                    background: '#f8fafc',
                    border: '1px solid #edf2f7',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.borderColor = '#219EBC'
                    e.currentTarget.style.background = 'white'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'none'
                    e.currentTarget.style.borderColor = '#edf2f7'
                    e.currentTarget.style.background = '#f8fafc'
                  }}
                >
                  <div style={{ color: '#219EBC' }}><ExternalLink size={18} /></div>
                  <span style={{ fontSize: '15px', fontWeight: 600, color: '#023047' }}>{link.label}</span>
                  <span style={{ fontSize: '12px', color: '#64748b', wordBreak: 'break-all' }}>{link.url}</span>
                </a>
              ))}
            </div>
          </motion.section>

          {/* Interactive MCQs */}
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={{ background: 'white', borderRadius: '32px', padding: '40px', border: '1px solid #edf2f7', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ background: '#fb850015', color: '#fb8500', padding: '10px', borderRadius: '12px' }}><Target size={24} /></div>
                <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#023047' }}>Quick Quiz</h3>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {mcqs.map((mcq, idx) => (
                <div key={idx} style={{ padding: '24px', borderRadius: '24px', background: '#f8fafc', border: '1px solid #edf2f7' }}>
                  <p style={{ fontSize: '17px', fontWeight: 700, color: '#023047', marginBottom: '20px' }}>{idx + 1}. {mcq.question}</p>
                  <div style={{ display: 'grid', gap: '12px' }}>
                    {mcq.options.map((opt, oIdx) => {
                      const isSelected = selectedAnswers[idx] === oIdx
                      const isCorrect = oIdx === mcq.answer
                      const hasAnswered = selectedAnswers[idx] !== undefined

                      return (
                        <motion.button
                          key={oIdx}
                          onClick={() => setSelectedAnswers({ ...selectedAnswers, [idx]: oIdx })}
                          disabled={hasAnswered}
                          whileHover={!hasAnswered ? { x: 5 } : {}}
                          style={{
                            padding: '16px 20px',
                            borderRadius: '16px',
                            border: '2px solid',
                            borderColor: hasAnswered
                              ? (isCorrect ? '#48bb78' : (isSelected ? '#ef4444' : '#edf2f7'))
                              : (isSelected ? '#219EBC' : '#edf2f7'),
                            background: hasAnswered
                              ? (isCorrect ? '#f0fff4' : (isSelected ? '#fef2f2' : 'white'))
                              : (isSelected ? '#219EBC10' : 'white'),
                            color: hasAnswered && isCorrect ? '#22543d' : '#023047',
                            fontSize: '15px',
                            fontWeight: 600,
                            textAlign: 'left',
                            cursor: hasAnswered ? 'default' : 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}
                        >
                          <span>{opt}</span>
                          {hasAnswered && isCorrect && <CheckCircle2 size={18} />}
                        </motion.button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </motion.section>

          {/* Practice Lab */}
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={{ background: 'white', borderRadius: '32px', padding: '40px', border: '1px solid #edf2f7', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ background: '#48bb7815', color: '#48bb78', padding: '10px', borderRadius: '12px' }}><Zap size={24} /></div>
                <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#023047' }}>Practice Lab</h3>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '20px' }}>
              {practices.map((p, idx) => (
                <div key={idx} style={{ padding: '24px', borderRadius: '24px', background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%)', border: '1px solid #dcfce7' }}>
                  <h4 style={{ fontSize: '18px', fontWeight: 700, color: '#023047', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Play size={16} fill="#48bb78" color="#48bb78" /> {p.title}
                  </h4>
                  <p style={{ color: '#4a5568', fontSize: '15px', lineHeight: 1.6 }}>{p.description}</p>
                </div>
              ))}
            </div>
          </motion.section>
        </div>

        {/* Sidebar Widgets */}
        <div style={{ position: 'sticky', top: '100px', height: 'fit-content', display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* Note Taking */}
          <div style={{ background: 'white', borderRadius: '32px', padding: '24px', border: '1px solid #edf2f7', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <StickyNote size={20} color="#219EBC" />
              <h4 style={{ fontSize: '16px', fontWeight: 800, color: '#023047' }}>Personal Notes</h4>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Jot down key takeaways..."
              style={{
                width: '100%',
                height: '200px',
                padding: '16px',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                fontSize: '14px',
                outline: 'none',
                resize: 'none',
                fontFamily: 'inherit'
              }}
            />
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <button
                onClick={saveNotes}
                disabled={saveStatus === 'saving'}
                style={{
                  flex: 1, padding: '12px', borderRadius: '12px',
                  background: saveStatus === 'saved' ? '#10b981' : '#023047', color: 'white', border: 'none', fontWeight: 700,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
              >
                {saveStatus === 'saving' ? <RefreshCw size={16} className="spin-anim" /> :
                  saveStatus === 'saved' ? <Check size={16} /> : <Save size={16} />}
                {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved & Downloaded!' : 'Save & Download'}
              </button>
              <button
                onClick={downloadNotes}
                title="Download as text file"
                style={{
                  padding: '12px', borderRadius: '12px', background: '#f1f5f9', color: '#64748b', border: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#e2e8f0'}
                onMouseLeave={e => e.currentTarget.style.background = '#f1f5f9'}
              >
                <Download size={18} />
              </button>
            </div>
          </div>

          {/* Completion Status */}
          <div style={{ background: '#023047', borderRadius: '32px', padding: '32px', color: 'white', textAlign: 'center' }}>
            {feedbackSent ? (
              <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }}>
                <Trophy size={48} color="#ffb703" style={{ marginBottom: '16px' }} />
                <h4 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>Course Updated!</h4>
                <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.6)' }}>Your adaptive roadmap is being adjusted based on your performance.</p>
              </motion.div>
            ) : (
              <>
                <h4 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '16px' }}>Finished this day?</h4>
                <p style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.6)', marginBottom: '24px' }}>Let our AI know how you performed to optimize your future lessons.</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <button
                    onClick={() => handleFeedback(false)}
                    style={{ padding: '14px', borderRadius: '16px', background: '#219EBC', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer' }}
                  >
                    I mastered this!
                  </button>
                  <button
                    onClick={() => handleFeedback(true)}
                    style={{ padding: '14px', borderRadius: '16px', background: 'rgba(255, 255, 255, 0.1)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.2)', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Struggled a bit...
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
