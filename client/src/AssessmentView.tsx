import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    ClipboardCheck,
    HelpCircle,
    CheckCircle2,
    XCircle,
    ArrowRight,
    Trophy,
    Info,
    ShieldCheck
} from 'lucide-react'
import { generatePlanAssessment, submitAssessment } from './api'

interface AssessmentViewProps {
    token: string
    planId: number
    onComplete: () => void
    onClose: () => void
}

export default function AssessmentView({ token, planId, onComplete, onClose }: AssessmentViewProps) {
    const [assessment, setAssessment] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [currentQuestion, setCurrentQuestion] = useState(0)
    const [answers, setAnswers] = useState<Record<number, string>>({})
    const [result, setResult] = useState<any>(null)
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        const fetch = async () => {
            try {
                setError(null)
                const data = await generatePlanAssessment(token, planId)
                setAssessment(data)
            } catch (e: any) {
                console.error('[Assessment] Load failed:', e)
                setError(e?.message || 'Failed to load assessment')
            } finally {
                setLoading(false)
            }
        }
        fetch()
    }, [token, planId])

    const handleSubmit = async () => {
        setSubmitting(true)
        try {
            const formattedAnswers = Object.entries(answers).map(([idx, ans]) => ({
                questionIndex: parseInt(idx),
                answer: ans
            }))
            const data = await submitAssessment(token, assessment.id, formattedAnswers)
            setResult(data)
        } catch (e: any) {
            console.error('[Assessment] Submit failed:', e)
            setError(e?.message || 'Failed to submit assessment')
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) return (
        <div style={{ padding: '60px', textAlign: 'center' }}>
            <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity }} style={{ width: 80, height: 80, background: '#f1f5f9', borderRadius: '50%', margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ClipboardCheck size={40} color="var(--primary)" />
            </motion.div>
            <h3>AI is preparing your unique assessment...</h3>
            <p style={{ color: 'var(--text-muted)' }}>Generating unbiased, fair questions based on your history.</p>
        </div>
    )

    if (error || !assessment) return (
        <div style={{ padding: '60px', textAlign: 'center' }}>
            <XCircle size={48} color="#ef4444" style={{ marginBottom: '16px' }} />
            <h3 style={{ color: '#023047', marginBottom: '12px' }}>Assessment Unavailable</h3>
            <p style={{ color: '#64748b', marginBottom: '24px' }}>{error || 'Could not load assessment. Please try again.'}</p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button
                    onClick={() => { setLoading(true); setError(null); setAssessment(null); generatePlanAssessment(token, planId).then(d => setAssessment(d)).catch(e => setError(e?.message)).finally(() => setLoading(false)) }}
                    style={{ padding: '12px 24px', borderRadius: '12px', background: 'var(--primary)', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer' }}
                >
                    🔄 Try Again
                </button>
                <button onClick={onClose} style={{ padding: '12px 24px', borderRadius: '12px', background: '#f1f5f9', color: '#64748b', border: 'none', fontWeight: 700, cursor: 'pointer' }}>
                    ← Back
                </button>
            </div>
        </div>
    )

    let questions: any[] = []
    try {
        const raw = assessment.questions
        questions = typeof raw === 'string' ? JSON.parse(raw) : (Array.isArray(raw) ? raw : [])
    } catch (e) {
        console.error('[Assessment] Failed to parse questions JSON:', e)
        return (
            <div style={{ padding: '60px', textAlign: 'center' }}>
                <XCircle size={48} color="#ef4444" style={{ marginBottom: '16px' }} />
                <h3 style={{ color: '#023047', marginBottom: '12px' }}>Questions Could Not Load</h3>
                <p style={{ color: '#64748b', marginBottom: '24px' }}>The assessment data is malformed. Please generate a new one.</p>
                <button
                    onClick={() => { setLoading(true); setError(null); setAssessment(null); generatePlanAssessment(token, planId).then(d => setAssessment(d)).catch(e => setError(e?.message)).finally(() => setLoading(false)) }}
                    style={{ padding: '12px 24px', borderRadius: '12px', background: 'var(--primary)', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer' }}
                >
                    🔄 Generate New Assessment
                </button>
            </div>
        )
    }

    if (questions.length === 0) return (
        <div style={{ padding: '60px', textAlign: 'center' }}>
            <HelpCircle size={48} color="#219EBC" style={{ marginBottom: '16px' }} />
            <h3 style={{ color: '#023047', marginBottom: '12px' }}>No Questions Available</h3>
            <p style={{ color: '#64748b', marginBottom: '24px' }}>The assessment has no questions. Please generate a new one.</p>
            <button
                onClick={() => { setLoading(true); setAssessment(null); generatePlanAssessment(token, planId).then(d => setAssessment(d)).catch(e => setError(e?.message)).finally(() => setLoading(false)) }}
                style={{ padding: '12px 24px', borderRadius: '12px', background: 'var(--primary)', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer' }}
            >
                🔄 Regenerate Assessment
            </button>
        </div>
    )

    const q = questions[currentQuestion]

    if (result) {
        const passed = result.passed !== undefined ? result.passed : result.score >= 60

        if (!passed) {
            return (
                <div style={{ padding: '40px', maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
                    <div style={{ width: 80, height: 80, background: '#fef2f2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
                        <XCircle size={48} color="#ef4444" />
                    </div>
                    <h2 style={{ fontSize: '28px', fontWeight: 800, color: '#023047', marginBottom: '12px' }}>Assessment Not Passed</h2>
                    <div style={{ fontSize: '52px', fontWeight: 900, color: '#ef4444', marginBottom: '8px' }}>{result.score}%</div>
                    <p style={{ color: '#64748b', marginBottom: '8px' }}>{result.interpretableBasis}</p>

                    <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', padding: '16px 24px', borderRadius: '16px', marginBottom: '32px', textAlign: 'left' }}>
                        <p style={{ fontSize: '14px', color: '#92400e', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Info size={16} /> Minimum 60% required to complete this course.
                        </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <button
                            onClick={() => {
                                setResult(null)
                                setAnswers({})
                                setCurrentQuestion(0)
                                setAssessment(null)
                                setLoading(true)
                                generatePlanAssessment(token, planId).then(data => {
                                    setAssessment(data)
                                    setLoading(false)
                                }).catch(() => setLoading(false))
                            }}
                            style={{ width: '100%', padding: '16px', borderRadius: '16px', background: 'var(--primary)', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer', fontSize: '16px' }}
                        >
                            🔄 Retake Assessment
                        </button>
                        <button
                            onClick={onClose}
                            style={{ width: '100%', padding: '16px', borderRadius: '16px', background: '#f1f5f9', color: '#64748b', border: 'none', fontWeight: 700, cursor: 'pointer' }}
                        >
                            ← Back to Course
                        </button>
                    </div>
                </div>
            )
        }

        return (
            <div style={{ padding: '40px', maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
                <Trophy size={80} color="#ffb703" style={{ marginBottom: '24px' }} />
                <h2 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px' }}>Course Mastered! 🎉</h2>
                <div style={{ fontSize: '48px', fontWeight: 900, color: '#22c55e', marginBottom: '8px' }}>{result.score}%</div>
                <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>{result.interpretableBasis}</p>

                <div style={{ background: '#f8fafc', padding: '24px', borderRadius: '24px', textAlign: 'left', marginBottom: '32px' }}>
                    <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '14px', textTransform: 'uppercase', color: 'var(--primary)' }}>
                        <ShieldCheck size={18} /> Fair Assessment Guarantee
                    </h4>
                    <p style={{ fontSize: '14px', color: '#4a5568', lineHeight: 1.5 }}>
                        This assessment was generated and marked by our AI Agents ensuring cultural neutrality and focusing on conceptual understanding.
                        Insights have been added to your Learner Model.
                    </p>
                </div>

                <button
                    onClick={onComplete}
                    style={{ width: '100%', padding: '16px', borderRadius: '16px', background: 'var(--primary)', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer' }}
                >
                    Return to Dashboard
                </button>
            </div>
        )
    }

    return (
        <div style={{ padding: '40px', maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div>
                    <h2 style={{ fontSize: '24px', fontWeight: 800 }}>{assessment.title}</h2>
                    <p style={{ color: 'var(--text-muted)' }}>Question {currentQuestion + 1} of {questions.length}</p>
                </div>
                <div style={{ height: '8px', width: '200px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                    <motion.div animate={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }} style={{ height: '100%', background: 'var(--primary)' }} />
                </div>
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={currentQuestion}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    style={{ background: 'white', padding: '40px', borderRadius: '32px', border: '1px solid #edf2f7', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', marginBottom: '32px' }}
                >
                    <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '24px', lineHeight: 1.4 }}>{q.question}</h3>

                    <div style={{ display: 'grid', gap: '12px' }}>
                        {q.type === 'mcq' ? (
                            q.options.map((opt: string) => (
                                <button
                                    key={opt}
                                    onClick={() => setAnswers({ ...answers, [currentQuestion]: opt })}
                                    style={{
                                        padding: '20px', borderRadius: '16px', textAlign: 'left', border: '2px solid',
                                        borderColor: answers[currentQuestion] === opt ? 'var(--primary)' : '#edf2f7',
                                        background: answers[currentQuestion] === opt ? 'var(--primary-light)10' : 'white',
                                        fontWeight: 600, cursor: 'pointer'
                                    }}
                                >
                                    {opt}
                                </button>
                            ))
                        ) : (
                            <textarea
                                value={answers[currentQuestion] || ''}
                                onChange={(e) => setAnswers({ ...answers, [currentQuestion]: e.target.value })}
                                placeholder="Type your conceptual explanation here..."
                                style={{ width: '100%', height: '150px', padding: '20px', borderRadius: '16px', border: '2px solid #edf2f7', outline: 'none', fontFamily: 'inherit' }}
                            />
                        )}
                    </div>
                </motion.div>
            </AnimatePresence>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '16px' }}>
                {currentQuestion < questions.length - 1 ? (
                    <button
                        disabled={!answers[currentQuestion]}
                        onClick={() => setCurrentQuestion(currentQuestion + 1)}
                        style={{ padding: '16px 32px', borderRadius: '16px', background: 'var(--primary)', color: 'white', border: 'none', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', opacity: !answers[currentQuestion] ? 0.5 : 1, cursor: 'pointer' }}
                    >
                        Next Question <ArrowRight size={20} />
                    </button>
                ) : (
                    <button
                        disabled={!answers[currentQuestion] || submitting}
                        onClick={handleSubmit}
                        style={{ padding: '16px 32px', borderRadius: '16px', background: '#10b981', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer' }}
                    >
                        {submitting ? 'Submitting...' : 'Finish Assessment'}
                    </button>
                )}
            </div>
        </div>
    )
}
