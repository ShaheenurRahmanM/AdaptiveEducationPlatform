import React from 'react';
import { motion } from 'framer-motion';
import {
  Zap,
  Target,
  TrendingUp,
  Clock,
  Award,
  Bot,
  CheckCircle2,
  ChevronRight,
  Star,
  ShieldCheck,
  BrainCircuit
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted }) => {
  const fadeInUp = {
    initial: { opacity: 0, y: 30 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6 }
  };

  const stagger = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  return (
    <div className="landing-page" style={{
      background: '#023047',
      color: 'white',
      fontFamily: "'Inter', sans-serif",
      overflowX: 'hidden'
    }}>
      {/* Hero Section */}
      <section style={{
        minHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '80px 20px',
        textAlign: 'center',
        background: 'radial-gradient(circle at top right, rgba(33, 158, 188, 0.2), transparent), radial-gradient(circle at bottom left, rgba(2, 48, 71, 1), transparent)',
        position: 'relative'
      }}>
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8 }}
          style={{
            background: 'rgba(33, 158, 188, 0.1)',
            padding: '8px 20px',
            borderRadius: '100px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <Zap size={16} color="#00d4ff" />
          <span style={{ fontSize: '14px', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', color: '#00d4ff' }}>Next-Gen AI Learning Platform</span>
        </motion.div>

        <motion.h1
          className="hero-title"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          style={{
            fontSize: 'clamp(40px, 8vw, 84px)',
            fontWeight: 900,
            lineHeight: 1.1,
            letterSpacing: '-2px',
            marginBottom: '24px',
            maxWidth: '1000px',
            background: 'linear-gradient(135deg, #ffffff 0%, #8ECAE6 50%, #219EBC 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          Master Any Skill with <br /> AI-Powered Micro-Learning
        </motion.h1>

        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          style={{
            fontSize: 'clamp(18px, 2vw, 22px)',
            color: 'rgba(255, 255, 255, 0.7)',
            maxWidth: '700px',
            marginBottom: '40px',
            lineHeight: 1.6
          }}
        >
          Elevare generates personalized learning paths, interactive content, and AI tutoring to help you learn 10x faster and retain knowledge better.
        </motion.p>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.8 }}
          style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}
        >
          <button
            onClick={onGetStarted}
            className="btn-cta"
            style={{
              padding: '18px 40px',
              fontSize: '18px',
              fontWeight: 700,
              background: '#00d4ff',
              color: '#023047',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 20px 40px rgba(0, 212, 255, 0.3)',
              transition: 'all 0.3s ease'
            }}
          >
            Start Learning Now <ChevronRight size={20} />
          </button>
          <button
            style={{
              padding: '18px 40px',
              fontSize: '18px',
              fontWeight: 700,
              background: 'transparent',
              color: 'white',
              border: '2px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '12px',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            View Demo
          </button>
        </motion.div>
      </section>

      {/* Features Section */}
      <section style={{ padding: '100px 20px', background: 'white', color: '#023047' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '80px' }}>
            <h2 style={{ fontSize: '42px', fontWeight: 800, marginBottom: '16px' }}>Powerful AI Features</h2>
            <p style={{ fontSize: '18px', color: '#718096', maxWidth: '600px', margin: '0 auto' }}>Everything you need to master complex topics in record time.</p>
          </div>

          <motion.div
            variants={stagger}
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '30px'
            }}
          >
            {[
              { icon: <BrainCircuit size={32} color="#219EBC" />, title: "Personalized Paths", desc: "AI analyzes your goals and creates a custom curriculum tailored to your level." },
              { icon: <Bot size={32} color="#219EBC" />, title: "24/7 AI Tutor", desc: "Stuck on a concept? Our built-in AI tutor is always ready to explain and clarify." },
              { icon: <Target size={32} color="#219EBC" />, title: "Adaptive MCQs", desc: "Test your knowledge with quizzes that adapt to your performance in real-time." },
              { icon: <TrendingUp size={32} color="#219EBC" />, title: "Progress Analytics", desc: "Track your streaks, XP, and mastery levels with beautiful data visualizations." },
              { icon: <ShieldCheck size={32} color="#219EBC" />, title: "Verified Skills", desc: "Earn certificates of completion that demonstrate your new competencies." },
              { icon: <Award size={32} color="#219EBC" />, title: "Gamified Learning", desc: "Stay motivated with points, levels, and achievements as you progress." }
            ].map((f, i) => (
              <motion.div
                key={i}
                variants={fadeInUp}
                style={{
                  padding: '40px',
                  borderRadius: '24px',
                  background: '#f8fafc',
                  border: '1px solid #edf2f7',
                  transition: 'all 0.3s ease'
                }}
                whileHover={{ y: -10, boxShadow: '0 20px 40px rgba(0, 0, 0, 0.05)', borderColor: '#219EBC' }}
              >
                <div style={{ marginBottom: '20px' }}>{f.icon}</div>
                <h3 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '12px' }}>{f.title}</h3>
                <p style={{ color: '#718096', lineHeight: 1.6 }}>{f.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How it Works */}
      <section style={{ padding: '100px 20px', background: '#f8fafc', color: '#023047' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '60px' }}>
            <h2 style={{ fontSize: '42px', fontWeight: 800, marginBottom: '16px' }}>How It Works</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '40px', position: 'relative' }}>
            {[
              { step: "01", title: "Set Your Goal", desc: "Tell us what you want to learn and your current skill level." },
              { step: "02", title: "AI Generates Plan", desc: "In seconds, your custom multi-day learning path is ready." },
              { step: "03", title: "Learn & Master", desc: "Complete daily lessons, quizzes, and earn your certificate." }
            ].map((s, i) => (
              <div key={i} style={{ textAlign: 'center', position: 'relative' }}>
                <div style={{
                  fontSize: '80px',
                  fontWeight: 900,
                  color: 'rgba(33, 158, 188, 0.1)',
                  position: 'absolute',
                  top: '-40px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 0
                }}>
                  {s.step}
                </div>
                <h3 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '12px', position: 'relative', zIndex: 1 }}>{s.title}</h3>
                <p style={{ color: '#718096', lineHeight: 1.6, position: 'relative', zIndex: 1 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section style={{ padding: '100px 20px', background: 'white' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '42px', fontWeight: 800, textAlign: 'center', marginBottom: '60px', color: '#023047' }}>Loved by Learners</h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '30px' }}>
            {[
              { name: "Sarah J.", role: "Software Engineer", quote: "Elevare helped me master React in just 2 weeks. The AI tutor is like having a private mentor always available." },
              { name: "David M.", role: "Marketing Lead", quote: "The micro-learning format fits perfectly into my busy schedule. I've learned more here than in months of traditional courses." },
              { name: "Elena R.", role: "Student", quote: "Finally, a platform that understands how I learn! The personalized paths make complex topics so much easier to grasp." }
            ].map((t, i) => (
              <div key={i} style={{ padding: '40px', background: '#f8fafc', borderRadius: '24px', border: '1px solid #edf2f7' }}>
                <div style={{ display: 'flex', gap: '4px', marginBottom: '16px' }}>
                  {[...Array(5)].map((_, i) => <Star key={i} size={16} fill="#FFB703" color="#FFB703" />)}
                </div>
                <p style={{ fontSize: '18px', lineHeight: 1.6, color: '#2d3748', marginBottom: '24px', fontStyle: 'italic' }}>"{t.quote}"</p>
                <div>
                  <div style={{ fontWeight: 800, color: '#023047' }}>{t.name}</div>
                  <div style={{ fontSize: '14px', color: '#718096' }}>{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing / Final CTA */}
      <section style={{
        padding: '120px 20px',
        background: 'linear-gradient(135deg, #023047 0%, #0d47a1 100%)',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '48px', fontWeight: 900, marginBottom: '24px', color: 'white' }}>Ready to Elevate Your Skills?</h2>
          <p style={{ fontSize: '20px', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '48px' }}>Join 10,000+ learners who are accelerating their careers with Elevare AI.</p>

          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            padding: '40px',
            borderRadius: '32px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            marginBottom: '40px'
          }}>
            <div style={{ fontSize: '14px', textTransform: 'uppercase', letterSpacing: '2px', color: '#00d4ff', fontWeight: 700, marginBottom: '12px' }}>Limited Time Offer</div>
            <div style={{ fontSize: '64px', fontWeight: 900, color: 'white' }}>$0 <span style={{ fontSize: '24px', opacity: 0.5, fontWeight: 500 }}>/ Month</span></div>
            <p style={{ color: 'rgba(255, 255, 255, 0.6)', marginTop: '12px' }}>Beta users get lifetime free access to core AI features.</p>

            <button
              onClick={onGetStarted}
              style={{
                marginTop: '32px',
                padding: '20px 60px',
                fontSize: '20px',
                fontWeight: 800,
                background: 'white',
                color: '#023047',
                border: 'none',
                borderRadius: '16px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              Get Started for Free
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white' }}>
              <CheckCircle2 size={20} color="#00d4ff" /> <span>No credit card required</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white' }}>
              <CheckCircle2 size={20} color="#00d4ff" /> <span>Unlimited AI generations</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white' }}>
              <CheckCircle2 size={20} color="#00d4ff" /> <span>Priority AI tutor access</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: '80px 20px', background: '#011627', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '60px' }}>
          <div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: '#00d4ff', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img src="/logo.png" alt="Logo" style={{ width: '32px', height: '32px', borderRadius: '8px' }} />
              <span>ELEVARE</span>
            </div>
            <p style={{ color: 'rgba(255, 255, 255, 0.5)', lineHeight: 1.6 }}>Accelerating human learning through advanced generative artificial intelligence.</p>
          </div>

          <div>
            <h4 style={{ color: 'white', marginBottom: '20px', fontSize: '18px' }}>Product</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <a href="#" style={{ color: 'rgba(255, 255, 255, 0.5)', textDecoration: 'none' }}>Features</a>
              <a href="#" style={{ color: 'rgba(255, 255, 255, 0.5)', textDecoration: 'none' }}>Pricing</a>
              <a href="#" style={{ color: 'rgba(255, 255, 255, 0.5)', textDecoration: 'none' }}>Roadmap</a>
            </div>
          </div>

          <div>
            <h4 style={{ color: 'white', marginBottom: '20px', fontSize: '18px' }}>Resources</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <a href="#" style={{ color: 'rgba(255, 255, 255, 0.5)', textDecoration: 'none' }}>Documentation</a>
              <a href="#" style={{ color: 'rgba(255, 255, 255, 0.5)', textDecoration: 'none' }}>Help Center</a>
              <a href="#" style={{ color: 'rgba(255, 255, 255, 0.5)', textDecoration: 'none' }}>Community</a>
            </div>
          </div>

          <div>
            <h4 style={{ color: 'white', marginBottom: '20px', fontSize: '18px' }}>Legal</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <a href="#" style={{ color: 'rgba(255, 255, 255, 0.5)', textDecoration: 'none' }}>Privacy Policy</a>
              <a href="#" style={{ color: 'rgba(255, 255, 255, 0.5)', textDecoration: 'none' }}>Terms of Service</a>
            </div>
          </div>
        </div>

        <div style={{ maxWidth: '1200px', margin: '60px auto 0', paddingTop: '40px', borderTop: '1px solid rgba(255, 255, 255, 0.05)', textAlign: 'center', color: 'rgba(255, 255, 255, 0.3)', fontSize: '14px' }}>
          © 2026 Elevare AI. All rights reserved. Built with passion for learners everywhere.
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
