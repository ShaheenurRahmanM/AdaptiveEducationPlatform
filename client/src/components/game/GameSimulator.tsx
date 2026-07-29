import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Sword, Heart, Zap, Award, Target, Play } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface MCQItem {
  question: string;
  options: string[];
  answer: number;
}

interface GameSimulatorProps {
  dayNumber: number;
  theorySections: string[];
  mcqs: MCQItem[];
  onComplete: (score: number) => void;
  onMarkTheoryComplete: () => void;
  isTheoryCompleted: boolean;
}

// Simple audio synth for game sounds
const playSound = (type: 'hit' | 'miss' | 'levelUp' | 'attack') => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    if (type === 'hit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } else if (type === 'miss') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(80, ctx.currentTime + 0.2);
      gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } else if (type === 'levelUp') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(554.37, ctx.currentTime + 0.1); // C#
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.2); // E
      gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } else if (type === 'attack') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.05, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    }
  } catch (e) {
    // Ignore audio context autoplay restrictions
  }
};

export default function GameSimulator({ dayNumber, theorySections, mcqs, onComplete, onMarkTheoryComplete, isTheoryCompleted }: GameSimulatorProps) {
  const [phase, setPhase] = useState<'briefing' | 'battle' | 'victory'>('briefing');
  const [currentTheoryPage, setCurrentTheoryPage] = useState(0);
  
  // Battle state
  const [currentEnemyIdx, setCurrentEnemyIdx] = useState(0);
  const [playerHp, setPlayerHp] = useState(100);
  const [enemyHp, setEnemyHp] = useState(100);
  const [battleLog, setBattleLog] = useState<string[]>(['ENCOUNTER STARTED. A WILD BUG APPEARED!']);
  const [isAttacking, setIsAttacking] = useState(false);
  const [enemyAttacking, setEnemyAttacking] = useState(false);
  const [score, setScore] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});

  const MAX_HP = 100;
  
  const addLog = (msg: string) => {
    setBattleLog(prev => [msg, ...prev].slice(0, 5));
  };

  const handleNextTheory = () => {
    playSound('attack');
    if (!isTheoryCompleted) onMarkTheoryComplete();
    if (currentTheoryPage === theorySections.length - 1) {
      setPhase('battle');
      addLog(`INITIATING BOSS BATTLE FOR DAY ${dayNumber}`);
    } else {
      setCurrentTheoryPage(p => p + 1);
    }
  };

  const currentMcq = mcqs[currentEnemyIdx];

  const handleAttack = (optionIndex: number) => {
    if (isAttacking || enemyAttacking) return;
    
    setIsAttacking(true);
    playSound('attack');
    setSelectedAnswers({ ...selectedAnswers, [currentEnemyIdx]: optionIndex });
    
    const isCorrect = optionIndex === currentMcq?.answer;
    
    setTimeout(() => {
      if (isCorrect) {
        playSound('hit');
        setEnemyHp(hp => Math.max(0, hp - (100 / mcqs.length)));
        addLog('CRITICAL HIT! Enemy took damage.');
        setScore(s => s + 1);
        
        setTimeout(() => {
          if (currentEnemyIdx === mcqs.length - 1) {
            setPhase('victory');
            playSound('levelUp');
            onComplete(Math.round(((score + 1) / mcqs.length) * 100)); // Send final score
          } else {
            setCurrentEnemyIdx(i => i + 1);
            setEnemyHp(100); // Reset for next enemy round
            addLog(`NEW ENEMY APPROACHES: QUESTION ${currentEnemyIdx + 2}`);
          }
          setIsAttacking(false);
        }, 1000);
      } else {
        playSound('miss');
        addLog('ATTACK MISSED! Enemy retaliates!');
        setIsAttacking(false);
        setEnemyAttacking(true);
        setTimeout(() => {
          playSound('hit');
          setPlayerHp(hp => Math.max(0, hp - 20)); // Arbitrary penalty
          addLog('Ouch! Lost 20 HP.');
          setEnemyAttacking(false);
          
          if (currentEnemyIdx === mcqs.length - 1) {
             // Still move on, but lower score
             setTimeout(() => {
                setPhase('victory');
                onComplete(Math.round((score / mcqs.length) * 100));
             }, 1500);
          } else {
             setTimeout(() => {
               setCurrentEnemyIdx(i => i + 1);
               addLog(`MOVING TO NEXT TARGET: QUESTION ${currentEnemyIdx + 2}`);
             }, 1500);
          }
        }, 1000);
      }
    }, 500);
  };

  const renderMarkdown = (text: string) => (
    <ReactMarkdown
      children={text}
      components={{
        code({ node, inline, className, children, ...props }: any) {
          const match = /language-(\w+)/.exec(className || '');
          return !inline && match ? (
            <SyntaxHighlighter
              children={String(children).replace(/\n$/, '')}
              style={atomDark}
              language={match[1]}
              PreTag="div"
              customStyle={{ borderRadius: '8px', background: '#020617', border: '1px solid #334155' }}
              {...props}
            />
          ) : (
            <code className={className} {...props} style={{ color: '#38bdf8', background: '#0f172a', padding: '2px 6px', borderRadius: '4px' }}>
              {children}
            </code>
          );
        }
      }}
    />
  );

  return (
    <div style={{ fontFamily: '"Courier New", monospace', background: '#020617', border: '2px solid #3b82f6', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 0 30px rgba(59, 130, 246, 0.15)', color: '#94a3b8' }}>
      
      {/* Game Header */}
      <div style={{ background: '#0f172a', padding: '16px 24px', borderBottom: '2px solid #1e293b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Zap size={20} color="#3b82f6" />
          <span style={{ color: '#3b82f6', fontWeight: 800, letterSpacing: '2px' }}>ELEVARE // TERMINAL</span>
        </div>
        <div style={{ color: '#64748b', fontSize: '14px' }}>LVL {dayNumber} ENCOUNTER</div>
      </div>

      <div style={{ padding: '32px' }}>
        <AnimatePresence mode="wait">
          
          {/* BRIEFING PHASE */}
          {phase === 'briefing' && (
            <motion.div key="briefing" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h3 style={{ fontSize: '24px', color: '#e2e8f0', marginBottom: '8px', textTransform: 'uppercase' }}>
                &gt; MISSION INTEL [PART {currentTheoryPage + 1}/{theorySections.length}]
              </h3>
              <div style={{ height: '4px', background: 'linear-gradient(90deg, #3b82f6, transparent)', marginBottom: '24px' }} />
              
              <div className="theory-markdown" style={{ fontSize: '16px', lineHeight: 1.8, marginBottom: '32px' }}>
                 {theorySections.length > 0 ? renderMarkdown(theorySections[currentTheoryPage]) : 'NO INTEL AVAILABLE.'}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button 
                  onClick={handleNextTheory}
                  style={{ background: '#3b82f6', color: '#0f172a', border: 'none', padding: '12px 24px', fontWeight: 800, fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', textTransform: 'uppercase' }}
                >
                  {currentTheoryPage === theorySections.length - 1 ? 'INITIATE BATTLE' : 'NEXT SECTOR'} <Play size={16} fill="currentColor" />
                </button>
              </div>
            </motion.div>
          )}

          {/* BATTLE PHASE */}
          {phase === 'battle' && currentMcq && (
            <motion.div key="battle" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              
              {/* Health Bars Context */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', marginBottom: '40px' }}>
                {/* Player Stats */}
                <div style={{ background: '#0f172a', padding: '20px', borderRadius: '8px', border: '1px solid #22c55e' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#22c55e', fontWeight: 800 }}>
                    <span>HERO [YOU]</span>
                    <span>HP: {playerHp}/{MAX_HP}</span>
                  </div>
                  <div style={{ height: '12px', background: '#020617', border: '1px solid #166534', borderRadius: '4px', overflow: 'hidden' }}>
                    <motion.div initial={{ width: '100%' }} animate={{ width: `${(playerHp / MAX_HP) * 100}%` }} style={{ height: '100%', background: '#22c55e' }} />
                  </div>
                </div>
                
                {/* Enemy Stats */}
                <motion.div animate={{ x: enemyAttacking ? [-10, 10, -10, 10, 0] : 0 }} style={{ background: '#0f172a', padding: '20px', borderRadius: '8px', border: '1px solid #ef4444' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#ef4444', fontWeight: 800 }}>
                    <span>BUG#{currentEnemyIdx + 1}</span>
                    <span>HP: {Math.max(0, Math.round(enemyHp))}%</span>
                  </div>
                  <div style={{ height: '12px', background: '#020617', border: '1px solid #7f1d1d', borderRadius: '4px', overflow: 'hidden' }}>
                    <motion.div initial={{ width: '100%' }} animate={{ width: `${enemyHp}%` }} style={{ height: '100%', background: '#ef4444' }} />
                  </div>
                </motion.div>
              </div>

              {/* Combat Log */}
              <div style={{ background: '#000', border: '1px solid #334155', padding: '16px', height: '120px', overflowY: 'auto', marginBottom: '32px', fontFamily: '"Fira Code", monospace', fontSize: '13px', display: 'flex', flexDirection: 'column-reverse' }}>
                {battleLog.map((log, i) => (
                  <div key={i} style={{ color: log.includes('CRITICAL') ? '#22c55e' : log.includes('MISSED') ? '#ef4444' : log.includes('BOSS') ? '#fbbf24' : '#64748b', marginBottom: '4px' }}>
                    &gt; {log}
                  </div>
                ))}
              </div>

              {/* Question / Target */}
              <div style={{ background: 'rgba(59, 130, 246, 0.05)', borderLeft: '4px solid #3b82f6', padding: '20px', marginBottom: '24px' }}>
                <h4 style={{ color: '#3b82f6', marginBottom: '8px', fontSize: '14px', textTransform: 'uppercase' }}>TARGET ACQUIRED:</h4>
                <p style={{ fontSize: '18px', color: '#e2e8f0' }}>{currentMcq.question}</p>
              </div>

              {/* Action Menu (Multiple Choice) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {currentMcq.options.map((opt, idx) => {
                  const isSelected = selectedAnswers[currentEnemyIdx] === idx;
                  const isCorrectAnswer = currentMcq.answer === idx;
                  let btnBg = 'transparent';
                  let btnBorder = '#334155';
                  let btnColor = '#94a3b8';
                  
                  if (isSelected) {
                    btnBg = isCorrectAnswer ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)';
                    btnBorder = isCorrectAnswer ? '#22c55e' : '#ef4444';
                    btnColor = isCorrectAnswer ? '#22c55e' : '#ef4444';
                  }

                  return (
                  <motion.button 
                    key={idx}
                    whileHover={{ scale: (isAttacking || enemyAttacking) ? 1 : 1.02, borderColor: '#3b82f6' }}
                    whileTap={{ scale: (isAttacking || enemyAttacking) ? 1 : 0.98 }}
                    onClick={() => handleAttack(idx)}
                    disabled={isAttacking || enemyAttacking || isSelected}
                    style={{
                      background: btnBg, border: `1px solid ${btnBorder}`, color: btnColor,
                      padding: '16px', textAlign: 'left', cursor: (isAttacking || enemyAttacking || isSelected) ? 'default' : 'pointer',
                      fontFamily: '"Courier New", monospace', fontSize: '15px', fontWeight: 800,
                      display: 'flex', alignItems: 'center', gap: '12px'
                    }}
                  >
                    <span style={{ opacity: 0.5 }}>[{String.fromCharCode(65+idx)}]</span> 
                    {opt}
                  </motion.button>
                )})}
              </div>

            </motion.div>
          )}

          {/* VICTORY PHASE */}
          {phase === 'victory' && (
             <motion.div key="victory" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} style={{ textAlign: 'center', padding: '40px 0' }}>
               <Trophy size={64} color="#fbbf24" style={{ margin: '0 auto 24px' }} />
               <h2 style={{ fontSize: '32px', color: '#fbbf24', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '4px' }}>VICTORY ACHIEVED</h2>
               <p style={{ fontSize: '18px', color: '#cbd5e1', marginBottom: '32px' }}>
                 BUGS ELIMINATED: {score}/{mcqs.length} <br/>
                 SURVIVAL BONUS: +{playerHp} XP
               </p>
               <div style={{ color: '#22c55e', fontSize: '14px', border: '1px solid #22c55e', display: 'inline-block', padding: '12px 24px', background: 'rgba(34, 197, 94, 0.1)' }}>
                  DATA SAVED TO MAINFRAME. PROCEEDING...
               </div>
             </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}

// Temporary Trophy Icon definition until we import it properly if missing up top
const Trophy = ({ size, color, style }: any) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
    <path d="M4 22h16"/>
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
  </svg>
)
