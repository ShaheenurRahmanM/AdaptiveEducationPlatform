import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
    Users,
    BookOpen,
    CheckCircle,
    TrendingUp,
    Shield,
    Calendar,
    ArrowLeft
} from 'lucide-react'
import { getAdminDashboard } from './api'

interface AdminDashboardProps {
    token: string;
    onBack: () => void;
}

export default function AdminDashboard({ token, onBack }: AdminDashboardProps) {
    const [data, setData] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetch = async () => {
            try {
                const res = await getAdminDashboard(token)
                setData(res)
            } catch (e: any) {
                setError(e.message)
            } finally {
                setLoading(false)
            }
        }
        fetch()
    }, [token])

    if (loading) return (
        <div style={{ padding: '60px', textAlign: 'center' }}>
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, ease: 'linear', duration: 1 }} style={{ width: 40, height: 40, border: '4px solid #e2e8f0', borderTop: '4px solid #219EBC', borderRadius: '50%', margin: '0 auto' }} />
        </div>
    )

    if (error) return (
        <div style={{ padding: '40px', textAlign: 'center', color: '#ef4444' }}>
            Failed to load admin dashboard: {error}
        </div>
    )

    const stats = [
        { label: 'Total Users', value: data.metrics.totalUsers, icon: <Users size={24} />, color: '#fb8500' },
        { label: 'Total Curricula', value: data.metrics.totalPlans, icon: <BookOpen size={24} />, color: '#219EBC' },
        { label: 'Assessments Taken', value: data.metrics.totalAssessments, icon: <CheckCircle size={24} />, color: '#10b981' },
        { label: 'Avg AI Score', value: `${data.metrics.avgScore}%`, icon: <TrendingUp size={24} />, color: '#8b5cf6' }
    ]

    return (
        <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '40px 20px', fontFamily: "'Inter', sans-serif" }}>
            <div style={{ maxWidth: '1000px', margin: '0 auto' }}>

                <button
                    onClick={onBack}
                    style={{ background: 'none', border: 'none', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px', cursor: 'pointer', fontWeight: 600, fontSize: '14px' }}
                >
                    <ArrowLeft size={16} /> Back to Dashboard
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '40px' }}>
                    <div style={{ background: '#023047', color: 'white', padding: '16px', borderRadius: '20px' }}>
                        <Shield size={32} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#023047', margin: 0 }}>Admin Control Center</h1>
                        <p style={{ color: '#64748b', marginTop: '4px' }}>System overview and learner insights across the platform.</p>
                    </div>
                </div>

                {/* Metrics Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', marginBottom: '40px' }}>
                    {stats.map((s, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            style={{ background: 'white', padding: '24px', borderRadius: '24px', border: '1px solid #edf2f7', display: 'flex', flexDirection: 'column', gap: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}
                        >
                            <div style={{ background: `${s.color}15`, color: s.color, width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '16px' }}>{s.icon}</div>
                            <div>
                                <div style={{ fontSize: '12px', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>{s.label}</div>
                                <div style={{ fontSize: '28px', fontWeight: 900, color: '#023047' }}>{s.value}</div>
                            </div>
                        </motion.div>
                    ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                    {/* Recent Users */}
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} style={{ background: 'white', borderRadius: '24px', padding: '24px', border: '1px solid #edf2f7' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#023047', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Users size={20} color="#219EBC" /> Recent Signups
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {data.recentUsers.map((u: any, idx: number) => (
                                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '16px', borderBottom: idx < data.recentUsers.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{ width: '40px', height: '40px', background: '#f8fafc', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#219EBC', fontWeight: 800 }}>
                                            {u.name?.charAt(0) || 'U'}
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 700, color: '#023047', fontSize: '15px' }}>{u.name || 'Anonymous'}</div>
                                            <div style={{ color: '#94a3b8', fontSize: '13px' }}>{u.email}</div>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#64748b', fontWeight: 600 }}>
                                        <Calendar size={14} /> {new Date(u.createdAt).toLocaleDateString()}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    {/* Recent Plans */}
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} style={{ background: 'white', borderRadius: '24px', padding: '24px', border: '1px solid #edf2f7' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#023047', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <BookOpen size={20} color="#fb8500" /> Active Curricula
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {data.recentPlans.map((p: any, idx: number) => (
                                <div key={idx} style={{ padding: '16px', borderRadius: '16px', background: p.completed ? '#10b98110' : '#f8fafc', border: '1px solid', borderColor: p.completed ? '#10b98120' : '#f1f5f9' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                        <div style={{ fontWeight: 700, color: '#023047', fontSize: '15px' }}>{p.topic}</div>
                                        {p.completed ? (
                                            <span style={{ fontSize: '10px', padding: '4px 8px', borderRadius: '6px', background: '#10b981', color: 'white', fontWeight: 800 }}>Mastered</span>
                                        ) : (
                                            <span style={{ fontSize: '10px', padding: '4px 8px', borderRadius: '6px', background: '#219EBC', color: 'white', fontWeight: 800 }}>{p.days} Days</span>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#64748b', fontWeight: 600 }}>
                                        <Users size={12} /> {p.user?.name || 'Unknown Learner'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </div>

            </div>
        </div>
    )
}
