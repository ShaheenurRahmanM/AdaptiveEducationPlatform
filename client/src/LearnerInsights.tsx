import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
    TrendingUp,
    Target,
    AlertCircle,
    Lightbulb,
    FastForward,
    ShieldCheck,
    Search,
    CheckCircle,
    BrainCircuit
} from 'lucide-react'
import { getLearnerModel } from './api'

interface LearnerInsightsProps {
    token: string
}

export default function LearnerInsights({ token }: LearnerInsightsProps) {
    const [model, setModel] = useState<any>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetch = async () => {
            try {
                const data = await getLearnerModel(token)
                setModel(data)
            } catch (e) {
                console.error(e)
            } finally {
                setLoading(false)
            }
        }
        fetch()
    }, [token])

    if (loading) return <div className="skeleton" style={{ height: '300px', borderRadius: '24px' }}></div>

    let strengths = [];
    let weaknesses = [];
    try {
        strengths = model?.strengths ? (typeof model.strengths === 'string' ? JSON.parse(model.strengths) : model.strengths) : [];
    } catch (e) { console.error('Error parsing strengths', e); }
    try {
        weaknesses = model?.weaknesses ? (typeof model.weaknesses === 'string' ? JSON.parse(model.weaknesses) : model.weaknesses) : [];
    } catch (e) { console.error('Error parsing weaknesses', e); }

    return (
        <div style={{ display: 'grid', gap: '24px' }}>
            {/* Header Info */}
            <div style={{ background: 'white', padding: '32px', borderRadius: '32px', border: '1px solid #edf2f7', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
                    <div style={{ background: '#219EBC15', color: '#219EBC', padding: '12px', borderRadius: '16px' }}>
                        <BrainCircuit size={32} />
                    </div>
                    <div>
                        <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#023047' }}>AI Learner Insights</h2>
                        <p style={{ color: '#64748b' }}>Real-time analysis of your cognitive gaps and strengths</p>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
                    <div style={{ background: '#f8fafc', padding: '24px', borderRadius: '24px', border: '1px solid #edf2f7', textAlign: 'center' }}>
                        <div style={{ color: '#fb8500', marginBottom: '8px', display: 'flex', justifyContent: 'center' }}><TrendingUp size={24} /></div>
                        <div style={{ fontSize: '32px', fontWeight: 800, color: '#023047' }}>{model?.streak || 0}</div>
                        <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Day Streak</div>
                    </div>
                    <div style={{ background: '#f8fafc', padding: '24px', borderRadius: '24px', border: '1px solid #edf2f7', textAlign: 'center' }}>
                        <div style={{ color: '#219EBC', marginBottom: '8px', display: 'flex', justifyContent: 'center' }}><ShieldCheck size={24} /></div>
                        <div style={{ fontSize: '18px', fontWeight: 800, color: '#023047' }}>Objectivity</div>
                        <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Equity Audit</div>
                    </div>
                    <div style={{ background: '#f8fafc', padding: '24px', borderRadius: '24px', border: '1px solid #edf2f7', textAlign: 'center' }}>
                        <div style={{ color: '#48bb78', marginBottom: '8px', display: 'flex', justifyContent: 'center' }}><Target size={24} /></div>
                        <div style={{ fontSize: '32px', fontWeight: 800, color: '#023047' }}>
                            {(() => {
                                try {
                                    const achs = typeof model?.achievements === 'string' ? JSON.parse(model.achievements) : (model?.achievements || []);
                                    return Array.isArray(achs) ? achs.length : 0;
                                } catch (e) { return 0; }
                            })()}
                        </div>
                        <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Badges</div>
                    </div>
                </div>
            </div>

            {model?.motivation && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'linear-gradient(135deg, #023047 0%, #219EBC 100%)', padding: '24px', borderRadius: '24px', color: 'white' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <Target color="#ffb703" size={24} />
                        <h3 style={{ fontSize: '18px', fontWeight: 700 }}>AI Motivation Nudge</h3>
                    </div>
                    <p style={{ fontSize: '16px', lineHeight: 1.5, opacity: 0.9 }}>
                        "{model.motivation.message}"
                    </p>
                </motion.div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} style={{ background: 'white', padding: '24px', borderRadius: '24px', border: '1px solid #edf2f7' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', color: '#023047' }}>
                        <CheckCircle color="#48bb78" size={20} /> Proven Strengths
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {strengths.length > 0 ? strengths.map((s: string, i: number) => (
                            <span key={i} style={{ padding: '6px 14px', borderRadius: '100px', background: '#ecfdf5', color: '#047857', fontSize: '13px', fontWeight: 600 }}>{s}</span>
                        )) : <p style={{ fontSize: '14px', color: '#94a3b8' }}>Complete lessons to unlock insights.</p>}
                    </div>
                </motion.div>

                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} style={{ background: 'white', padding: '24px', borderRadius: '24px', border: '1px solid #edf2f7' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', color: '#023047' }}>
                        <AlertCircle color="#ef4444" size={20} /> Focus Areas
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {weaknesses.length > 0 ? weaknesses.map((w: string, i: number) => (
                            <span key={i} style={{ padding: '6px 14px', borderRadius: '100px', background: '#fef2f2', color: '#dc2626', fontSize: '13px', fontWeight: 600 }}>{w}</span>
                        )) : <p style={{ fontSize: '14px', color: '#94a3b8' }}>Keep practicing to identify gaps.</p>}
                    </div>
                </motion.div>
            </div>

            {(() => {
                try {
                    const achs = typeof model?.achievements === 'string' ? JSON.parse(model.achievements) : (model?.achievements || []);
                    if (!Array.isArray(achs) || achs.length === 0) return null;
                    return (
                        <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', padding: '4px' }}>
                            {achs.map((ach: string, i: number) => (
                                <div key={i} style={{ flexShrink: 0, padding: '12px 20px', borderRadius: '16px', background: 'linear-gradient(135deg, #ffb703 0%, #fb8500 100%)', color: 'white', fontWeight: 700, fontSize: '14px', boxShadow: '0 4px 12px rgba(251, 133, 0, 0.2)' }}>
                                    🏆 {ach}
                                </div>
                            ))}
                        </div>
                    );
                } catch (e) { return null; }
            })()}

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'linear-gradient(135deg, #023047 0%, #0d47a1 100%)', padding: '32px', borderRadius: '32px', color: 'white' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <Lightbulb color="#ffb703" size={24} />
                    <h3 style={{ fontSize: '20px', fontWeight: 700 }}>AI Logic & Transparency</h3>
                </div>
                <p style={{ fontSize: '16px', lineHeight: 1.6, color: 'rgba(255,255,255,0.8)', marginBottom: '24px' }}>
                    <strong>Current Adaptation:</strong> {model?.conceptualGaps || "Analyzing your learning baseline..."}
                </p>
                <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.6)', marginBottom: '24px' }}>
                    Our AI identifies that your learning pace is <strong>{model?.learningPace?.toFixed(1) || '1.0'}x</strong>.
                    It is currently prioritizing <strong>{strengths.slice(0, 2).join(', ') || 'foundational'}</strong> concepts while
                    reinforcing <strong>{weaknesses.slice(0, 2).join(', ') || 'upcoming'}</strong> focus areas for optimal retention.
                </p>
                <div style={{ padding: '16px', borderRadius: '16px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', fontSize: '13px' }}>
                    <div style={{ fontWeight: 700, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Fairness Audit</div>
                    Pathway generation is regional-neutral and gender-blind. No demographic data influences your learning trajectory.
                </div>
            </motion.div>
        </div>
    )
}
