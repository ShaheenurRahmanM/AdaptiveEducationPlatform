import React, { useEffect, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  Filter,
  Plus,
  Flame,
  BookOpen,
  CheckCircle2,
  Clock,
  MoreVertical,
  Trash2,
  ExternalLink,
  ChevronRight,
  LayoutGrid,
  List,
  Target,
  ArrowRight,
  Zap,
  Award
} from 'lucide-react'
import { getPlans, deletePlan } from './api'

interface DashboardProps {
  token: string
  userName: string
  onViewPlan: (id: number) => void
  onCreatePlan: () => void
}

// Simple Circular Progress Component
const ProgressRing = ({ percentage, size = 60, strokeWidth = 6 }: { percentage: number, size?: number, strokeWidth?: number }) => {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (percentage / 100) * circumference

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="#e2e8f0"
        strokeWidth={strokeWidth}
        fill="transparent"
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="#219EBC"
        strokeWidth={strokeWidth}
        fill="transparent"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1, ease: "easeOut" }}
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function Dashboard({ token, userName, onViewPlan, onCreatePlan }: DashboardProps) {
  const [plans, setPlans] = useState<any[]>([])
  const [model, setModel] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'completed'>('all')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const fetchData = async () => {
    setLoading(true)
    try {
      const plansData = await getPlans(token)
      setPlans(Array.isArray(plansData) ? plansData.reverse() : [])

      const { getLearnerModel } = await import('./api')
      const modelData = await getLearnerModel(token)
      setModel(modelData)
    } catch (e) {
      console.error('Failed to load dashboard data:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [token])

  const filteredPlans = useMemo(() => {
    return plans.filter(p => {
      const matchesSearch = p.topic.toLowerCase().includes(searchQuery.toLowerCase())
      if (filterStatus === 'all') return matchesSearch
      if (filterStatus === 'completed') return matchesSearch && p.completed
      return matchesSearch && !p.completed
    })
  }, [plans, searchQuery, filterStatus])

  const stats = useMemo(() => {
    const total = plans.length
    const completed = plans.filter(p => p.completed).length
    const streak = model?.streak || 0
    const level = model?.level || 1
    const xp = model?.xp || 0
    return { total, completed, active: total - completed, streak, level, xp }
  }, [plans, model])

  const continuePlan = useMemo(() => {
    return plans.find(p => !p.completed)
  }, [plans])

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation()
    if (!window.confirm('Are you sure you want to delete this plan?')) return
    try {
      await deletePlan(token, id)
      setPlans(plans.filter(p => p.id !== id))
    } catch (err: any) {
      alert('Delete failed: ' + err.message)
    }
  }

  return (
    <div style={{ minHeight: '100vh', padding: '40px 20px', background: '#f8fafc', fontFamily: "'Inter', sans-serif" }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

        {/* Header Section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px', gap: '20px', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: '36px', fontWeight: 800, color: '#023047', marginBottom: '8px', letterSpacing: '-0.02em' }}>
              Welcome back, {userName}! 👋
            </h1>
            <p style={{ color: '#64748b', fontSize: '18px' }}>Ready to conquer your learning goals today?</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onCreatePlan}
            className="btn-primary"
            style={{ padding: '16px 32px', borderRadius: '16px', fontSize: '16px', fontWeight: 700 }}
          >
            <Plus size={20} /> Create New Plan
          </motion.button>
        </div>

        {/* AI Motivation Nudge & Recommendations */}
        {model && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              background: 'linear-gradient(135deg, #023047 0%, #219EBC 100%)',
              padding: '32px',
              borderRadius: '32px',
              marginBottom: '40px',
              color: 'white',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(33, 158, 188, 0.2)'
            }}
          >
            <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '32px' }}>
              <div style={{ flex: 1, minWidth: '300px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.2)', padding: '10px', borderRadius: '12px' }}>
                    <Target size={24} />
                  </div>
                  <span style={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '13px', opacity: 0.9 }}>
                    AI Learning Coach
                  </span>
                </div>
                <h2 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '20px', maxWidth: '800px', lineHeight: 1.3 }}>
                  "{model.motivation || 'Keep up the momentum! You are doing great.'}"
                </h2>
                {model.recommendedNext && (
                  <div style={{ background: 'rgba(255,255,255,0.1)', padding: '16px 24px', borderRadius: '16px', marginBottom: '24px', border: '1px solid rgba(255,255,255,0.2)' }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', opacity: 0.8, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Zap size={16} /> Recommended Next Topic
                    </div>
                    <div style={{ fontSize: '18px', fontWeight: 800 }}>{model.recommendedNext}</div>
                  </div>
                )}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => continuePlan && onViewPlan(continuePlan.id)}
                  style={{
                    background: 'white',
                    color: '#023047',
                    padding: '14px 28px',
                    borderRadius: '16px',
                    border: 'none',
                    fontWeight: 800,
                    fontSize: '15px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer'
                  }}
                >
                  Continue Journey <ArrowRight size={18} />
                </motion.button>
              </div>

              {/* Gamification Stats */}
              <div style={{ background: 'rgba(0,0,0,0.25)', padding: '24px', borderRadius: '24px', width: '280px', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.15)', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <div style={{ fontSize: '12px', textTransform: 'uppercase', fontWeight: 900, color: '#ffb703', letterSpacing: '0.2em', marginBottom: '4px' }}>Rank Level</div>
                  <div style={{ fontSize: '56px', fontWeight: 900, lineHeight: 1, color: 'white', textShadow: '0 0 20px rgba(255,183,3,0.5)' }}>{stats.level}</div>
                </div>
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 800, marginBottom: '10px', color: 'rgba(255,255,255,0.9)' }}>
                    <span>XP PROGRESS</span>
                    <span>{stats.xp} / {stats.level * 1000}</span>
                  </div>
                  <div style={{ width: '100%', height: '12px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px', overflow: 'hidden', padding: '2px' }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (stats.xp / (stats.level * 1000)) * 100)}%` }}
                      style={{ 
                        height: '100%', 
                        background: 'linear-gradient(90deg, #ffb703 0%, #fb8500 100%)', 
                        borderRadius: '10px',
                        boxShadow: '0 0 10px rgba(255,183,3,0.8)'
                      }}
                    />
                  </div>
                </div>
                
                {/* Achievement Quick View */}
                {model.achievements && JSON.parse(model.achievements).length > 0 && (
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '16px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 800, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.1em' }}>Recent Achievements</div>
                    <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                      {JSON.parse(model.achievements).slice(-3).map((ach: string, i: number) => (
                        <div key={i} title={ach} style={{ background: 'rgba(255,255,255,0.1)', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Award size={18} color="#ffb703" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            {/* Abstract Background Shapes */}
            <div style={{ position: 'absolute', right: '-40px', bottom: '-40px', width: '240px', height: '240px', background: 'rgba(255,255,255,0.05)', borderRadius: '50%' }}></div>
            <div style={{ position: 'absolute', left: '20%', top: '-20px', width: '120px', height: '120px', background: 'rgba(255,255,255,0.03)', borderRadius: '50%' }}></div>
          </motion.div>
        )}

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '40px' }}>
          {[
            { label: 'Learning Streak', value: `${stats.streak} Days`, icon: <Flame />, color: '#fb8500' },
            { label: 'Total Curriculums', value: stats.total, icon: <BookOpen />, color: '#219EBC' },
            { label: 'Completed Courses', value: stats.completed, icon: <CheckCircle2 />, color: '#10b981' }
          ].map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              style={{ background: 'white', padding: '24px', borderRadius: '24px', border: '1px solid #edf2f7', display: 'flex', alignItems: 'center', gap: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}
            >
              <div style={{ background: `${s.color}15`, color: s.color, padding: '14px', borderRadius: '16px' }}>{s.icon}</div>
              <div>
                <div style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>{s.label}</div>
                <div style={{ fontSize: '26px', fontWeight: 800, color: '#023047' }}>{s.value}</div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Main List Section */}
        <div style={{ background: 'white', borderRadius: '32px', padding: '32px', border: '1px solid #edf2f7', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>

          {/* Filters Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, maxWidth: '600px' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                  type="text"
                  placeholder="Search your learning plans..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '14px 16px 14px 48px',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    background: '#f8fafc',
                    outline: 'none',
                    fontSize: '15px',
                    transition: 'all 0.2s'
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = '#219EBC'}
                  onBlur={(e) => e.currentTarget.style.borderColor = '#e2e8f0'}
                />
              </div>
              <div style={{ display: 'flex', background: '#f1f5f9', padding: '4px', borderRadius: '12px' }}>
                <button
                  onClick={() => setViewMode('grid')}
                  style={{ padding: '10px', borderRadius: '10px', background: viewMode === 'grid' ? 'white' : 'transparent', border: 'none', cursor: 'pointer', boxShadow: viewMode === 'grid' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none' }}
                >
                  <LayoutGrid size={18} color={viewMode === 'grid' ? '#023047' : '#94a3b8'} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  style={{ padding: '10px', borderRadius: '10px', background: viewMode === 'list' ? 'white' : 'transparent', border: 'none', cursor: 'pointer', boxShadow: viewMode === 'list' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none' }}
                >
                  <List size={18} color={viewMode === 'list' ? '#023047' : '#94a3b8'} />
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              {['all', 'active', 'completed'].map((s) => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s as any)}
                  style={{
                    padding: '10px 20px', borderRadius: '12px', border: '1px solid #e2e8f0',
                    background: filterStatus === s ? '#023047' : 'white',
                    color: filterStatus === s ? 'white' : '#64748b',
                    fontSize: '14px', fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize',
                    transition: 'all 0.2s'
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Loaders & Empty States */}
          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
              {[...Array(3)].map((_, i) => (
                <div key={i} className="skeleton" style={{ height: '240px', borderRadius: '24px' }}></div>
              ))}
            </div>
          ) : filteredPlans.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 20px', borderRadius: '32px', background: '#f8fafc', border: '2px dashed #e2e8f0' }}>
              <div style={{ width: '100px', height: '100px', background: '#e2e8f0', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: '#94a3b8' }}>
                <BookOpen size={48} />
              </div>
              <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#023047', marginBottom: '8px' }}>No curricula found</h3>
              <p style={{ color: '#64748b', maxWidth: '400px', margin: '0 auto 32px' }}>
                {searchQuery ? "We couldn't find any plans matching your search." : "Start your learning journey by creating your first personalized plan!"}
              </p>
              {!searchQuery && (
                <button onClick={onCreatePlan} className="btn-primary" style={{ margin: '0 auto' }}>
                  <Plus size={20} /> Create New Plan
                </button>
              )}
            </div>
          ) : (
            <div style={{
              display: viewMode === 'grid' ? 'grid' : 'flex',
              gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
              flexDirection: 'column',
              gap: '24px'
            }}>
              <AnimatePresence>
                {filteredPlans.map((p) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    key={p.id}
                    onClick={() => onViewPlan(p.id)}
                    style={{
                      background: 'white',
                      borderRadius: '24px',
                      padding: '28px',
                      border: '1px solid #edf2f7',
                      cursor: 'pointer',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = 'translateY(-6px)'
                      e.currentTarget.style.borderColor = '#219EBC'
                      e.currentTarget.style.boxShadow = '0 20px 40px rgba(33, 158, 188, 0.1)'
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.borderColor = '#edf2f7'
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.02)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
                      <div style={{
                        background: p.completed ? '#10b98115' : '#219EBC15',
                        color: p.completed ? '#10b981' : '#219EBC',
                        padding: '6px 14px',
                        borderRadius: '100px',
                        fontSize: '11px',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}>
                        {p.completed ? 'Mastered' : 'In Progress'}
                      </div>
                      <div style={{
                        background: '#f1f5f9',
                        color: '#64748b',
                        padding: '6px 14px',
                        borderRadius: '100px',
                        fontSize: '11px',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <Zap size={12} /> {p.learningStyle || 'standard'}
                      </div>
                      <button
                        onClick={(e) => handleDelete(e, p.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#cbd5e0', padding: '8px', borderRadius: '10px', transition: 'all 0.2s' }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2'; e.currentTarget.style.color = '#ef4444' }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#cbd5e0' }}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#023047', marginBottom: '16px', lineHeight: 1.3 }}>{p.topic}</h3>

                    <div style={{ display: 'flex', gap: '24px', marginBottom: '32px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '14px' }}>
                        <Clock size={16} /> {p.days} Days
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '14px' }}>
                        <Target size={16} /> {p.skillLevel || 'Beginner'}
                      </div>
                    </div>

                    {(() => {
                      const dayContents = p.dayContents || [];
                      const completedCount = dayContents.filter((d: any) => d.completed).length;
                      const totalDays = dayContents.length || p.days || 1;
                      const progress = p.completed ? 100 : (totalDays > 0 ? Math.round((completedCount / totalDays) * 100) : 0);

                      return (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', paddingTop: '24px', borderTop: '1px solid #f1f5f9', width: '100%' }}>
                          <div style={{ flex: 1, height: '8px', background: '#f1f5f9', borderRadius: '10px', overflow: 'hidden' }}>
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${progress}%` }}
                              style={{ height: '100%', background: 'linear-gradient(90deg, #023047 0%, #219EBC 100%)', borderRadius: '10px' }}
                            />
                          </div>
                          <span style={{ fontSize: '14px', fontWeight: 800, color: '#023047' }}>{progress}%</span>
                        </div>
                      );
                    })()}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
