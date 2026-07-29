import React, { useState, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send,
  Trash2,
  MessageSquare,
  Sparkles,
  Clock,
  Copy,
  Check,
  User,
  Bot,
  RefreshCw,
  Search,
  Target
} from 'lucide-react'
import { askAITutor } from './api'

interface Message {
  id: string
  from: 'user' | 'bot'
  text: string
  timestamp: string
}

const SUGGESTIONS = [
  "Explain React Hooks like I'm five",
  "How to stay consistent with learning?",
  "Give me a challenge for day 5",
  "Summarize my learning progress",
  "How to debug an infinite loop?",
  "Best practices for Clean Code"
]

export default function AITutorPage({ token }: { token?: string }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('aitutor_messages')
    if (saved) {
      try {
        setMessages(JSON.parse(saved))
      } catch (e) {
        console.error('Failed to parse chat history', e)
      }
    }
  }, [])

  // Save history to localStorage
  useEffect(() => {
    localStorage.setItem('aitutor_messages', JSON.stringify(messages))
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const send = async (textToSubmit?: string) => {
    const text = (textToSubmit || input).trim()
    if (!text || !token) return

    const userMsg: Message = {
      id: Date.now().toString(),
      from: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const result = await askAITutor(token, text)
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        from: 'bot',
        text: String(result || 'No response from tutor.'),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
      setMessages(prev => [...prev, botMsg])
    } catch (err: any) {
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        from: 'bot',
        text: `❌ ERROR: ${err?.message || 'The tutor is offline. Please try again later.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
      setMessages(prev => [...prev, errorMsg])
    } finally {
      setLoading(false)
    }
  }

  const clearChat = () => {
    if (window.confirm('Clear all conversation history?')) {
      setMessages([])
      localStorage.removeItem('aitutor_messages')
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '40px 20px', fontFamily: "'Inter', sans-serif" }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div style={{ background: '#219EBC', color: 'white', padding: '8px', borderRadius: '12px' }}>
                <Bot size={28} />
              </div>
              <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#023047', margin: 0 }}>Elevare AI Tutor</h1>
            </div>
            <p style={{ color: '#64748b', fontSize: '15px' }}>Your 24/7 personal learning assistant powered by advanced AI.</p>
          </div>
          <button
            onClick={clearChat}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px',
              background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px',
              color: '#ef4444', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            <Trash2 size={16} /> Clear History
          </button>
        </div>

        {/* Chat Main Area */}
        <div style={{
          background: 'white',
          borderRadius: '32px',
          border: '1px solid #edf2f7',
          boxShadow: '0 4px 20px rgba(0,0,0,0.02)',
          display: 'flex',
          flexDirection: 'column',
          height: '700px',
          overflow: 'hidden'
        }}>

          <div style={{ flex: 1, overflowY: 'auto', padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {messages.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center' }}>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  style={{ width: '80px', height: '80px', background: '#219EBC10', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px', color: '#219EBC' }}
                >
                  <Sparkles size={40} />
                </motion.div>
                <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#023047', marginBottom: '12px' }}>Welcome to Elevare AI</h3>
                <p style={{ color: '#64748b', fontSize: '15px', maxWidth: '400px', marginBottom: '32px' }}>
                  Your mentor is ready to help you with code, theory, or study strategies. Try asking one of these:
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px' }}>
                  {SUGGESTIONS.map(s => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      style={{ padding: '12px 20px', borderRadius: '100px', background: 'white', border: '1px solid #e2e8f0', fontSize: '14px', fontWeight: 600, color: '#023047', cursor: 'pointer', transition: 'all 0.2s ease' }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = '#219EBC'; e.currentTarget.style.color = '#219EBC' }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#023047' }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <AnimatePresence>
                {messages.map((m) => (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      display: 'flex',
                      gap: '16px',
                      flexDirection: m.from === 'user' ? 'row-reverse' : 'row'
                    }}
                  >
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '12px',
                      background: m.from === 'user' ? '#023047' : '#219EBC',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0
                    }}>
                      {m.from === 'user' ? <User size={20} /> : <Bot size={20} />}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: m.from === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
                      <div style={{
                        background: m.from === 'user' ? '#023047' : '#f8fafc',
                        color: m.from === 'user' ? 'white' : '#1e293b',
                        padding: '16px 20px',
                        borderRadius: m.from === 'user' ? '24px 4px 24px 24px' : '4px 24px 24px 24px',
                        fontSize: '15px',
                        lineHeight: 1.6,
                        boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                        border: m.from === 'bot' ? '1px solid #edf2f7' : 'none',
                        position: 'relative'
                      }} className="message-content">
                        {m.from === 'bot' ? (
                          <div className="bot-markdown">
                            <ReactMarkdown
                              children={m.text}
                              components={{
                                code({ node, inline, className, children, ...props }: any) {
                                  const match = /language-(\w+)/.exec(className || '')
                                  return !inline && match ? (
                                    <div style={{ position: 'relative' }}>
                                      <SyntaxHighlighter
                                        children={String(children).replace(/\n$/, '')}
                                        style={atomDark}
                                        language={match[1]}
                                        PreTag="div"
                                        customStyle={{ borderRadius: '12px', margin: '16px 0', fontSize: '13px' }}
                                        {...props}
                                      />
                                      <button
                                        onClick={() => copyToClipboard(String(children), m.id)}
                                        style={{ position: 'absolute', top: '12px', right: '12px', background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', padding: '6px', borderRadius: '6px', cursor: 'pointer' }}
                                      >
                                        {copiedId === m.id ? <Check size={14} /> : <Copy size={14} />}
                                      </button>
                                    </div>
                                  ) : (
                                    <code className={className} {...props} style={{ background: '#e2e8f0', padding: '2px 4px', borderRadius: '4px', fontSize: '0.9em' }}>
                                      {children}
                                    </code>
                                  )
                                }
                              }}
                            />
                          </div>
                        ) : (
                          m.text
                        )}
                      </div>
                      <span style={{ fontSize: '11px', color: '#94a3b8', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={10} /> {m.timestamp}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
            {loading && (
              <div style={{ display: 'flex', gap: '16px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '12px', background: '#219EBC', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                  <RefreshCw size={20} className="spin-anim" />
                </div>
                <div style={{ background: '#f8fafc', padding: '16px 20px', borderRadius: '4px 24px 24px 24px', border: '1px solid #edf2f7' }}>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ duration: 1, repeat: Infinity }} style={{ width: '8px', height: '8px', background: '#94a3b8', borderRadius: '50%' }} />
                    <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ duration: 1, repeat: Infinity, delay: 0.2 }} style={{ width: '8px', height: '8px', background: '#94a3b8', borderRadius: '50%' }} />
                    <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ duration: 1, repeat: Infinity, delay: 0.4 }} style={{ width: '8px', height: '8px', background: '#94a3b8', borderRadius: '50%' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Panel */}
          <div style={{ padding: '32px', background: 'white', borderTop: '1px solid #edf2f7' }}>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', background: '#f8fafc', padding: '8px 8px 8px 20px', borderRadius: '20px', border: '1px solid #e2e8f0' }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !loading) send() }}
                placeholder="Message your tutor..."
                style={{ flex: 1, background: 'none', border: 'none', outline: 'none', fontSize: '16px', color: '#1e293b', height: '48px' }}
                disabled={loading}
              />
              <button
                onClick={() => send()}
                disabled={loading || !input.trim()}
                style={{
                  width: '48px', height: '48px', borderRadius: '16px',
                  background: !input.trim() ? '#e2e8f0' : '#023047',
                  color: 'white', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s ease'
                }}
              >
                <Send size={20} />
              </button>
            </div>
            <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'center', gap: '24px', color: '#94a3b8', fontSize: '13px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Search size={14} /> Summarize current plan</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><MessageSquare size={14} /> Deep dive into concepts</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Target size={14} /> Practice problems</span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .spin-anim { animation: spin 2s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .bot-markdown p { margin-top: 0; }
        .bot-markdown ul, .bot-markdown ol { padding-left: 20px; }
        .bot-markdown blockquote { border-left: 4px solid #e2e8f0; padding-left: 16px; margin: 16px 0; color: #64748b; }
      `}</style>
    </div>
  )
}
