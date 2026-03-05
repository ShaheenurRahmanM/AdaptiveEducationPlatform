import express from 'express';
import jwt from 'jsonwebtoken';
import { callGroq } from '../agents/groqAgent';

const router = express.Router();

import { authMiddleware } from '../middleware/auth';

import { createPlanService } from './plans';

// Simple AI tutor endpoint. Accepts { message: string } and returns { reply }
router.post('/', authMiddleware, async (req, res) => {
  const { message } = req.body;
  const userId = (req as any).user.userId;

  if (!message) return res.status(400).json({ error: 'message required' });
  try {
    const sysPrompt = "You are Elevare AI, the core tutor of this adaptive learning platform. " +
      "If the user asks who you are, respond: 'I am Elevare AI, your personal adaptive learning tutor. " +
      "I'm here to help you master any subject with a personalized roadmap, interactive content, and real-time guidance.' " +
      "Be concise, helpful, and professional. " +
      "ACTION DETECTION: If the user explicitly asks to create a learning plan, course, or roadmap (e.g., 'Create a 10 days plan for Python'), " +
      "you must append a special tag at the very end of your response: __CREATE_PLAN_{\"topic\":\"...\",\"days\":...,\"skillLevel\":\"...\"}__. " +
      "Provide reasonable values for topic, days (default 7), and skillLevel (default 'Intermediate'). " +
      "Your visible response before the tag should be a friendly confirmation that you are setting up the curriculum.";

    let reply = await callGroq(message, sysPrompt);

    // Detect and handle plan creation
    const planMatch = reply.match(/__CREATE_PLAN_(\{.*?\})__/);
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
        reply += "\n\n✅ **Success!** Your new learning plan has been created and added to your dashboard.";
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
