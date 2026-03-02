import express from 'express';
import jwt from 'jsonwebtoken';
import { callGroq } from '../agents/groqAgent';

const router = express.Router();

import { authMiddleware } from '../middleware/auth';

// Simple AI tutor endpoint. Accepts { message: string } and returns { reply }
router.post('/', authMiddleware, async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'message required' });
  try {
    const reply = await callGroq(message);
    res.json({ reply });
  } catch (err: any) {
    console.error('[AI Tutor] Error:', err?.message);
    res.status(500).json({ error: err?.message || 'AI generation failed' });
  }
});

export default router;
