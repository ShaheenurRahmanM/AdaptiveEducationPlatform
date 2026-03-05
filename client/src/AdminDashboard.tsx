import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    Users, BookOpen, CheckCircle, TrendingUp, Shield,
    Calendar, ArrowLeft, Trash2, Edit, Save, X, UserPlus, Plus, Activity, Server, LayoutDashboard, Cpu, Search, LogOut
} from 'lucide-react'
import {
    getAdminDashboard, getAdminUsers, deleteAdminUser, updateAdminUser,
    getAdminPlans, deleteAdminPlan, createAdminUser, createAdminPlan
} from './api'

interface AdminDashboardProps {
    token: string;
    onLogout: () => void;
}

export default function AdminDashboard({ token, onLogout }: AdminDashboardProps) {
    const [data, setData] = useState<any>(null)
    const [users, setUsers] = useState<any[]>([])
    const [plans, setPlans] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'plans' | 'system'>('overview')

    const [editingUserId, setEditingUserId] = useState<number | null>(null)
    const [editIsAdmin, setEditIsAdmin] = useState<boolean>(false)

    // Modals
    const [showUserModal, setShowUserModal] = useState(false)
    const [newUserEmail, setNewUserEmail] = useState('')
    const [newUserPassword, setNewUserPassword] = useState('')
    const [newUserName, setNewUserName] = useState('')
    const [newUserIsAdmin, setNewUserIsAdmin] = useState(false)
    const [creatingUser, setCreatingUser] = useState(false)

    const [showPlanModal, setShowPlanModal] = useState(false)
    const [newPlanUserId, setNewPlanUserId] = useState<number | null>(null)
    const [newPlanTopic, setNewPlanTopic] = useState('')
    const [newPlanDays, setNewPlanDays] = useState(5)
    const [newPlanLevel, setNewPlanLevel] = useState('Beginner')
    const [creatingPlan, setCreatingPlan] = useState(false)

    const fetchAllData = async () => {
        setLoading(true)
        try {
            const [dash, u, p] = await Promise.all([
                getAdminDashboard(token),
                getAdminUsers(token),
                getAdminPlans(token)
            ])
            setData(dash)
            setUsers(u)
            setPlans(p)
        } catch (e: any) {
            setError(e.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAllData()
    }, [token])

    const handleDeleteUser = async (id: number) => {
        if (!window.confirm("Are you sure? This will delete all user's plans and data.")) return;
        try {
            await deleteAdminUser(token, id);
            await fetchAllData();
        } catch (e: any) { alert(e.message) }
    }

    const handleDeletePlan = async (id: number) => {
        if (!window.confirm("Delete this plan?")) return;
        try {
            await deleteAdminPlan(token, id);
            await fetchAllData();
        } catch (e: any) { alert(e.message) }
    }

    const handleUpdateUser = async (id: number) => {
        try {
            await updateAdminUser(token, id, editIsAdmin);
            setUsers(users.map(u => u.id === id ? { ...u, isAdmin: editIsAdmin } : u))
            setEditingUserId(null)
        } catch (e: any) { alert(e.message) }
    }

    const handleCreateUser = async (e: React.FormEvent) => {
        e.preventDefault()
        setCreatingUser(true)
        try {
            await createAdminUser(token, { email: newUserEmail, password: newUserPassword, name: newUserName, isAdmin: newUserIsAdmin })
            setShowUserModal(false)
            setNewUserEmail('')
            setNewUserName('')
            setNewUserPassword('')
            setNewUserIsAdmin(false)
            await fetchAllData()
        } catch (e: any) { alert(e.message) } finally { setCreatingUser(false) }
    }

    const handleCreatePlan = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newPlanUserId) return alert("Select a user!")
        setCreatingPlan(true)
        try {
            await createAdminPlan(token, { targetUserId: newPlanUserId, topic: newPlanTopic, days: newPlanDays, skillLevel: newPlanLevel })
            setShowPlanModal(false)
            setNewPlanTopic('')
            setNewPlanDays(5)
            await fetchAllData()
        } catch (e: any) { alert(e.message) } finally { setCreatingPlan(false) }
    }

    if (loading) return (
        <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, ease: 'linear', duration: 1 }} style={{ width: 48, height: 48, border: '4px solid #1e293b', borderTop: '4px solid #38bdf8', borderRadius: '50%' }} />
        </div>
    )

    if (error) return (
        <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#ef4444' }}>
            Failed to load admin dashboard: {error}
        </div>
    )

    const stats = [
        { label: 'Total Users', value: data.metrics.totalUsers, icon: <Users size={24} />, color: '#fb8500', bg: 'linear-gradient(135deg, #FF9A9E 0%, #FECFEF 99%, #FECFEF 100%)' },
        { label: 'Total Curricula', value: data.metrics.totalPlans, icon: <BookOpen size={24} />, color: '#219EBC', bg: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)' },
        { label: 'Assessments Taken', value: data.metrics.totalAssessments, icon: <CheckCircle size={24} />, color: '#10b981', bg: 'linear-gradient(120deg, #d4fc79 0%, #96e6a1 100%)' },
        { label: 'Avg AI Score', value: `${data.metrics.avgScore}%`, icon: <TrendingUp size={24} />, color: '#8b5cf6', bg: 'linear-gradient(120deg, #e0c3fc 0%, #8ec5fc 100%)' },
        { label: 'API Chunks Used', value: data.metrics.totalAPIUsage || 0, icon: <Cpu size={24} />, color: '#f43f5e', bg: 'linear-gradient(120deg, #fccb90 0%, #d57eeb 100%)' }
    ]

    return (
        <div style={{ display: 'flex', height: '100vh', background: '#f8fafc', fontFamily: "'Inter', sans-serif", overflow: 'hidden' }}>

            {/* Sidebar */}
            <div style={{ width: '280px', background: '#023047', color: 'white', display: 'flex', flexDirection: 'column', padding: '24px', boxShadow: '4px 0 24px rgba(0,0,0,0.1)', zIndex: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '40px' }}>
                    <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px', borderRadius: '12px' }}>
                        <Shield size={24} color="#38bdf8" />
                    </div>
                    <div>
                        <div style={{ fontWeight: 900, fontSize: '20px', letterSpacing: '0.5px' }}>Admin Center</div>
                        <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}>System Control</div>
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', marginBottom: '8px', marginTop: '12px', paddingLeft: '12px' }}>MENU</div>

                    {[
                        { id: 'overview', icon: <LayoutDashboard size={18} />, label: 'Overview' },
                        { id: 'users', icon: <Users size={18} />, label: 'User Provisioning' },
                        { id: 'plans', icon: <BookOpen size={18} />, label: 'Curricula Config' },
                        { id: 'system', icon: <Activity size={18} />, label: 'System Health' }
                    ].map(item => (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id as any)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', borderRadius: '12px',
                                background: activeTab === item.id ? 'rgba(56, 189, 248, 0.1)' : 'transparent',
                                color: activeTab === item.id ? '#38bdf8' : '#94a3b8',
                                border: 'none', fontWeight: 600, fontSize: '15px', cursor: 'pointer',
                                transition: 'all 0.2s ease', textAlign: 'left',
                                borderLeft: activeTab === item.id ? '4px solid #38bdf8' : '4px solid transparent'
                            }}
                        >
                            {item.icon} {item.label}
                        </button>
                    ))}
                </div>

                <button
                    onClick={onLogout}
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '14px', borderRadius: '12px', cursor: 'pointer', fontWeight: 600, fontSize: '14px', transition: 'all 0.2s' }}
                    onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                    onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                >
                    <LogOut size={16} /> Sign Out
                </button>
            </div>

            {/* Main Content Area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '40px', position: 'relative' }}>
                <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

                    {/* Header Strip */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
                        <div>
                            <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.5px' }}>
                                {activeTab === 'overview' && 'System Overview'}
                                {activeTab === 'users' && 'User Fleet Management'}
                                {activeTab === 'plans' && 'Curricula Control'}
                                {activeTab === 'system' && 'Infrastructure Health'}
                            </h1>
                            <p style={{ color: '#64748b', marginTop: '4px', fontSize: '15px' }}>Welcome back, administrator. All systems operating normally.</p>
                        </div>
                        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                            <div style={{ background: 'white', padding: '10px 16px', borderRadius: '100px', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 10px rgba(0,0,0,0.02)', border: '1px solid #e2e8f0' }}>
                                <Search size={16} color="#94a3b8" />
                                <input type="text" placeholder="Search..." style={{ border: 'none', outline: 'none', width: '150px', fontSize: '14px' }} />
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'white', padding: '6px 16px 6px 6px', borderRadius: '100px', boxShadow: '0 2px 10px rgba(0,0,0,0.02)', border: '1px solid #e2e8f0' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#023047', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>A</div>
                                <span style={{ fontWeight: 600, fontSize: '14px', color: '#0f172a' }}>Admin</span>
                            </div>
                        </div>
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                        >

                            {/* OVERVIEW TAB */}
                            {activeTab === 'overview' && (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px' }}>
                                    {stats.map((s, i) => (
                                        <motion.div
                                            key={i}
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: i * 0.05 }}
                                            style={{ background: 'white', padding: '24px', borderRadius: '24px', border: '1px solid #edf2f7', display: 'flex', flexDirection: 'column', gap: '20px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', position: 'relative', overflow: 'hidden' }}
                                        >
                                            <div style={{ position: 'absolute', top: 0, right: 0, width: '100px', height: '100px', background: s.bg, opacity: 0.1, borderRadius: '50%', transform: 'translate(30%, -30%)', filter: 'blur(10px)' }}></div>
                                            <div style={{ background: `${s.color}15`, color: s.color, width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '14px' }}>{s.icon}</div>
                                            <div>
                                                <div style={{ fontSize: '13px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>{s.label}</div>
                                                <div style={{ fontSize: '32px', fontWeight: 900, color: '#0f172a', letterSpacing: '-1px' }}>{s.value}</div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            )}

                            {/* USERS TAB */}
                            {activeTab === 'users' && (
                                <div style={{ background: 'white', borderRadius: '24px', padding: '32px', border: '1px solid #edf2f7', boxShadow: '0 10px 30px rgba(0,0,0,0.02)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                                        <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', margin: 0 }}>Registered Fleet</h3>
                                        <button onClick={() => setShowUserModal(true)} style={{ background: '#0f172a', color: 'white', padding: '12px 20px', borderRadius: '12px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)' }}>
                                            <UserPlus size={18} /> Provision New User
                                        </button>
                                    </div>
                                    <div style={{ overflowX: 'auto' }}>
                                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                            <thead>
                                                <tr style={{ borderBottom: '2px solid #edf2f7', color: '#64748b', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                                                    <th style={{ padding: '0 16px 16px 16px', fontWeight: 700 }}>User Config</th>
                                                    <th style={{ padding: '0 16px 16px 16px', fontWeight: 700 }}>Security Level</th>
                                                    <th style={{ padding: '0 16px 16px 16px', fontWeight: 700 }}>Joined Timeline</th>
                                                    <th style={{ padding: '0 16px 16px 16px', fontWeight: 700, textAlign: 'right' }}>Controls</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {users.map(u => (
                                                    <tr key={u.id} style={{ borderBottom: '1px solid #f8fafc', transition: 'background 0.2s' }} onMouseOver={e => e.currentTarget.style.background = '#f8fafc'} onMouseOut={e => e.currentTarget.style.background = 'transparent'}>
                                                        <td style={{ padding: '20px 16px' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                                                <div style={{ width: '40px', height: '40px', background: 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#0f172a' }}>
                                                                    {u.name?.charAt(0) || 'U'}
                                                                </div>
                                                                <div>
                                                                    <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '15px' }}>{u.name || 'Anonymous Learner'}</div>
                                                                    <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>{u.email}</div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '20px 16px' }}>
                                                            {editingUserId === u.id ? (
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f1f5f9', padding: '8px 12px', borderRadius: '8px', width: 'fit-content' }}>
                                                                    <input type="checkbox" checked={editIsAdmin} onChange={e => setEditIsAdmin(e.target.checked)} id={`admin-${u.id}`} />
                                                                    <label htmlFor={`admin-${u.id}`} style={{ fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>Admin Override</label>
                                                                </div>
                                                            ) : (
                                                                <span style={{ padding: '6px 12px', borderRadius: '8px', background: u.isAdmin ? '#38bdf820' : '#f1f5f9', color: u.isAdmin ? '#0284c7' : '#64748b', fontSize: '12px', fontWeight: 800, letterSpacing: '0.5px' }}>
                                                                    {u.isAdmin ? 'ADMINISTRATOR' : 'STANDARD TIER'}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td style={{ padding: '20px 16px', color: '#64748b', fontSize: '14px', fontWeight: 500 }}>
                                                            {new Date(u.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                                                        </td>
                                                        <td style={{ padding: '20px 16px', textAlign: 'right' }}>
                                                            {editingUserId === u.id ? (
                                                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                                    <button onClick={() => handleUpdateUser(u.id)} style={{ background: '#10b981', color: 'white', padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}><Save size={16} /> Save</button>
                                                                    <button onClick={() => setEditingUserId(null)} style={{ background: '#f1f5f9', color: '#64748b', padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}><X size={16} /> Cancel</button>
                                                                </div>
                                                            ) : (
                                                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                                    <button onClick={() => { setEditingUserId(u.id); setEditIsAdmin(u.isAdmin); }} style={{ background: '#f8fafc', color: '#0284c7', padding: '10px', borderRadius: '10px', border: '1px solid #e0f2fe', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={e => e.currentTarget.style.background = '#e0f2fe'} onMouseOut={e => e.currentTarget.style.background = '#f8fafc'}><Edit size={16} /></button>
                                                                    <button onClick={() => handleDeleteUser(u.id)} style={{ background: '#fef2f2', color: '#ef4444', padding: '10px', borderRadius: '10px', border: '1px solid #fee2e2', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={e => e.currentTarget.style.background = '#fee2e2'} onMouseOut={e => e.currentTarget.style.background = '#fef2f2'}><Trash2 size={16} /></button>
                                                                </div>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* PLANS TAB */}
                            {activeTab === 'plans' && (
                                <div style={{ background: 'white', borderRadius: '24px', padding: '32px', border: '1px solid #edf2f7', boxShadow: '0 10px 30px rgba(0,0,0,0.02)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                                        <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', margin: 0 }}>Active Curricula Dispatch</h3>
                                        <button onClick={() => setShowPlanModal(true)} style={{ background: 'linear-gradient(135deg, #fb8500 0%, #ffb703 100%)', color: 'white', padding: '12px 20px', borderRadius: '12px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(251, 133, 0, 0.3)' }}>
                                            <Plus size={18} /> Dispatch AI Payload
                                        </button>
                                    </div>
                                    <div style={{ overflowX: 'auto' }}>
                                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                            <thead>
                                                <tr style={{ borderBottom: '2px solid #edf2f7', color: '#64748b', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                                                    <th style={{ padding: '0 16px 16px 16px', fontWeight: 700 }}>Curriculum Subject</th>
                                                    <th style={{ padding: '0 16px 16px 16px', fontWeight: 700 }}>Target Beneficiary</th>
                                                    <th style={{ padding: '0 16px 16px 16px', fontWeight: 700 }}>Timeline & State</th>
                                                    <th style={{ padding: '0 16px 16px 16px', fontWeight: 700, textAlign: 'right' }}>Terminate</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {plans.map(p => (
                                                    <tr key={p.id} style={{ borderBottom: '1px solid #f8fafc' }}>
                                                        <td style={{ padding: '20px 16px', fontWeight: 800, color: '#0f172a', fontSize: '15px' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                                <div style={{ width: '36px', height: '36px', background: '#f1f5f9', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                                                                    <BookOpen size={16} />
                                                                </div>
                                                                {p.topic}
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '20px 16px', color: '#475569', fontWeight: 500 }}>
                                                            {p.user?.name || 'Unknown Learner'}
                                                            <div style={{ fontSize: '12px', color: '#94a3b8' }}>{p.user?.email}</div>
                                                        </td>
                                                        <td style={{ padding: '20px 16px' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                                <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={14} /> {p.days} Days</span>
                                                                <span style={{ padding: '4px 10px', borderRadius: '6px', background: p.completed ? '#10b98120' : '#f59e0b20', color: p.completed ? '#10b981' : '#f59e0b', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase' }}>
                                                                    {p.completed ? 'Mastered' : 'Computing'}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '20px 16px', textAlign: 'right' }}>
                                                            <button onClick={() => handleDeletePlan(p.id)} style={{ background: 'white', color: '#ef4444', padding: '10px', borderRadius: '10px', border: '1px solid #fee2e2', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={e => e.currentTarget.style.background = '#fef2f2'} onMouseOut={e => e.currentTarget.style.background = 'white'}><Trash2 size={16} /></button>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {plans.length === 0 && (
                                                    <tr>
                                                        <td colSpan={4} style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>No active curricula right now.</td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* SYSTEM HEALTH TAB */}
                            {activeTab === 'system' && (
                                <div style={{ background: 'white', borderRadius: '24px', padding: '32px', border: '1px solid #edf2f7', boxShadow: '0 10px 30px rgba(0,0,0,0.02)' }}>
                                    <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', margin: '0 0 24px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <Server size={24} color="#38bdf8" /> API Infrastructure Link
                                    </h3>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                                        <div style={{ padding: '24px', background: '#f8fafc', borderRadius: '16px', border: '1px solid #edf2f7' }}>
                                            <div style={{ fontSize: '12px', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '8px' }}>Generative Inference Count</div>
                                            <div style={{ fontSize: '36px', fontWeight: 900, color: '#0f172a', marginBottom: '8px' }}>{data.metrics.totalAPIUsage || 0}</div>
                                            <p style={{ color: '#64748b', fontSize: '14px', margin: 0 }}>Total content nodes structurally assembled by the AI engine across all registered curricula.</p>
                                        </div>
                                        <div style={{ padding: '24px', background: '#f8fafc', borderRadius: '16px', border: '1px solid #edf2f7' }}>
                                            <div style={{ fontSize: '12px', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '8px' }}>Security Status</div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                                                <div style={{ width: '12px', height: '12px', background: '#10b981', borderRadius: '50%', boxShadow: '0 0 10px #10b981' }}></div>
                                                <div style={{ fontSize: '24px', fontWeight: 900, color: '#0f172a' }}>Optimal</div>
                                            </div>
                                            <p style={{ color: '#64748b', fontSize: '14px', margin: 0 }}>All admin routing interfaces, JWT pipelines, and Prisma constraints are actively protected.</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>

            {/* Modals with Glassmorphism */}
            <AnimatePresence>
                {showUserModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <motion.div initial={{ y: 50, scale: 0.95 }} animate={{ y: 0, scale: 1 }} style={{ background: 'white', padding: '40px', borderRadius: '24px', width: '440px', maxWidth: '90%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                                <h2 style={{ margin: 0, color: '#0f172a', fontWeight: 800, fontSize: '24px' }}>Provision User</h2>
                                <button onClick={() => setShowUserModal(false)} style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b' }}><X size={16} /></button>
                            </div>
                            <form onSubmit={handleCreateUser}>
                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '8px' }}>Full Name</label>
                                    <input required type="text" placeholder="e.g. Jane Doe" value={newUserName} onChange={e => setNewUserName(e.target.value)} style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '2px solid #e2e8f0', fontSize: '15px', color: '#0f172a', outline: 'none' }} />
                                </div>
                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '8px' }}>Email Address</label>
                                    <input required type="email" placeholder="jane@company.com" value={newUserEmail} onChange={e => setNewUserEmail(e.target.value)} style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '2px solid #e2e8f0', fontSize: '15px', color: '#0f172a', outline: 'none' }} />
                                </div>
                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '8px' }}>Initial Password</label>
                                    <input required type="text" placeholder="Minimum 6 characters" value={newUserPassword} onChange={e => setNewUserPassword(e.target.value)} style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '2px solid #e2e8f0', fontSize: '15px', color: '#0f172a', outline: 'none' }} />
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px', background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                    <input type="checkbox" id="su-admin" checked={newUserIsAdmin} onChange={e => setNewUserIsAdmin(e.target.checked)} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                                    <div>
                                        <label htmlFor="su-admin" style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', cursor: 'pointer', display: 'block', marginBottom: '2px' }}>Superuser Privileges</label>
                                        <div style={{ fontSize: '12px', color: '#64748b' }}>Grant this account access to the Admin Center.</div>
                                    </div>
                                </div>
                                <button type="submit" disabled={creatingUser} style={{ width: '100%', padding: '16px', background: '#0f172a', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 800, fontSize: '16px', cursor: creatingUser ? 'wait' : 'pointer', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)' }}>
                                    {creatingUser ? 'Provisioning...' : 'Provision User Account'}
                                </button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showPlanModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <motion.div initial={{ y: 50, scale: 0.95 }} animate={{ y: 0, scale: 1 }} style={{ background: 'white', padding: '40px', borderRadius: '24px', width: '440px', maxWidth: '90%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                                <h2 style={{ margin: 0, color: '#0f172a', fontWeight: 800, fontSize: '24px' }}>Dispatch Payload</h2>
                                <button onClick={() => setShowPlanModal(false)} style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b' }}><X size={16} /></button>
                            </div>
                            <form onSubmit={handleCreatePlan}>
                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '8px' }}>Target Beneficiary</label>
                                    <select required value={newPlanUserId || ''} onChange={e => setNewPlanUserId(Number(e.target.value))} style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '2px solid #e2e8f0', fontSize: '15px', color: '#0f172a', outline: 'none', background: 'white', appearance: 'none' }}>
                                        <option value="" disabled>Select a User in the fleet...</option>
                                        {users.map(u => <option key={u.id} value={u.id}>{u.name || u.email}</option>)}
                                    </select>
                                </div>
                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '8px' }}>Subject Topic</label>
                                    <input required type="text" placeholder="e.g. Advanced Rust Concepts" value={newPlanTopic} onChange={e => setNewPlanTopic(e.target.value)} style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '2px solid #e2e8f0', fontSize: '15px', color: '#0f172a', outline: 'none' }} />
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '32px' }}>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '8px' }}>Duration</label>
                                        <div style={{ position: 'relative' }}>
                                            <input required type="number" min="1" max="30" value={newPlanDays} onChange={e => setNewPlanDays(Number(e.target.value))} style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '2px solid #e2e8f0', fontSize: '15px', color: '#0f172a', outline: 'none' }} />
                                            <div style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: '14px', fontWeight: 600, pointerEvents: 'none' }}>Days</div>
                                        </div>
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '8px' }}>Skill Anchor</label>
                                        <select value={newPlanLevel} onChange={e => setNewPlanLevel(e.target.value)} style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '2px solid #e2e8f0', fontSize: '15px', color: '#0f172a', outline: 'none', background: 'white', appearance: 'none' }}>
                                            <option value="Beginner">Beginner</option>
                                            <option value="Intermediate">Intermediate</option>
                                            <option value="Advanced">Advanced</option>
                                        </select>
                                    </div>
                                </div>
                                <button type="submit" disabled={creatingPlan || !newPlanUserId} style={{ width: '100%', padding: '16px', background: 'linear-gradient(135deg, #fb8500 0%, #ffb703 100%)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 800, fontSize: '16px', cursor: creatingPlan ? 'wait' : 'pointer', boxShadow: '0 4px 12px rgba(251, 133, 0, 0.3)' }}>
                                    {creatingPlan ? 'Computing Target AI Payload...' : 'Dispatch Learning Schema'}
                                </button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
