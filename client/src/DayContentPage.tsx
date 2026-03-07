import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  BookOpen,
  Target,
  Zap,
  Play,
  Terminal,
  ExternalLink,
  MessageSquare,
  Send,
  User,
  Bot,
  X,
  FileText,
  Download,
  Save,
  Check,
  StickyNote,
  Trophy,
  RefreshCw,
  Maximize2,
  Minimize2
} from 'lucide-react'
import { getDayContent, sendFeedback, completeDay, updateDayNotes, askAITutor } from './api'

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

/**
 * Strip HTML tags from a string and convert to readable text.
 */
const clientStripHtml = (text: string): string => {
  if (!text || typeof text !== 'string') return ''
  return text
    .replace(/<h([1-6])[^>]*>(.*?)<\/h[1-6]>/gi, (_: any, n: string, content: string) => '#'.repeat(Number(n)) + ' ' + content + '\n')
    .replace(/<(strong|b)[^>]*>(.*?)<\/(strong|b)>/gi, '**$2**')
    .replace(/<(em|i)[^>]*>(.*?)<\/(em|i)>/gi, '_$2_')
    .replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, '```\n$1\n```\n')
    .replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`')
    .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim()
}

/**
 * Robustly parse an array value that may be stored as a JSON string, double-encoded, or already parsed.
 */
const safeParse = (val: any): any[] => {
  // Already an array — use as-is
  if (Array.isArray(val)) return val

  // Null / undefined / empty string / empty array string → empty
  if (val === null || val === undefined || val === '' || val === '[]' || val === '"[]"' || val === '""') return []

  // Plain object (not array) — might be a single item, return empty to avoid render errors
  if (typeof val === 'object') return []

  try {
    let clean = String(val).trim()
    // Remove markdown code fences
    clean = clean.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim()

    // Recursively parse until we get an array (handles double-stringified JSON)
    let maxAttempts = 5
    while (maxAttempts-- > 0) {
      if (clean === '' || clean === '[]') return []
      try {
        const parsed = JSON.parse(clean)
        if (Array.isArray(parsed)) return parsed
        if (typeof parsed === 'string') {
          clean = parsed.trim()
          continue
        }
        // Parsed but not an array (e.g. a number or object)
        return []
      } catch {
        // Not valid JSON — break out
        break
      }
    }
    return []
  } catch (e) {
    console.warn('[DayContent] safeParse failed for value:', typeof val, e)
    return []
  }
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
  const [completedSections, setCompletedSections] = useState<Record<string, boolean>>({})
  const [timeSpent, setTimeSpent] = useState(0)
  const [notes, setNotes] = useState('')
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [feedbackSent, setFeedbackSent] = useState(false)

  const [tutorMessages, setTutorMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([])
  const [tutorInput, setTutorInput] = useState('')
  const [isTutorLoading, setIsTutorLoading] = useState(false)
  const [isTutorMinimized, setIsTutorMinimized] = useState(true)
  const [isTutorLarge, setIsTutorLarge] = useState(false)

  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({})
  const [currentTheoryPage, setCurrentTheoryPage] = useState(0)

  const [code, setCode] = useState('// Try out the concepts here!\nconsole.log("Hello Learners!");')
  const [codeOutput, setCodeOutput] = useState<string[]>([])
  const [isRunningCode, setIsRunningCode] = useState(false)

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

  const loadContent = useCallback(async () => {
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

  const nextSection = () => {
    // Automatically mark as complete when user clicks Next from the FIRST page (or any page)
    // to ensure progressive tracking as requested.
    if (!completedSections.theory) {
      toggleSection('theory')
    }
    setCurrentTheoryPage(Math.min(sections.length - 1, currentTheoryPage + 1))
  }

  useEffect(() => {
    loadContent()
    setCurrentTheoryPage(0)
  }, [loadContent])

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
      const rawMcqs = safeParse(content?.mcq)
      const mcqs: MCQItem[] = Array.isArray(rawMcqs) ? rawMcqs : []
      let correct = 0
      mcqs.forEach((m, i) => {
        if (selectedAnswers[i] === m.answer) correct++
      })
      const score = mcqs.length > 0 ? Math.round((correct / mcqs.length) * 100) : 100

      await completeDay(token, planId, dayNumber, score)
      await sendFeedback(token, planId, dayNumber, struggled)

      setFeedbackSent(true)

      if (!struggled) {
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

  const runCode = async () => {
    setIsRunningCode(true)
    setCodeOutput(['Running...'])

    const langMap: Record<string, { language: string, version: string }> = {
      'javascript': { language: 'node', version: '18.15.0' },
      'python': { language: 'python', version: '3.10.0' },
      'java': { language: 'java', version: '15.0.2' },
      'cpp': { language: 'cpp', version: '10.2.0' },
      'c++': { language: 'cpp', version: '10.2.0' },
      'go': { language: 'go', version: '1.16.2' },
      'rust': { language: 'rust', version: '1.54.0' },
      'ruby': { language: 'ruby', version: '3.0.1' }
    }

    const { language, version } = langMap[detectedLanguage] || langMap['javascript']

    try {
      const resp = await fetch('https://emkc.org/api/v2/piston/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          version,
          files: [{ content: code }]
        })
      })

      const result = await resp.json()
      if (result.run) {
        const output = []
        if (result.run.stdout) output.push(result.run.stdout)
        if (result.run.stderr) output.push(`Error: ${result.run.stderr}`)
        if (output.length === 0) output.push('(No output)')
        setCodeOutput(output.join('\n').split('\n'))
      } else {
        throw new Error('Execution failed')
      }
    } catch (err: any) {
      setCodeOutput([`Error: ${err.message}`])
    } finally {
      setIsRunningCode(false)
    }
  }

  const handleTutorSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tutorInput.trim() || isTutorLoading) return

    const userMsg = { role: 'user' as const, content: tutorInput }
    setTutorMessages(prev => [...prev, userMsg])
    const input = tutorInput
    setTutorInput('')
    setIsTutorLoading(true)

    try {
      const context = `Lesson Topic: ${content?.title}\nTheory: ${content?.theory?.substring(0, 1000)}...`
      const res = await askAITutor(token, input, context)
      setTutorMessages(prev => [...prev, { role: 'assistant', content: res }])
    } catch (err: any) {
      setTutorMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I am having trouble connecting right now.' }])
    } finally {
      setIsTutorLoading(false)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${String(secs).padStart(2, '0')}s`
  }

  const theoryText = useMemo(() => {
    if (!content?.theory) return ''
    let t = content.theory
    if (typeof t !== 'string') t = String(t)

    // Clean JSON wrapper if the AI sent theory as a JSON string inside the field
    let clean = t.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim()
    if (clean.startsWith('{')) {
      try {
        const parsed = JSON.parse(clean)
        if (parsed.theory) clean = typeof parsed.theory === 'string' ? parsed.theory : JSON.stringify(parsed.theory)
        else if (typeof parsed === 'object') clean = Object.values(parsed).map(v => String(v)).join('\n\n')
      } catch (e) { clean = t }
    } else {
      clean = t
    }

    // Strip any residual HTML tags (e.g. from older cached content in DB)
    const htmlTagRegex = /<(p|div|span|h[1-6]|br|li|ul|ol|pre|strong|em|b|i)\b/i
    if (htmlTagRegex.test(clean)) {
      console.warn('[DayContent] HTML detected in theory, stripping...')
      clean = clientStripHtml(clean)
    }

    // Ensure at least one ### header exists so pagination works
    if (!clean.includes('### ') && clean.length > 100) {
      clean = `### ${content?.title || 'Overview'}\n\n${clean}`
    }

    return clean
  }, [content?.theory, content?.title])

  const sections = useMemo(() => {
    return theoryText.split(/(?=### )/).filter((s: string) => s.trim().length > 0)
  }, [theoryText])

  const detectedLanguage = useMemo(() => {
    const t = (content?.title || '').toLowerCase()
    const pt = (content?.planTopic || '').toLowerCase()
    const fullText = (t + ' ' + pt + ' ' + theoryText.substring(0, 500)).toLowerCase()

    if (fullText.includes('java ') || fullText.includes('java,') || fullText.includes('public class ')) return 'java'
    if (fullText.includes('python') || fullText.includes('import ') || fullText.includes('def ')) {
      if (fullText.includes('java')) {
        // disambiguate if both mentioned, title usually wins
        if (t.includes('java')) return 'java'
        return 'python'
      }
      return 'python'
    }
    if (fullText.includes('javascript') || fullText.includes(' js') || fullText.includes('react') || fullText.includes('console.log')) return 'javascript'
    if (fullText.includes('cpp') || fullText.includes('c++') || fullText.includes('#include')) return 'cpp'
    if (fullText.includes('rust') || fullText.includes('fn main')) return 'rust'
    if (fullText.includes(' go ') || fullText.includes('golang') || fullText.includes('package main')) return 'go'
    if (fullText.includes('ruby')) return 'ruby'

    return 'javascript' // Default
  }, [content?.title, content?.planTopic, theoryText])

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
      <div style={{ textAlign: 'center' }}>
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }} style={{ width: 60, height: 60, border: '4px solid #e2e8f0', borderTop: '4px solid #219EBC', borderRadius: '50%', margin: '0 auto 24px' }} />
        <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#023047' }}>AI is crafting your lesson...</h3>
      </div>
    </div>
  )

  if (error) return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: '20px' }}>
      <div style={{ background: '#fef2f2', padding: '32px', borderRadius: '24px', border: '1px solid #fee2e2', textAlign: 'center', maxWidth: '400px' }}>
        <X size={48} color="#ef4444" style={{ marginBottom: '16px' }} />
        <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#991b1b', marginBottom: '8px' }}>Oops! Loading Failed</h3>
        <p style={{ color: '#b91c1c', fontSize: '14px', marginBottom: '24px' }}>{error}</p>
        <button onClick={loadContent} style={{ background: '#ef4444', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '12px', fontWeight: 700, cursor: 'pointer' }}>
          Try Again
        </button>
      </div>
    </div>
  )

  if (!content) return null

  const mcqs = safeParse(content?.mcq)
  const practices = safeParse(content?.practice)
  const links = safeParse(content?.links)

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
          <div style={{ width: '80px' }}></div>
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

            <div className="theory-markdown" style={{
              fontSize: '16px',
              lineHeight: 1.8,
              color: '#4a5568',
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
              maxWidth: '100%'
            }}>
              {sections.length > 0 ? (
                <>
                  <ReactMarkdown
                    children={sections[currentTheoryPage]}
                    components={{
                      code({ node, inline, className, children, ...props }: any) {
                        const match = /language-(\w+)/.exec(className || '')
                        return !inline && match ? (
                          <div style={{ position: 'relative', margin: '24px 0', maxWidth: '100%', overflowX: 'auto' }}>
                            <SyntaxHighlighter
                              children={String(children).replace(/\n$/, '')}
                              style={atomDark}
                              language={match[1]}
                              PreTag="div"
                              customStyle={{ borderRadius: '16px', fontSize: '14px', padding: '24px', margin: 0 }}
                              {...props}
                            />
                          </div>
                        ) : (
                          <code className={className} {...props} style={{ background: '#f1f5f9', padding: '4px 8px', borderRadius: '6px', color: '#023047', fontWeight: 600, fontSize: '0.9em' }}>
                            {children}
                          </code>
                        )
                      }
                    }}
                  />

                  {/* Internal Pagination Controls */}
                  {sections.length > 1 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '48px', paddingTop: '32px', borderTop: '1px solid #edf2f7' }}>
                      <button
                        onClick={() => setCurrentTheoryPage(Math.max(0, currentTheoryPage - 1))}
                        disabled={currentTheoryPage === 0}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', background: 'white', color: '#023047', fontWeight: 700, cursor: currentTheoryPage === 0 ? 'default' : 'pointer', opacity: currentTheoryPage === 0 ? 0.5 : 1 }}
                      >
                        <ChevronLeft size={20} /> Previous
                      </button>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#64748b' }}>
                        Section {currentTheoryPage + 1} of {sections.length}
                      </div>
                      <button
                        onClick={nextSection}
                        disabled={currentTheoryPage === sections.length - 1}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 20px', borderRadius: '12px', border: 'none', background: '#023047', color: 'white', fontWeight: 700, cursor: currentTheoryPage === sections.length - 1 ? 'default' : 'pointer', opacity: currentTheoryPage === sections.length - 1 ? 0.5 : 1 }}
                      >
                        Next <ChevronRight size={20} />
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ padding: '60px', textAlign: 'center', background: '#f8fafc', borderRadius: '24px', border: '1px dashed #cbd5e1', color: '#64748b' }}>
                  No theory content available.
                </div>
              )}
            </div>
          </motion.section>

          {/* Practice Lab */}
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} style={{ background: 'white', borderRadius: '32px', padding: '40px', border: '1px solid #edf2f7', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
              <div style={{ background: '#48bb7815', color: '#48bb78', padding: '10px', borderRadius: '12px' }}><Zap size={24} /></div>
              <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#023047' }}>Practice Lab</h3>
            </div>

            <div style={{ display: 'grid', gap: '20px' }}>
              {practices.length > 0 ? practices.map((p: any, idx: number) => (
                <div key={idx} style={{ padding: '24px', borderRadius: '24px', background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%)', border: '1px solid #dcfce7' }}>
                  <h4 style={{ fontSize: '18px', fontWeight: 700, color: '#023047', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Play size={16} fill="#48bb78" color="#48bb78" /> {p.title}
                  </h4>
                  <p style={{ color: '#4a5568', fontSize: '15px', lineHeight: 1.6 }}>{p.description}</p>
                </div>
              )) : (
                <div style={{ padding: '40px', textAlign: 'center', background: '#f8fafc', borderRadius: '24px', border: '1px dashed #cbd5e1', color: '#64748b' }}>
                  Complete the theory to unlock practice labs.
                </div>
              )}
            </div>

            {/* Mini Compiler */}
            <div style={{ marginTop: '40px', background: '#0f172a', borderRadius: '24px', overflow: 'hidden', border: '1px solid #1e293b' }}>
              <div style={{ background: '#1e293b', padding: '12px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#94a3b8', fontSize: '14px', fontWeight: 600 }}>
                  <Terminal size={16} /> {detectedLanguage.toUpperCase()} Playground
                </div>
                <div style={{ fontSize: '11px', color: '#48bb78', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Zap size={12} /> Cloud Execution
                </div>
                <button
                  onClick={runCode}
                  disabled={isRunningCode}
                  style={{ background: '#219EBC', color: 'white', border: 'none', padding: '6px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, cursor: isRunningCode ? 'default' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px', opacity: isRunningCode ? 0.7 : 1 }}
                >
                  {isRunningCode ? <RefreshCw size={14} className="spin-anim" /> : <Play size={14} fill="white" />}
                  {isRunningCode ? 'Running...' : 'Run'}
                </button>
              </div>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                style={{
                  width: '100%', height: '180px', padding: '20px', background: '#0f172a', color: '#e2e8f0',
                  border: 'none', outline: 'none', fontFamily: '"Fira Code", monospace', fontSize: '14px', resize: 'none'
                }}
              />
              {codeOutput.length > 0 && (
                <div style={{ background: '#020617', padding: '16px 20px', borderTop: '1px solid #1e293b', maxHeight: '150px', overflowY: 'auto' }}>
                  {codeOutput.map((line, i) => (
                    <div key={i} style={{ color: line.startsWith('Error') ? '#ef4444' : '#10b981', fontSize: '13px', fontFamily: 'monospace', marginBottom: '4px' }}>
                      {line}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.section>

          {/* External Links */}
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={{ background: 'white', borderRadius: '32px', padding: '40px', border: '1px solid #edf2f7', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
              <div style={{ background: '#219EBC15', color: '#219EBC', padding: '10px', borderRadius: '12px' }}><ExternalLink size={24} /></div>
              <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#023047' }}>Resources & Links</h3>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' }}>
              {links.length > 0 ? links.map((link: any, idx: number) => (
                <a
                  key={idx}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: 'none', padding: '20px', borderRadius: '20px', background: '#f8fafc', border: '1px solid #edf2f7', display: 'flex', flexDirection: 'column', gap: '12px' }}
                >
                  <div style={{ color: '#219EBC' }}><ExternalLink size={18} /></div>
                  <span style={{ fontSize: '15px', fontWeight: 600, color: '#023047' }}>{link.label}</span>
                  <span style={{ fontSize: '12px', color: '#64748b', wordBreak: 'break-all' }}>{link.url}</span>
                </a>
              )) : (
                <div style={{ textAlign: 'center', gridColumn: '1/-1', color: '#64748b' }}>No extra resources for today.</div>
              )}
            </div>
          </motion.section>

          {/* Quiz Section - LAST */}
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} style={{ background: 'white', borderRadius: '32px', padding: '40px', border: '1px solid #edf2f7', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
              <div style={{ background: '#fb850015', color: '#fb8500', padding: '10px', borderRadius: '12px' }}><Target size={24} /></div>
              <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#023047' }}>Quick Quiz</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {mcqs.length > 0 ? mcqs.map((mcq: any, idx: number) => (
                <div key={idx} style={{ padding: '24px', borderRadius: '24px', background: '#f8fafc', border: '1px solid #edf2f7' }}>
                  <p style={{ fontSize: '17px', fontWeight: 700, color: '#023047', marginBottom: '20px' }}>{idx + 1}. {mcq.question}</p>
                  <div style={{ display: 'grid', gap: '12px' }}>
                    {mcq.options.map((opt: string, oIdx: number) => {
                      const isSelected = selectedAnswers[idx] === oIdx
                      const isCorrect = oIdx === mcq.answer
                      const hasAnswered = selectedAnswers[idx] !== undefined
                      return (
                        <button
                          key={oIdx}
                          onClick={() => setSelectedAnswers({ ...selectedAnswers, [idx]: oIdx })}
                          disabled={hasAnswered}
                          style={{
                            padding: '16px 20px', borderRadius: '16px', border: '2px solid', textAlign: 'left', fontWeight: 600, cursor: hasAnswered ? 'default' : 'pointer',
                            borderColor: hasAnswered ? (isCorrect ? '#48bb78' : (isSelected ? '#ef4444' : '#edf2f7')) : (isSelected ? '#219EBC' : '#edf2f7'),
                            background: hasAnswered ? (isCorrect ? '#f0fff4' : (isSelected ? '#fef2f2' : 'white')) : 'white',
                            color: '#023047'
                          }}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )) : (
                <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Quiz will appear here once content is ready.</div>
              )}
            </div>
          </motion.section>
        </div>

        {/* Sidebar */}
        <div style={{ position: 'sticky', top: '100px', height: 'fit-content', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ background: 'white', borderRadius: '32px', padding: '24px', border: '1px solid #edf2f7', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <StickyNote size={20} color="#219EBC" />
              <h4 style={{ fontSize: '16px', fontWeight: 800, color: '#023047' }}>Notes</h4>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Take notes..."
              style={{ width: '100%', height: '180px', padding: '16px', borderRadius: '16px', border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: '14px', outline: 'none', resize: 'none' }}
            />
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <button onClick={saveNotes} style={{ flex: 1, padding: '12px', borderRadius: '12px', background: '#023047', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                {saveStatus === 'saving' ? <RefreshCw size={16} className="spin-anim" /> : <Save size={16} />}
                {saveStatus === 'saved' ? 'Saved!' : 'Save'}
              </button>
              <button onClick={downloadNotes} style={{ padding: '12px', borderRadius: '12px', background: '#f1f5f9', border: 'none', cursor: 'pointer' }}><Download size={18} /></button>
            </div>
          </div>

          <div style={{ background: '#023047', borderRadius: '32px', padding: '32px', color: 'white', textAlign: 'center' }}>
            <h4 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '16px' }}>Day Complete?</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button onClick={() => handleFeedback(false)} style={{ padding: '14px', borderRadius: '16px', background: '#219EBC', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer' }}>I mastered this!</button>
              <button onClick={() => handleFeedback(true)} style={{ padding: '14px', borderRadius: '16px', background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)', cursor: 'pointer' }}>Struggled a bit...</button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating AI Tutor */}
      <div style={{ position: 'fixed', bottom: '30px', right: '30px', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '16px' }}>
        <AnimatePresence>
          {!isTutorMinimized && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 20 }}
              style={{
                background: 'white',
                borderRadius: '24px',
                border: '1px solid #edf2f7',
                overflow: 'hidden',
                boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
                display: 'flex',
                flexDirection: 'column',
                width: isTutorLarge ? '600px' : '350px',
                height: isTutorLarge ? '700px' : '450px',
                transition: 'width 0.3s ease, height 0.3s ease'
              }}
            >
              <div style={{ background: '#219EBC', padding: '14px 20px', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Bot size={20} />
                  <span style={{ fontWeight: 800 }}>AI Tutor</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button onClick={() => setIsTutorLarge(!isTutorLarge)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', opacity: 0.8 }}>
                    {isTutorLarge ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                  </button>
                  <button onClick={() => setIsTutorMinimized(true)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                    <X size={20} />
                  </button>
                </div>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', padding: '16px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {tutorMessages.map((msg, i) => (
                  <div key={i} style={{
                    alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '85%',
                    padding: '10px 14px',
                    borderRadius: '16px',
                    fontSize: '13px',
                    background: msg.role === 'user' ? '#023047' : 'white',
                    color: msg.role === 'user' ? 'white' : '#023047',
                    border: '1px solid #edf2f7',
                    boxShadow: msg.role === 'assistant' ? '0 2px 4px rgba(0,0,0,0.02)' : 'none'
                  }}>
                    <ReactMarkdown
                      children={msg.content}
                      components={{
                        p: ({ children }) => <p style={{ margin: 0 }}>{children}</p>,
                        code: ({ node, inline, className, children, ...props }: any) => {
                          const match = /language-(\w+)/.exec(className || '')
                          return !inline && match ? (
                            <SyntaxHighlighter
                              children={String(children).replace(/\n$/, '')}
                              style={atomDark}
                              language={match[1]}
                              PreTag="div"
                              customStyle={{ fontSize: '11px', borderRadius: '8px', padding: '12px', margin: '8px 0' }}
                              {...props}
                            />
                          ) : (
                            <code style={{ background: '#f1f5f9', padding: '2px 4px', borderRadius: '4px' }}>{children}</code>
                          )
                        }
                      }}
                    />
                  </div>
                ))}
                {isTutorLoading && (
                  <div style={{ alignSelf: 'flex-start', background: 'white', padding: '10px 14px', borderRadius: '16px', display: 'flex', gap: '4px' }}>
                    <div className="dot-typing" />
                  </div>
                )}
              </div>
              <form onSubmit={handleTutorSubmit} style={{ padding: '12px', borderTop: '1px solid #edf2f7', display: 'flex', gap: '8px' }}>
                <input value={tutorInput} onChange={e => setTutorInput(e.target.value)} placeholder="Ask a question..." style={{ flex: 1, border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 12px', fontSize: '13px', outline: 'none' }} />
                <button disabled={isTutorLoading} style={{ background: '#219EBC', color: 'white', border: 'none', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer' }}><Send size={18} /></button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => setIsTutorMinimized(!isTutorMinimized)} style={{ width: '60px', height: '60px', borderRadius: '50%', background: '#023047', color: 'white', border: 'none', boxShadow: '0 8px 20px rgba(0,0,0,0.2)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {isTutorMinimized ? <Bot size={28} /> : <X size={28} />}
        </motion.button>
      </div>
    </div>
  )
}
