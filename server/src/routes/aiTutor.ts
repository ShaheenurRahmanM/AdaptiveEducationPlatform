import express from 'express';
import jwt from 'jsonwebtoken';
import { callGroq } from '../agents/groqAgent';

const router = express.Router();

import { authMiddleware } from '../middleware/auth';

import { createPlanService } from './plans';

// Simple AI tutor endpoint. Accepts { message: string } and returns { reply }
router.post('/', authMiddleware, async (req, res) => {
  const { message, context } = req.body;
  const userId = (req as any).user.userId;

  if (!message) return res.status(400).json({ error: 'message required' });
  try {
    const sysPrompt = "You are Elevare AI, the core tutor of this adaptive learning platform. " +
      (context ? `\n\nCURRENT CONTEXT: Use the following information about the current lesson to answer accurately:\n${context}\n\n` : "") +
      "If the user asks who you are, respond: 'I am Elevare AI, your personal adaptive learning tutor. " +
      "I'm here to help you master any subject with a personalized roadmap, interactive content, and real-time guidance.' " +
      "Be concise, helpful, and professional. Use Markdown for formatting (bold text, bullet points for lists) to make your answers easy to read. " +
      "ACTION DETECTION: If the user explicitly asks to create a learning plan, course, or roadmap (e.g., 'Create a 10 days plan for Python'), " +
      "you MUST append a special JSON tag at the VERY end of your response: __CREATE_PLAN_{\"topic\":\"...\",\"days\":...,\"skillLevel\":\"...\"}__. " +
      "Do NOT include any text AFTER this tag. Ensure topics are specific (e.g. 'Advanced Java' instead of just 'Java').";

    let reply = await callGroq(message, sysPrompt);

    // Detect and handle plan creation (S+ for multi-line support)
    const planMatch = reply.match(/__CREATE_PLAN_(\{[\s\S]*?\})__/);
    if (planMatch) {
      try {
        const planData = JSON.parse(planMatch[1]);
        const topic = planData.topic || 'New Topic';
        const days = Number(planData.days) || 7;
        const skillLevel = planData.skillLevel || 'Intermediate';

        console.log(`[AI Tutor] Plan creation detected: ${topic} for ${days} days`);
        await createPlanService(userId, topic, days, skillLevel);

        // Remove the tag from the final reply
        reply = reply.replace(planMatch[0], '').trim();
        if (!reply.includes('Success!')) {
          reply += "\n\n✅ **Success!** I have created your new learning plan: **" + topic + "**. You can find it on your dashboard now.";
        }
      } catch (parseErr) {
        console.error('[AI Tutor] Failed to parse plan tag:', parseErr);
      }
    }

    res.json({ reply });
  } catch (err: any) {
    console.error('[AI Tutor] Error:', err?.message);
    res.status(500).json({ error: err?.message || 'AI generation failed' });
  }
});

export default router;
