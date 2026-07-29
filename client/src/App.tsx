import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, User, Layout, BookOpen, MessageCircle, LogOut, ChevronRight, X, Shield } from 'lucide-react'
import LandingPage from './LandingPage'
import AuthPage from './AuthPage'
import Dashboard from './Dashboard'
import CreatePlanPage from './CreatePlanPage'
import PlanViewPage from './PlanViewPage'
import DayContentPage from './DayContentPage'
import AITutorPage from './AITutorPage'
import ProfilePage from './ProfilePage'
import AssessmentView from './AssessmentView'

import AdminDashboard from './AdminDashboard'
import ErrorBoundary from './components/ErrorBoundary'

type Page = 'landing' | 'auth' | 'dashboard' | 'create' | 'view' | 'day' | 'ai-tutor' | 'profile' | 'assessment' | 'admin'

interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}

export default function App() {
  const [page, setPage] = useState<Page>('landing')
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))
  const [userEmail, setUserEmail] = useState<string | null>(localStorage.getItem('email'))
  const [userName, setUserName] = useState<string | null>(localStorage.getItem('name'))
  const [isAdmin, setIsAdmin] = useState<boolean>(localStorage.getItem('isAdmin') === 'true')
  const [currentPlanId, setCurrentPlanId] = useState<number | null>(null)
  const [currentDayNumber, setCurrentDayNumber] = useState(1)
  const [totalDays, setTotalDays] = useState(7)
  const [toasts, setToasts] = useState<Toast[]>([])

  // Toast System
  const addToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now().toString()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 4000)
  }

  useEffect(() => {
    // Remove the initial HTML loader once React mounts
    const loader = document.getElementById('initial-loader');
    if (loader) {
      setTimeout(() => loader.remove(), 500); // small delay for smooth transition
    }
  }, []);

  useEffect(() => {
    const storedPage = localStorage.getItem('lastPage') as Page
    if (token) {
      if (isAdmin) {
        setPage('admin')
      } else if (storedPage && storedPage !== 'auth' && storedPage !== 'landing' && storedPage !== 'admin') {
        setPage(storedPage)
      } else {
        setPage('dashboard')
      }
    } else {
      setPage('landing')
    }
  }, [token, isAdmin])

  useEffect(() => {
    localStorage.setItem('lastPage', page)
  }, [page])

  const handleLogin = (t: string, email: string, name?: string, isAdminValue?: boolean) => {
    setToken(t);
    setUserEmail(email);
    setUserName(name || '');
    setIsAdmin(isAdminValue || false);
    localStorage.setItem('token', t);
    localStorage.setItem('email', email);
    if (name) localStorage.setItem('name', name);
    localStorage.setItem('isAdmin', String(isAdminValue || false));
    // Redirect based on role
    if (isAdminValue) {
      setPage('admin');
    } else {
      setPage('dashboard');
    }
    addToast(`Welcome back, ${name || 'Explorer'}!`);
  };

  const handleLogout = () => {
    setToken(null)
    setUserEmail(null)
    setIsAdmin(false)
    localStorage.clear()
    setPage('landing')
    addToast("Signed out successfully", "info")
  }

  const navigateToDay = (dayNum: number, total: number) => {
    setCurrentDayNumber(dayNum)
    setTotalDays(total)
    setPage('day')
  }

  // Sidebar / Nav items
  const navItems = isAdmin
    ? [{ id: 'admin', label: 'Admin', icon: <Shield size={20} />, page: 'admin' as Page }]
    : [
      { id: 'dashboard', label: 'Dashboard', icon: <Layout size={20} />, page: 'dashboard' as Page },
      { id: 'tutor', label: 'AI Tutor', icon: <MessageCircle size={20} />, page: 'ai-tutor' as Page },
      { id: 'profile', label: 'Profile', icon: <User size={20} />, page: 'profile' as Page },
    ];

  return (
    <ErrorBoundary>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

        {/* Toast Overlay */}
        <div style={{ position: 'fixed', top: '24px', right: '24px', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <AnimatePresence>
            {toasts.map(toast => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 50, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 20, scale: 0.9 }}
                style={{
                  background: toast.type === 'error' ? '#ef4444' : '#023047',
                  color: 'white',
                  padding: '16px 24px',
                  borderRadius: '16px',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  minWidth: '280px'
                }}
              >
                <div style={{ flex: 1, fontWeight: 600, fontSize: '14px' }}>{toast.message}</div>
                <button
                  onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                  style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer' }}
                >
                  <X size={16} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {page !== 'landing' && page !== 'auth' && page !== 'admin' && (
          <nav style={{ background: 'white', borderBottom: '1px solid #edf2f7', padding: '0 40px', height: '72px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 1000 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '40px' }}>
              <div
                style={{ fontSize: '22px', fontWeight: 900, color: '#023047', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}
                onClick={() => setPage('dashboard')}
              >
                <img src="/logo.png" alt="Elevare Logo" style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'cover' }} />
                Elevare
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {navItems.map(item => (
                  <button
                    key={item.id}
                    onClick={() => setPage(item.page)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 16px', borderRadius: '12px',
                      background: page === item.page ? '#f1f5f9' : 'transparent',
                      color: page === item.page ? '#023047' : '#64748b',
                      border: 'none', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s'
                    }}
                  >
                    {item.icon} {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ width: '40px', height: '40px', background: '#f8fafc', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', border: '1px solid #edf2f7', cursor: 'pointer' }}>
                <Bell size={20} />
              </div>
              <div
                onClick={() => setPage('profile')}
                style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 6px 6px 16px', background: '#f8fafc', borderRadius: '100px', cursor: 'pointer', border: '1px solid #edf2f7' }}
              >
                <span style={{ fontSize: '14px', fontWeight: 700, color: '#023047' }}>{userName || 'User'}</span>
                <div style={{ width: '32px', height: '32px', background: '#219EBC', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                  <User size={18} />
                </div>
              </div>
            </div>
          </nav>
        )}

        <main style={{ flex: 1 }}>
          {page === 'landing' && <LandingPage onGetStarted={() => setPage('auth')} />}
          {page === 'auth' && <AuthPage onLogin={handleLogin} />}
          {page === 'dashboard' && token && (
            <Dashboard
              token={token}
              userName={userName || 'Explorer'}
              onViewPlan={(pid) => { setCurrentPlanId(pid); setPage('view'); }}
              onCreatePlan={() => setPage('create')}
            />
          )}
          {page === 'create' && token && (
            <CreatePlanPage
              token={token}
              onPlanCreated={(id) => { setCurrentPlanId(id); setPage('view'); addToast("Curriculum generated successfully!"); }}
            />
          )}
          {page === 'view' && token && currentPlanId && (
            <PlanViewPage
              token={token}
              planId={currentPlanId}
              onDaySelect={navigateToDay}
              onStartAssessment={() => setPage('assessment')}
              onBack={() => setPage('dashboard')}
            />
          )}
          {page === 'assessment' && token && currentPlanId && (
            <AssessmentView
              token={token}
              planId={currentPlanId}
              onComplete={() => setPage('dashboard')}
              onClose={() => setPage('view')}
            />
          )}
          {page === 'day' && token && currentPlanId && (
            <DayContentPage
              token={token}
              planId={currentPlanId}
              dayNumber={currentDayNumber}
              totalDays={totalDays}
              onNext={() => {
                if (currentDayNumber < totalDays) {
                  setCurrentDayNumber(currentDayNumber + 1);
                } else {
                  setPage('view');
                }
              }}
              onBack={() => setPage('view')}
            />
          )}
          {page === 'ai-tutor' && token && <AITutorPage token={token} />}
          {page === 'profile' && token && <ProfilePage token={token} onLogout={handleLogout} />}
          {page === 'admin' && token && isAdmin && <AdminDashboard token={token} onLogout={handleLogout} />}
        </main>

        <style>{`
          .btn-primary { background: #023047; color: white; border: none; padding: 12px 24px; borderRadius: 12px; fontWeight: 700; cursor: pointer; transition: all 0.2s; }
          .btn-primary:hover { background: #054a6d; transform: translateY(-1px); }
          .btn-secondary { background: white; color: #64748b; border: 1px solid #e2e8f0; padding: 12px 24px; borderRadius: 12px; fontWeight: 700; cursor: pointer; }
          @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          .spin-anim { animation: spin 1s linear infinite; }
        `}</style>
      </div>
    </ErrorBoundary>
  )
}
