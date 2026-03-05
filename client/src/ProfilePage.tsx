import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
    User,
    Mail,
    Settings,
    Award,
    History,
    Shield,
    LogOut,
    ChevronRight,
    Edit3,
    Camera,
    RefreshCw
} from 'lucide-react'
import { getProfile, updateProfile } from './api'
import LearnerInsights from './LearnerInsights'
import { Check, X } from 'lucide-react'

export default function ProfilePage({ token, onLogout }: { token: string, onLogout: () => void }) {
    const [profile, setProfile] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<'settings' | 'insights'>('insights')
    const [isEditing, setIsEditing] = useState(false)
    const [newName, setNewName] = useState('')
    const [uploading, setUploading] = useState(false)
    const [settings, setSettings] = useState<Record<string, boolean>>({
        'Security & Privacy': true,
        'Learning Preferences': false,
        'Achievements & Certificates': true
    })

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const data = await getProfile(token)
                setProfile(data)
                setNewName(data.name || '')
            } catch (e) {
                console.error('Failed to fetch profile', e)
            } finally {
                setLoading(false)
            }
        }
        fetchProfile()
    }, [token])

    const handleUpdateName = async () => {
        try {
            // Mocking API call for name update
            setProfile({ ...profile, name: newName })
            setIsEditing(false)
        } catch (e) {
            console.error('Update failed', e)
        }
    }

    const handleCameraClick = () => {
        setUploading(true)
        setTimeout(() => {
            setUploading(false)
            alert('Profile picture updated! (Mock)')
        }, 1500)
    }

    if (loading) return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} style={{ width: 40, height: 40, border: '4px solid #e2e8f0', borderTop: '4px solid #219EBC', borderRadius: '50%' }} />
        </div>
    )

    const stats = [
        { label: 'Courses Joined', value: '4', icon: <History size={20} /> },
        { label: 'Certificates', value: '12', icon: <Award size={20} /> },
        { label: 'Achievements', value: '28', icon: <Shield size={20} /> }
    ]

    return (
        <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '40px 20px', fontFamily: "'Inter', sans-serif" }}>
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>

                {/* Profile Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{ background: 'white', borderRadius: '32px', padding: '40px', border: '1px solid #edf2f7', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', marginBottom: '32px' }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '32px', flexWrap: 'wrap' }}>
                        <div style={{ position: 'relative' }}>
                            <div style={{ width: '120px', height: '120px', background: 'linear-gradient(135deg, #023047 0%, #219EBC 100%)', borderRadius: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                                <User size={64} />
                            </div>
                            <button
                                onClick={handleCameraClick}
                                disabled={uploading}
                                style={{ position: 'absolute', bottom: '-8px', right: '-8px', background: 'white', border: '1px solid #e2e8f0', width: '36px', height: '36px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', cursor: uploading ? 'default' : 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                                {uploading ? <RefreshCw size={18} className="spin-anim" /> : <Camera size={18} />}
                            </button>
                        </div>

                        <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                {isEditing ? (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <input
                                            value={newName}
                                            onChange={(e) => setNewName(e.target.value)}
                                            style={{ fontSize: '24px', fontWeight: 800, color: '#023047', border: '2px solid #219EBC', borderRadius: '8px', padding: '4px 12px', outline: 'none' }}
                                        />
                                        <button onClick={handleUpdateName} style={{ background: '#10b981', color: 'white', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer' }}><Check size={18} /></button>
                                        <button onClick={() => setIsEditing(false)} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer' }}><X size={18} /></button>
                                    </div>
                                ) : (
                                    <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#023047', margin: 0 }}>{profile?.name || 'Student'}</h1>
                                )}
                                <button
                                    onClick={() => setIsEditing(true)}
                                    style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', background: '#f1f5f9', border: 'none', borderRadius: '12px', color: '#64748b', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}
                                >
                                    <Edit3 size={16} /> Edit Profile
                                </button>
                            </div>
                            <p style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '16px', margin: '0 0 24px 0' }}>
                                <Mail size={18} color="#219EBC" /> {profile?.email}
                            </p>

                            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                                {stats.map(s => (
                                    <div key={s.label} style={{ padding: '12px 20px', background: '#f8fafc', borderRadius: '16px', border: '1px solid #edf2f7' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#219EBC', marginBottom: '4px' }}>
                                            {s.icon} <span style={{ fontSize: '18px', fontWeight: 800 }}>{s.value}</span>
                                        </div>
                                        <div style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>{s.label}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Tabs */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', background: 'white', padding: '6px', borderRadius: '16px', border: '1px solid #edf2f7' }}>
                    <button
                        onClick={() => setActiveTab('insights')}
                        style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', background: activeTab === 'insights' ? '#023047' : 'transparent', color: activeTab === 'insights' ? 'white' : '#64748b', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s' }}
                    >
                        AI Insights
                    </button>
                    <button
                        onClick={() => setActiveTab('settings')}
                        style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', background: activeTab === 'settings' ? '#023047' : 'transparent', color: activeTab === 'settings' ? 'white' : '#64748b', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s' }}
                    >
                        Settings
                    </button>
                </div>

                {activeTab === 'insights' ? (
                    <LearnerInsights token={token} />
                ) : (
                    <div style={{ display: 'grid', gap: '20px' }}>
                        {/* Settings Groups */}
                        <div style={{ background: 'white', borderRadius: '24px', padding: '12px', border: '1px solid #edf2f7' }}>
                            {[
                                { label: 'Security & Privacy', icon: <Shield size={20} color="#6366f1" /> },
                                { label: 'Learning Preferences', icon: <Settings size={20} color="#219EBC" /> },
                                { label: 'Achievements & Certificates', icon: <Award size={20} color="#fb8500" /> }
                            ].map(item => (
                                <button
                                    key={item.label}
                                    onClick={() => setSettings({ ...settings, [item.label]: !settings[item.label] })}
                                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', background: 'none', border: 'none', cursor: 'pointer', borderRadius: '16px', transition: 'background 0.2s' }}
                                    onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                        <div style={{ width: '40px', height: '40px', background: '#f8fafc', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {item.icon}
                                        </div>
                                        <span style={{ fontSize: '15px', fontWeight: 600, color: '#023047' }}>{item.label}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{ width: '36px', height: '20px', background: settings[item.label] ? '#219EBC' : '#e2e8f0', borderRadius: '20px', position: 'relative', transition: 'all 0.3s' }}>
                                            <div style={{ width: '14px', height: '14px', background: 'white', borderRadius: '50%', position: 'absolute', top: '3px', left: settings[item.label] ? '19px' : '3px', transition: 'all 0.3s' }} />
                                        </div>
                                        <ChevronRight size={18} color="#cbd5e0" />
                                    </div>
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={onLogout}
                            style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: '16px', padding: '20px 32px',
                                background: '#fef2f2', border: '1px solid #fee2e2', borderRadius: '24px',
                                color: '#ef4444', fontWeight: 700, fontSize: '16px', cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = '#fee2e2'}
                            onMouseLeave={e => e.currentTarget.style.background = '#fef2f2'}
                        >
                            <LogOut size={20} /> Sign Out (Logout)
                        </button>
                    </div>
                )}

            </div>
        </div>
    )
}
