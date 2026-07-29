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
  Minimize2,
  Video,
  Pause
} from 'lucide-react'
import { getDayContent, sendFeedback, completeDay, updateDayNotes, askAITutor } from './api'
import GameSimulator from './components/game/GameSimulator'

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
const getYouTubeThumbnail = (url: string) => {
  if (!url) return null;
  const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://img.youtube.com/vi/${match[2]}/mqdefault.jpg`;
  }
  return null;
}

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
  const [selectedLang, setSelectedLang] = useState<string>('javascript')
  const [isTutorMinimized, setIsTutorMinimized] = useState(true)
  const [isTutorLarge, setIsTutorLarge] = useState(false)

  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({})
  const [currentTheoryPage, setCurrentTheoryPage] = useState(0)

  const [code, setCode] = useState('// Try out the concepts here!\nconsole.log("Hello Learners!");')
  const [codeOutput, setCodeOutput] = useState<string[]>([])
  const [isRunningCode, setIsRunningCode] = useState(false)
  const [theoryPagesViewed, setTheoryPagesViewed] = useState<Set<number>>(new Set([0]))
  const [hasAttemptedQuiz, setHasAttemptedQuiz] = useState(false)
  const [isMastered, setIsMastered] = useState(false)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)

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


  useEffect(() => {
    loadContent()
    setCurrentTheoryPage(0)
    window.speechSynthesis.cancel()
    setIsPlayingAudio(false)
  }, [loadContent])

  const toggleAudio = (text: string) => {
    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
    } else {
      const utterance = new SpeechSynthesisUtterance(text.replace(/[#*`]/g, ''));
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.onend = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
      setIsPlayingAudio(true);
    }
  };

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
      setIsMastered(true)

      if (!struggled) {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#023047', '#219EBC', '#8ECAE6', '#fb8500', '#ffb703']
        })
      }

      setTimeout(() => {
        setFeedbackSent(false)
      }, 2000)
    } catch (err: any) {
      setError(err.message)
    }
  }

  const runCode = async () => {
    setIsRunningCode(true)
    setCodeOutput(['Executing...'])

    // Default piston mapping
    const versionMap: Record<string, string> = {
      'javascript': '18.15.0',
      'python': '3.10.0',
      'java': '15.0.2',
      'cpp': '10.2.0',
      'c': '10.2.0',
      'go': '1.16.2',
      'rust': '1.68.2',
      'ruby': '3.0.1'
    }

    try {
      const res = await fetch('https://emscripten.org/ -- NOTE: Using Piston API proxy', {
        /* Since we want a universal solution locally without backend dependencies for arbitrary code execution, 
           we will use the free open Piston API (https://github.com/engineer-man/piston) */
      })
      
      const payload = {
        language: selectedLang,
        version: versionMap[selectedLang] || '*',
        files: [{ content: code }]
      };

      const executeRes = await fetch('https://emacs.piston.rs/api/v2/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!executeRes.ok) throw new Error('Failed to reach compilation server');
      const data = await executeRes.json();
      
      const output = data.run?.output || data.compile?.output || 'No output generated';
      const lines = output.split('\n').filter((l: string) => l.trim() !== '');
      
      if (data.run?.code !== 0 && data.compile?.code !== 0) {
        setCodeOutput([`Error (${data.run?.code || data.compile?.code}):`, ...lines]);
      } else {
        setCodeOutput(lines.length > 0 ? lines : ['[Program exited without output]']);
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

  const nextSection = () => {
    const nextIdx = currentTheoryPage + 1
    if (nextIdx < sections.length) {
      setCurrentTheoryPage(nextIdx)
      setTheoryPagesViewed(prev => new Set([...prev, nextIdx]))
    }
  }

  const isDayReadyForCompletion = theoryPagesViewed.size === sections.length && hasAttemptedQuiz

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

  useEffect(() => {
    setSelectedLang(detectedLanguage)
  }, [detectedLanguage])

  const theme = useMemo(() => {
    const style = (content?.learningStyle || 'standard').toLowerCase()
    switch (style) {
      case 'game': return { bg: '#020617', text: '#cbd5e1', heading: '#38bdf8', cardBg: '#0f172a', navBg: 'rgba(2, 6, 23, 0.9)', font: '"Courier New", monospace', border: '#1e293b', accent: '#3b82f6', success: '#10b981' }
      case 'story': return { bg: '#fef3c7', text: '#451a03', heading: '#451a03', cardBg: '#fffbeb', navBg: 'rgba(254, 243, 199, 0.9)', font: '"Georgia", serif', border: '#fde68a', accent: '#b45309', success: '#059669' }
      case 'puzzle': return { bg: '#0f172a', text: '#e2e8f0', heading: '#f8fafc', cardBg: '#1e293b', navBg: 'rgba(15, 23, 42, 0.9)', font: '"Courier New", monospace', border: '#334155', accent: '#fbbf24', success: '#fbbf24' }
      case 'visual': return { bg: '#fafafa', text: '#262626', heading: '#000000', cardBg: '#ffffff', navBg: 'rgba(255, 255, 255, 0.9)', font: '"Inter", sans-serif', border: '#e5e5e5', accent: '#000000', success: '#000000' }
      case 'podcast': return { bg: '#0f172a', text: '#f3e8ff', heading: '#f472b6', cardBg: '#1e1b4b', navBg: 'rgba(15, 23, 42, 0.9)', font: 'sans-serif', border: '#312e81', accent: '#ec4899', success: '#a855f7' }
      default: return { bg: '#f8fafc', text: '#334155', heading: '#0f172a', cardBg: '#ffffff', navBg: 'rgba(255, 255, 255, 0.8)', font: '"Inter", sans-serif', border: '#e2e8f0', accent: '#0891b2', success: '#10b981' }
    }
  }, [content?.learningStyle])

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
  const videoLinks = safeParse(content?.videoLinks)

  const mode = (content?.learningStyle || 'standard').toLowerCase()

  // ─── Shared UI Helpers ───

  const renderTheoryMarkdown = (text: string) => (
    <ReactMarkdown
      children={text}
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
            <code className={className} {...props} style={{ background: 'rgba(0,0,0,0.05)', padding: '4px 8px', borderRadius: '6px', fontWeight: 600, fontSize: '0.9em' }}>
              {children}
            </code>
          )
        }
      }}
    />
  )

  const renderStandardTheory = () => (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ background: theme.cardBg, borderRadius: '32px', padding: '40px', border: `1px solid ${theme.border}`, boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ background: `${theme.accent}15`, color: theme.accent, padding: '10px', borderRadius: '12px' }}><BookOpen size={24} /></div>
          <h3 style={{ fontSize: '24px', fontWeight: 800, color: theme.heading }}>Core Concepts</h3>
        </div>
        <button onClick={() => toggleSection('theory')} style={{ background: completedSections.theory ? '#48bb78' : '#f1f5f9', color: completedSections.theory ? 'white' : '#64748b', border: 'none', padding: '8px 16px', borderRadius: '100px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
          {completedSections.theory ? <CheckCircle2 size={16} /> : <div style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid' }} />}
          {completedSections.theory ? 'Done' : 'Mark Complete'}
        </button>
      </div>
      <div className="theory-markdown" style={{ fontSize: '16px', lineHeight: 1.8, color: theme.text, overflowWrap: 'break-word', wordBreak: 'break-word' }}>
        {sections.length > 0 ? (
          <>
            {renderTheoryMarkdown(sections[currentTheoryPage])}
            {sections.length > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '48px', paddingTop: '32px', borderTop: `1px solid ${theme.border}` }}>
                <button onClick={() => setCurrentTheoryPage(Math.max(0, currentTheoryPage - 1))} disabled={currentTheoryPage === 0} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 20px', borderRadius: '12px', border: `1px solid ${theme.border}`, background: theme.bg, color: theme.text, fontWeight: 700, cursor: currentTheoryPage === 0 ? 'default' : 'pointer', opacity: currentTheoryPage === 0 ? 0.5 : 1 }}>
                  <ChevronLeft size={20} /> Previous
                </button>
                <div style={{ fontSize: '14px', fontWeight: 600, color: theme.text, opacity: 0.7 }}>Section {currentTheoryPage + 1} of {sections.length}</div>
                <button onClick={nextSection} disabled={currentTheoryPage === sections.length - 1} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 20px', borderRadius: '12px', border: 'none', background: theme.accent, color: 'white', fontWeight: 700, cursor: currentTheoryPage === sections.length - 1 ? 'default' : 'pointer', opacity: currentTheoryPage === sections.length - 1 ? 0.5 : 1 }}>
                  Next <ChevronRight size={20} />
                </button>
              </div>
            )}
          </>
        ) : <div style={{ padding: '60px', textAlign: 'center', color: theme.text, opacity: 0.6 }}>No theory content available.</div>}
      </div>
    </motion.section>
  )

  const renderGameTheory = () => (
    <GameSimulator
      dayNumber={dayNumber}
      theorySections={sections}
      mcqs={mcqs}
      isTheoryCompleted={!!completedSections.theory}
      onMarkTheoryComplete={() => toggleSection('theory')}
      onComplete={(score) => handleFeedback(score < 60)} // Simplified feedback logic
    />
  )

  const renderStoryTheory = () => (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ background: '#fffbeb', borderRadius: '12px', padding: '60px 40px', border: '1px solid #fde68a', boxShadow: 'inset 0 0 40px rgba(180, 83, 9, 0.05), 0 10px 30px rgba(0,0,0,0.05)', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: '30px', width: '2px', background: 'rgba(180, 83, 9, 0.1)' }} />
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h3 style={{ fontSize: '32px', color: '#451a03', fontFamily: '"Georgia", serif', fontStyle: 'italic', marginBottom: '16px' }}>Chapter {dayNumber}</h3>
        <div style={{ width: '40px', height: '2px', background: '#b45309', margin: '0 auto' }} />
      </div>
      <div className="theory-markdown story-mode-reader" style={{ fontSize: '18px', lineHeight: 2, color: '#78350f', fontFamily: '"Georgia", serif' }}>
         {sections.length > 0 ? (
          <>
            <div style={{ paddingLeft: '20px' }}>{renderTheoryMarkdown(sections[currentTheoryPage])}</div>
            {sections.length > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '60px', borderTop: '1px solid rgba(180, 83, 9, 0.2)', paddingTop: '30px' }}>
                <button onClick={() => setCurrentTheoryPage(Math.max(0, currentTheoryPage - 1))} disabled={currentTheoryPage === 0} style={{ background: 'none', border: 'none', color: '#b45309', fontFamily: '"Georgia", serif', fontSize: '16px', cursor: currentTheoryPage === 0 ? 'default' : 'pointer', opacity: currentTheoryPage === 0 ? 0.3 : 1 }}>
                  ← Turn Back
                </button>
                <div style={{ fontSize: '14px', fontStyle: 'italic', color: '#92400e' }}>Page {currentTheoryPage + 1} of {sections.length}</div>
                <button onClick={nextSection} disabled={currentTheoryPage === sections.length - 1} style={{ background: 'none', border: 'none', color: '#b45309', fontFamily: '"Georgia", serif', fontSize: '16px', cursor: currentTheoryPage === sections.length - 1 ? 'default' : 'pointer', opacity: currentTheoryPage === sections.length - 1 ? 0.3 : 1 }}>
                  Continue Reading →
                </button>
              </div>
            )}
          </>
        ) : null}
      </div>
    </motion.section>
  )

  const renderVisualTheory = () => (
    <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
       <div style={{ gridColumn: '1 / -1', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '28px', fontWeight: 900, letterSpacing: '-1px', color: '#000' }}>Knowledge Mapping</h3>
          <button onClick={() => toggleSection('theory')} style={{ background: completedSections.theory ? '#000' : '#fff', color: completedSections.theory ? '#fff' : '#000', border: '2px solid #000', padding: '10px 20px', borderRadius: '0', fontWeight: 800, cursor: 'pointer' }}>
            {completedSections.theory ? 'VERIFIED' : 'MARK VERIFIED'}
          </button>
       </div>
       {sections.map((sec: string, idx: number) => (
         <div key={idx} style={{ background: '#fff', border: '1px solid #e5e5e5', padding: '30px', boxShadow: '4px 4px 0 #000', transition: 'transform 0.2s', ...((idx === currentTheoryPage) ? { transform: 'translateY(-4px)', boxShadow: '8px 8px 0 #000', borderColor: '#000' } : {}) }}>
            <div style={{ width: '40px', height: '40px', background: '#f3f4f6', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, marginBottom: '20px' }}>{idx + 1}</div>
            <div className="theory-markdown" style={{ fontSize: '15px', color: '#404040' }}>{renderTheoryMarkdown(sec)}</div>
         </div>
       ))}
    </motion.section>
  )

  const renderPodcastTheory = () => (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ background: theme.cardBg, borderRadius: '32px', padding: '40px', border: `1px solid ${theme.border}`, boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
      <div style={{ background: isPlayingAudio ? '#10b981' : '#f43f5e', borderRadius: '24px', padding: '30px', color: 'white', display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '40px', boxShadow: isPlayingAudio ? '0 10px 30px rgba(16, 185, 129, 0.2)' : '0 10px 30px rgba(244, 63, 94, 0.2)', transition: 'all 0.3s' }}>
        <button 
          onClick={() => toggleAudio(sections[currentTheoryPage])}
          style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'white', color: isPlayingAudio ? '#10b981' : '#f43f5e', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s', transform: isPlayingAudio ? 'scale(1.1)' : 'scale(1)' }}
        >
          {isPlayingAudio ? <Pause size={32} fill={isPlayingAudio ? '#10b981' : '#f43f5e'} /> : <Play size={32} fill="#f43f5e" />}
        </button>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 700, opacity: 0.8, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>{isPlayingAudio ? 'Now Playing' : 'Episode'} Day {dayNumber}</div>
          <h3 style={{ fontSize: '24px', fontWeight: 800 }}>{content.title}</h3>
          {isPlayingAudio && (
            <div style={{ display: 'flex', gap: '3px', marginTop: '12px' }}>
              {[1,2,3,4,5].map(i => (
                <motion.div 
                  key={i}
                  animate={{ height: [8, 20, 8] }}
                  transition={{ duration: 0.5 + (i * 0.1), repeat: Infinity }}
                  style={{ width: '3px', background: 'white', borderRadius: '2px' }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h4 style={{ fontSize: '18px', fontWeight: 800, color: theme.heading, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
           <FileText size={20} color={theme.accent} /> Transcript
        </h4>
        <div className="theory-markdown" style={{ fontSize: '17px', lineHeight: 1.9, color: theme.text }}>
          {sections.length > 0 ? (
            <>
              {renderTheoryMarkdown(sections[currentTheoryPage])}
              {sections.length > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '40px' }}>
                  <button onClick={() => setCurrentTheoryPage(Math.max(0, currentTheoryPage - 1))} disabled={currentTheoryPage === 0} style={{ background: 'transparent', border: 'none', color: theme.accent, fontWeight: 700, cursor: currentTheoryPage === 0 ? 'default' : 'pointer', opacity: currentTheoryPage === 0 ? 0.5 : 1 }}>Previous Segment</button>
                  <button onClick={nextSection} disabled={currentTheoryPage === sections.length - 1} style={{ background: 'transparent', border: 'none', color: theme.accent, fontWeight: 700, cursor: currentTheoryPage === sections.length - 1 ? 'default' : 'pointer', opacity: currentTheoryPage === sections.length - 1 ? 0.5 : 1 }}>Next Segment</button>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </motion.section>
  )

  const renderPracticeLab = () => {
    if (mode === 'game') return null; // Simulator handles it
    // Shared Practice UI wrapper
    return (
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} style={{ background: theme.cardBg, borderRadius: mode === 'visual' ? '0' : '32px', padding: '40px', border: `1px solid ${theme.border}`, boxShadow: mode === 'visual' ? '4px 4px 0 #000' : '0 4px 12px rgba(0,0,0,0.02)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
          <div style={{ background: mode === 'game' ? 'transparent' : `${theme.accent}15`, border: mode === 'game' ? '1px solid #3b82f6' : 'none', color: theme.accent, padding: '10px', borderRadius: mode === 'visual' ? '0' : '12px' }}><Zap size={24} /></div>
          <h3 style={{ fontSize: '24px', fontWeight: 800, color: theme.heading, fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit', textTransform: mode === 'game' ? 'uppercase' : 'none' }}>
            {mode === 'game' ? 'Training Simulator' : mode === 'story' ? 'The Trials' : mode === 'podcast' ? 'Show Exercises' : 'Practice Lab'}
          </h3>
        </div>

        <div style={{ display: 'grid', gap: '20px' }}>
          {practices.length > 0 ? practices.map((p: any, idx: number) => (
            <div key={idx} style={{ padding: '24px', borderRadius: mode === 'visual' ? '0' : '24px', background: mode === 'game' ? '#020617' : mode === 'visual' ? '#f3f4f6' : `linear-gradient(135deg, ${theme.bg} 0%, ${theme.cardBg} 100%)`, border: mode === 'game' ? '1px solid #334155' : mode === 'visual' ? '1px solid #e5e5e5' : `1px solid ${theme.border}` }}>
              <h4 style={{ fontSize: '18px', fontWeight: 700, color: theme.heading, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px', fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit' }}>
                <Play size={16} fill={theme.accent} color={theme.accent} /> {p.title}
              </h4>
              <p style={{ color: theme.text, fontSize: '15px', lineHeight: 1.6, fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit' }}>{p.description}</p>
            </div>
          )) : (
            <div style={{ padding: '40px', textAlign: 'center', background: theme.bg, borderRadius: '24px', border: `1px dashed ${theme.border}`, color: theme.text, opacity: 0.6 }}>
              Complete the theory to unlock practice labs.
            </div>
          )}
        </div>

        {/* Mini Compiler */}
        <div style={{ marginTop: '40px', background: mode === 'game' ? '#000' : '#0f172a', borderRadius: mode === 'visual' ? '0' : '24px', overflow: 'hidden', border: mode === 'game' ? '1px solid #22c55e' : '1px solid #1e293b', boxShadow: mode === 'game' ? '0 0 20px rgba(34, 197, 94, 0.1)' : 'none' }}>
          <div style={{ background: mode === 'game' ? '#052e16' : '#1e293b', padding: '12px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: mode === 'game' ? '1px solid #22c55e' : 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: mode === 'game' ? '#22c55e' : '#94a3b8', fontSize: '14px', fontWeight: 600, fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit' }}>
              <Terminal size={16} /> 
              <select 
                value={selectedLang} 
                onChange={e => setSelectedLang(e.target.value)}
                style={{ background: 'transparent', color: mode === 'game' ? '#22c55e' : 'white', border: `1px solid ${mode === 'game' ? '#166534' : '#334155'}`, borderRadius: '6px', padding: '4px 8px', outline: 'none', fontFamily: 'inherit' }}
              >
                <option value="javascript">JavaScript (Node)</option>
                <option value="python">Python 3</option>
                <option value="java">Java 15</option>
                <option value="cpp">C++</option>
                <option value="c">C</option>
                <option value="go">Go</option>
                <option value="rust">Rust</option>
                <option value="ruby">Ruby</option>
              </select>
            </div>
            <div style={{ fontSize: '11px', color: mode === 'game' ? '#22c55e' : '#48bb78', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              <Zap size={12} /> {mode === 'game' ? 'SYSTEM ONLINE' : 'Cloud Execution'}
            </div>
            <button onClick={runCode} disabled={isRunningCode} style={{ background: mode === 'game' ? '#22c55e' : '#219EBC', color: mode === 'game' ? '#000' : 'white', border: 'none', padding: '6px 16px', borderRadius: mode === 'visual' ? '0' : '8px', fontSize: '13px', fontWeight: 800, fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit', cursor: isRunningCode ? 'default' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px', opacity: isRunningCode ? 0.7 : 1 }}>
              {isRunningCode ? <RefreshCw size={14} className="spin-anim" /> : <Play size={14} fill={mode === 'game' ? '#000' : 'white'} />}
              {isRunningCode ? 'EXECUTING...' : mode === 'game' ? 'RUN_PROTOCOL()' : 'Run'}
            </button>
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            style={{ width: '100%', height: '180px', padding: '20px', background: mode === 'game' ? '#000' : '#0f172a', color: mode === 'game' ? '#22c55e' : '#e2e8f0', border: 'none', outline: 'none', fontFamily: '"Fira Code", monospace', fontSize: '14px', resize: 'none' }}
          />
          {codeOutput.length > 0 && (
            <div style={{ background: '#020617', padding: '16px 20px', borderTop: mode === 'game' ? '1px dashed #22c55e' : '1px solid #1e293b', maxHeight: '150px', overflowY: 'auto' }}>
              {codeOutput.map((line, i) => (
                <div key={i} style={{ color: line.startsWith('Error') ? '#ef4444' : mode === 'game' ? '#22c55e' : '#10b981', fontSize: '13px', fontFamily: '"Fira Code", monospace', marginBottom: '4px' }}>
                  {mode === 'game' ? `> ${line}` : line}
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.section>
    )
  }

  const renderQuiz = () => {
    return (
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} style={{ background: theme.cardBg, borderRadius: mode === 'visual' ? '0' : '32px', padding: '40px', border: `1px solid ${theme.border}`, boxShadow: mode === 'visual' ? '4px 4px 0 #000' : '0 4px 12px rgba(0,0,0,0.02)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
          <div style={{ background: mode === 'game' ? 'transparent' : '#fb850015', border: mode === 'game' ? '1px solid #ef4444' : 'none', color: mode === 'game' ? '#ef4444' : '#fb8500', padding: '10px', borderRadius: mode === 'visual' ? '0' : '12px' }}><Target size={24} /></div>
          <h3 style={{ fontSize: '24px', fontWeight: 800, color: theme.heading, fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit', textTransform: mode === 'game' ? 'uppercase' : 'none' }}>
            {mode === 'game' ? 'Boss Battle' : mode === 'story' ? 'The Crossroads' : mode === 'puzzle' ? 'The Missing Pieces' : 'Quick Quiz'}
          </h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {mcqs.length > 0 ? mcqs.map((mcq: any, idx: number) => (
            <div key={idx} style={{ padding: '24px', borderRadius: mode === 'visual' ? '0' : '24px', background: theme.bg, border: mode === 'game' ? '1px solid #ef4444' : mode === 'visual' ? '1px solid #e5e5e5' : `1px solid ${theme.border}`, position: 'relative', overflow: 'hidden' }}>
              {mode === 'game' && <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: '#ef4444' }} />}
              <p style={{ fontSize: '17px', fontWeight: 700, color: theme.heading, marginBottom: '20px', fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit' }}>
                {mode === 'game' ? `ENEMY ENCOUNTER [${idx+1}]: ` : `${idx+1}. `}{mcq.question}
              </p>
              <div style={{ display: 'grid', gap: '12px' }}>
                {mcq.options.map((opt: string, oIdx: number) => {
                  const isSelected = selectedAnswers[idx] === oIdx
                  const isCorrect = oIdx === mcq.answer
                  const hasAnswered = selectedAnswers[idx] !== undefined
                  return (
                    <button
                      key={oIdx}
                      onClick={() => {
                        setSelectedAnswers({ ...selectedAnswers, [idx]: oIdx })
                        setHasAttemptedQuiz(true)
                      }}
                      disabled={hasAnswered}
                      style={{
                        padding: '16px 20px', borderRadius: mode === 'visual' ? '0' : '16px', border: mode === 'game' ? '1px solid' : '2px solid', textAlign: 'left', fontWeight: mode === 'game' ? 800 : 600, cursor: hasAnswered ? 'default' : 'pointer', fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit',
                        borderColor: hasAnswered ? (isCorrect ? '#10b981' : (isSelected ? '#ef4444' : theme.border)) : (isSelected ? theme.accent : mode === 'game' ? '#334155' : theme.border),
                        background: hasAnswered ? (isCorrect ? (mode === 'game' ? 'rgba(16, 185, 129, 0.1)' : `${theme.success}15`) : (isSelected ? 'rgba(239, 68, 68, 0.1)' : 'transparent')) : (isSelected ? 'transparent' : 'transparent'),
                        color: theme.text,
                        transform: mode === 'puzzle' && isSelected && !hasAnswered ? 'rotate(-2deg) scale(1.02)' : 'none',
                        transition: 'all 0.2s'
                      }}
                    >
                      {mode === 'game' ? `[ ${String.fromCharCode(65+oIdx)} ] ` : ''} {opt}
                      {hasAnswered && isCorrect && <span style={{ float: 'right', color: '#10b981' }}>{mode === 'game' ? 'CRITICAL HIT!' : '✓'}</span>}
                      {hasAnswered && isSelected && !isCorrect && <span style={{ float: 'right', color: '#ef4444' }}>{mode === 'game' ? 'MISS!' : '✕'}</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          )) : (
            <div style={{ textAlign: 'center', padding: '40px', color: theme.text, opacity: 0.6 }}>Quiz will appear here once content is ready.</div>
          )}
        </div>
      </motion.section>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: theme.bg, paddingBottom: '100px', fontFamily: theme.font, color: theme.text, display: 'flex', flexDirection: 'column' }}>
      {/* Top Nav */}
      <div style={{ position: 'sticky', top: 0, zIndex: 100, background: theme.navBg, backdropFilter: 'blur(12px)', borderBottom: `1px solid ${theme.border}`, padding: '16px 24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: theme.text, display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 600 }}>
            <ChevronLeft size={20} /> Back
          </button>
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: theme.heading }}>Day {dayNumber}: {content.title}</h2>
            <div style={{ fontSize: '12px', color: theme.text, opacity: 0.8, display: 'flex', alignItems: 'center', gap: '16px', justifyContent: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={14} /> {formatTime(timeSpent)}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: isMastered ? '#10b981' : theme.text }}><CheckCircle2 size={14} /> {isMastered ? 'Mastered' : 'In Progress'}</span>
              <span style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '4px', 
                background: `${theme.accent}15`, 
                color: theme.accent, 
                padding: '2px 10px', 
                borderRadius: '8px', 
                fontWeight: 800, 
                fontSize: '10px', 
                textTransform: 'uppercase' 
              }}>
                <Zap size={12} /> {mode} Mode
              </span>
            </div>
          </div>
          <button 
            onClick={onNext} 
            disabled={!isMastered}
            style={{ 
              background: isMastered ? theme.accent : '#e2e8f0', 
              color: isMastered ? 'white' : '#94a3b8', 
              border: 'none', 
              padding: '8px 24px', 
              borderRadius: '12px', 
              fontWeight: 700, 
              cursor: isMastered ? 'pointer' : 'default',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            Next Day <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '40px auto', padding: '0 20px', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 350px', gap: '40px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
          {/* Theory Section Dynamic Renderer */}
          {mode === 'game' ? renderGameTheory() :
           mode === 'story' ? renderStoryTheory() :
           mode === 'visual' ? renderVisualTheory() :
           mode === 'podcast' ? renderPodcastTheory() :
           renderStandardTheory()}

          {/* Practice Lab Shared Layout with Mode Overrides */}
          {renderPracticeLab()}

          {/* External Links - Kept mostly standard but themed */}
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={{ background: theme.cardBg, borderRadius: mode === 'visual' ? '0' : '32px', padding: '40px', border: `1px solid ${theme.border}`, boxShadow: mode === 'visual' ? '4px 4px 0 #000' : '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
              <div style={{ background: `${theme.accent}15`, color: theme.accent, padding: '10px', borderRadius: mode === 'visual' ? '0' : '12px' }}><ExternalLink size={24} /></div>
              <h3 style={{ fontSize: '24px', fontWeight: 800, color: theme.heading, fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit' }}>{mode === 'podcast' ? 'Show Notes' : 'Resources & Links'}</h3>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' }}>
              {links.length > 0 ? links.map((link: any, idx: number) => (
                <a key={idx} href={link.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', padding: '20px', borderRadius: mode === 'visual' ? '0' : '20px', background: theme.bg, border: `1px solid ${theme.border}`, display: 'flex', flexDirection: 'column', gap: '12px', transition: 'all 0.2s', boxShadow: mode === 'visual' ? '2px 2px 0 #000' : 'none' }}>
                  <div style={{ color: theme.accent }}><ExternalLink size={18} /></div>
                  <span style={{ fontSize: '15px', fontWeight: 600, color: theme.heading }}>{link.label}</span>
                  <span style={{ fontSize: '12px', color: theme.text, opacity: 0.7, wordBreak: 'break-all' }}>{link.url}</span>
                </a>
              )) : <div style={{ textAlign: 'center', gridColumn: '1/-1', color: theme.text, opacity: 0.5 }}>No extra resources for today.</div>}
            </div>
          </motion.section>

          {/* Recommended Videos */}
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} style={{ background: theme.cardBg, borderRadius: mode === 'visual' ? '0' : '32px', padding: '40px', border: `1px solid ${theme.border}`, boxShadow: mode === 'visual' ? '4px 4px 0 #000' : '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
              <div style={{ background: '#ef444415', color: '#ef4444', padding: '10px', borderRadius: mode === 'visual' ? '0' : '12px' }}><Video size={24} /></div>
              <h3 style={{ fontSize: '24px', fontWeight: 800, color: theme.heading, fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit' }}>Recommended Videos</h3>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
              {videoLinks.length > 0 ? videoLinks.map((vid: any, idx: number) => {
                const thumb = getYouTubeThumbnail(vid.url);
                return (
                  <a key={idx} href={vid.url} target="_blank" rel="noopener noreferrer" 
                    style={{ 
                      textDecoration: 'none', 
                      borderRadius: mode === 'visual' ? '0' : '24px', 
                      background: theme.cardBg, 
                      color: theme.text, 
                      border: `1px solid ${theme.border}`, 
                      overflow: 'hidden', 
                      display: 'flex', 
                      flexDirection: 'column', 
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', 
                      boxShadow: mode === 'visual' ? '4px 4px 0 #000' : '0 10px 30px -10px rgba(0,0,0,0.1)',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => { 
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)'; 
                      e.currentTarget.style.borderColor = theme.accent;
                      e.currentTarget.style.boxShadow = '0 20px 40px -15px rgba(0,0,0,0.2)';
                    }}
                    onMouseLeave={(e) => { 
                      e.currentTarget.style.transform = 'translateY(0) scale(1)'; 
                      e.currentTarget.style.borderColor = theme.border;
                      e.currentTarget.style.boxShadow = mode === 'visual' ? '4px 4px 0 #000' : '0 10px 30px -10px rgba(0,0,0,0.1)';
                    }} 
                  >
                    <div style={{ position: 'relative', width: '100%', paddingTop: '56.25%', background: '#000', overflow: 'hidden' }}>
                      {thumb ? (
                        <img src={thumb} alt={vid.title} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }} />
                      ) : (
                        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(45deg, #023047, #219EBC)', opacity: 0.5 }} />
                      )}
                      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.3)' }}>
                          <Play size={24} color="white" fill="white" />
                        </div>
                      </div>
                      <div style={{ position: 'absolute', bottom: '12px', right: '12px', background: 'rgba(0,0,0,0.7)', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 800 }}>
                        VIDEO
                      </div>
                    </div>
                    <div style={{ padding: '24px' }}>
                      <div style={{ fontSize: '16px', fontWeight: 800, lineHeight: 1.4, color: theme.heading, marginBottom: '10px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{vid.title}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: theme.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', color: 'white', fontWeight: 800 }}>
                          {vid.channelTitle?.charAt(0) || 'Y'}
                        </div>
                        <div style={{ fontSize: '13px', color: theme.text, opacity: 0.8, fontWeight: 600 }}>{vid.channelTitle || 'YouTube Resource'}</div>
                      </div>
                    </div>
                  </a>
                )
              }) : <div style={{ textAlign: 'center', gridColumn: '1/-1', color: theme.text, opacity: 0.5, padding: '40px' }}>No video recommendations available for this topic.</div>}
            </div>
          </motion.section>

          {/* Quiz Section Dynamic Renderer */}
          {mode !== 'game' && renderQuiz()}

          {/* Mastered It Button (Explicit Confirmation) */}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
             <button
                disabled={!isDayReadyForCompletion || isMastered}
                onClick={() => handleFeedback(false)}
                style={{
                  background: isMastered ? '#10b981' : (isDayReadyForCompletion ? theme.accent : '#e2e8f0'),
                  color: (isMastered || isDayReadyForCompletion) ? 'white' : '#94a3b8',
                  padding: '20px 60px',
                  borderRadius: '20px',
                  fontSize: '20px',
                  fontWeight: 900,
                  border: 'none',
                  cursor: (isDayReadyForCompletion && !isMastered) ? 'pointer' : 'default',
                  boxShadow: (isDayReadyForCompletion && !isMastered) ? `0 10px 20px ${theme.accent}33` : 'none',
                  transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                  transform: (isDayReadyForCompletion && !isMastered) ? 'scale(1)' : 'scale(0.95)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}
             >
                {isMastered ? <><Check size={24} strokeWidth={3} /> Topic Mastered!</> : <><Trophy size={24} /> I Mastered This!</>}
             </button>
          </div>
          {!isDayReadyForCompletion && !isMastered && (
             <p style={{ textAlign: 'center', fontSize: '14px', color: theme.text, opacity: 0.6, marginTop: '16px' }}>
                * Finish all {sections.length} sections and attempt the quiz to unlock mastery.
             </p>
          )}
        </div>

        {/* Sidebar */}
        <div style={{ position: 'sticky', top: '100px', height: 'fit-content', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ background: theme.cardBg, borderRadius: mode === 'visual' ? '0' : '32px', padding: '24px', border: `1px solid ${theme.border}`, boxShadow: mode === 'visual' ? '4px 4px 0 #000' : '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <StickyNote size={20} color={theme.accent} />
              <h4 style={{ fontSize: '16px', fontWeight: 800, color: theme.heading, fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit' }}>{mode === 'podcast' ? 'Listener Notes' : mode === 'game' ? 'Player Memo' : 'Notes'}</h4>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Take notes..."
              style={{ width: '100%', height: '180px', padding: '16px', borderRadius: mode === 'visual' ? '0' : '16px', border: `1px solid ${theme.border}`, background: theme.bg, color: theme.text, fontSize: '14px', outline: 'none', resize: 'none', fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit' }}
            />
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <button onClick={saveNotes} style={{ flex: 1, padding: '12px', borderRadius: '12px', background: theme.accent, color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                {saveStatus === 'saving' ? <RefreshCw size={16} className="spin-anim" /> : <Save size={16} />}
                {saveStatus === 'saved' ? 'Saved!' : 'Save'}
              </button>
              <button onClick={downloadNotes} style={{ padding: '12px', borderRadius: mode === 'visual' ? '0' : '12px', background: theme.bg, color: theme.text, border: 'none', cursor: 'pointer' }}><Download size={18} /></button>
            </div>
          </div>

          <div style={{ background: mode === 'visual' ? '#000' : theme.accent, borderRadius: mode === 'visual' ? '0' : '32px', padding: '32px', color: 'white', textAlign: 'center', border: mode === 'game' ? '1px solid #3b82f6' : 'none' }}>
            <h4 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '16px', color: 'white', fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit' }}>{mode === 'game' ? 'LEVEL UP?' : 'Day Complete?'}</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }} onClick={() => handleFeedback(false)} style={{ padding: '14px', borderRadius: mode === 'visual' ? '0' : '16px', background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer', fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit' }}>{mode === 'game' ? 'YES (EASY)' : 'I mastered this!'}</motion.button>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }} onClick={() => handleFeedback(true)} style={{ padding: '14px', borderRadius: mode === 'visual' ? '0' : '16px', background: 'transparent', color: 'white', border: '1px solid rgba(255,255,255,0.3)', cursor: 'pointer', fontFamily: mode === 'game' ? '"Courier New", monospace' : 'inherit' }}>{mode === 'game' ? 'RETRY (STRUGGLED)' : 'Struggled a bit...'}</motion.button>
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
              <div style={{ background: theme.accent, padding: '14px 20px', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
              <div style={{ flex: 1, overflowY: 'auto', padding: '16px', background: theme.bg, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {tutorMessages.map((msg, i) => (
                  <div key={i} style={{
                    alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '85%',
                    padding: '10px 14px',
                    borderRadius: '16px',
                    fontSize: '13px',
                    background: msg.role === 'user' ? theme.accent : theme.cardBg,
                    color: msg.role === 'user' ? 'white' : theme.text,
                    border: `1px solid ${theme.border}`,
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
              <form onSubmit={handleTutorSubmit} style={{ padding: '12px', background: theme.cardBg, borderTop: `1px solid ${theme.border}`, display: 'flex', gap: '8px' }}>
                <input value={tutorInput} onChange={e => setTutorInput(e.target.value)} placeholder="Ask a question..." style={{ flex: 1, border: `1px solid ${theme.border}`, background: theme.bg, color: theme.text, borderRadius: '10px', padding: '8px 12px', fontSize: '13px', outline: 'none' }} />
                <button disabled={isTutorLoading} style={{ background: theme.accent, color: 'white', border: 'none', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer' }}><Send size={18} /></button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => setIsTutorMinimized(!isTutorMinimized)} style={{ width: '60px', height: '60px', borderRadius: '50%', background: theme.accent, color: 'white', border: 'none', boxShadow: '0 8px 20px rgba(0,0,0,0.2)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {isTutorMinimized ? <Bot size={28} /> : <X size={28} />}
        </motion.button>
      </div>
    </div>
  )
}
