import express from 'express';
import { PrismaClient } from '@prisma/client';
import { generateRoadmap } from '../agents/planner';
import { generateDayContent } from '../agents/contentGenerator';
import { analyzeLearnerProgress } from '../agents/learnerModelAgent';
import { generateAssessment, evaluateAssessmentAnswers } from '../agents/assessmentAgent';

const prisma = new PrismaClient();
const router = express.Router();

import { authMiddleware } from '../middleware/auth';

export async function createPlanService(userId: number, topic: string, days: number, skillLevel?: string) {
  const level = skillLevel || 'Intermediate';
  console.log(`[PlansService] Creating plan: topic="${topic}", days=${days}, userId=${userId}, level=${level}`);

  // 1. Check for Cached Course Template (look for a plan with actual theory content)
  const existingPlan = await prisma.plan.findFirst({
    where: {
      topic: { contains: topic }, // Use contains for broader matching
      skillLevel: level,
      dayContents: {
        some: {
          theory: { not: '' }
        }
      }
    },
    include: { dayContents: { orderBy: { dayNumber: 'asc' } } }
  });

  const plan = await prisma.plan.create({
    data: { userId, topic, days, skillLevel: level },
  });

  if (existingPlan && existingPlan.dayContents.length > 0) {
    console.log(`[PlansService] Cache hit for topic "${topic}". Copying ${existingPlan.dayContents.length} days.`);
    // Copy existing day contents
    for (const item of existingPlan.dayContents.slice(0, days)) {
      await prisma.dayContent.create({
        data: {
          planId: plan.id,
          dayNumber: item.dayNumber,
          title: item.title,
          theory: item.theory,
          mcq: item.mcq,
          practice: item.practice,
          links: item.links,
          completed: false
        }
      });
    }
  } else {
    console.log(`[PlansService] Cache miss for topic "${topic}". Generating via AI...`);
    // 1. Fetch Learner Model for context
    const model = await prisma.learnerModel.findUnique({ where: { userId } });
    const insights = model ? `Strengths: ${model.strengths}, Weaknesses: ${model.weaknesses}, Conceptual Gaps: ${model.conceptualGaps}` : '';

    const roadmap = await generateRoadmap(topic, days, level, insights);

    const dayItems = roadmap.slice(0, days).map((item, idx) => ({
      planId: plan.id,
      dayNumber: item.dayNumber || idx + 1,
      title: item.title,
      theory: '',
      mcq: '',
      practice: '',
      links: '',
      completed: false
    }));

    for (const item of dayItems) {
      await prisma.dayContent.create({ data: item });
    }
  }

  return plan;
}

router.post('/', authMiddleware, async (req, res) => {
  const { topic, days, skillLevel } = req.body;
  const userId = (req as any).user.userId;

  try {
    const plan = await createPlanService(userId, topic, Number(days), skillLevel);
    res.json({ planId: plan.id });
  } catch (err: any) {
    console.error('[PlansRoute] Error:', err);
    res.status(500).send({ error: err.message || 'Failed to create plan' });
  }
});

// List plans for the current user
router.get('/', authMiddleware, async (req, res) => {
  const userId = (req as any).user.userId;
  try {
    const plans = await prisma.plan.findMany({ where: { userId }, include: { dayContents: true } });
    res.json(plans);
  } catch (err: any) {
    res.status(500).send({ error: err.message || 'Failed to list plans' });
  }
});

// Update a plan (topic/days)
router.put('/:planId', authMiddleware, async (req, res) => {
  const planId = Number(req.params.planId);
  const { topic, days } = req.body;
  try {
    const updated = await prisma.plan.update({ where: { id: planId }, data: { topic, days } });
    res.json(updated);
  } catch (err: any) {
    res.status(500).send({ error: err.message || 'Failed to update plan' });
  }
});

// Delete a plan and its day contents
router.delete('/:planId', authMiddleware, async (req, res) => {
  const planId = Number(req.params.planId);
  try {
    // Delete all dependent records first
    await prisma.dayContent.deleteMany({ where: { planId } });
    await prisma.assessment.deleteMany({ where: { planId } });

    // Finally delete the plan
    await prisma.plan.delete({ where: { id: planId } });
    res.json({ ok: true });
  } catch (err: any) {
    console.error('[DeletePlan] Error:', err);
    res.status(500).send({ error: err.message || 'Failed to delete plan' });
  }
});

router.get('/model', authMiddleware, async (req, res) => {
  const userId = (req as any).user.userId;
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    let model = await prisma.learnerModel.findUnique({ where: { userId } });
    if (!model) {
      model = await prisma.learnerModel.create({ data: { userId } });
    }

    // 1. Generate Motivation Nudge
    const lastActivity = new Date(model.lastActivity);
    const dayDiff = Math.floor((new Date().getTime() - lastActivity.getTime()) / (1000 * 3600 * 24));

    const latestAssessment = await prisma.assessment.findFirst({
      where: { plan: { userId } },
      orderBy: { createdAt: 'desc' }
    });
    const recentScore = latestAssessment?.score ?? 0;

    const nudge = await generateMotivationNudge(
      user?.name?.split(' ')[0] || 'Learner',
      model.streak,
      dayDiff,
      recentScore
    );

    // 2. Proactive Skill Gap Detection (for the most recent plan)
    const latestPlan = await prisma.plan.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    let parsedStrengths = [];
    let parsedWeaknesses = [];
    try { parsedStrengths = typeof model.strengths === 'string' ? JSON.parse(model.strengths || '[]') : model.strengths; } catch (e) { }
    try { parsedWeaknesses = typeof model.weaknesses === 'string' ? JSON.parse(model.weaknesses || '[]') : model.weaknesses; } catch (e) { }

    let gaps: any[] = [];
    if (latestPlan) {
      gaps = await detectSkillGaps(
        latestPlan.topic,
        parsedStrengths,
        parsedWeaknesses
      );
    }

    res.json({
      ...model,
      motivation: nudge,
      skillGaps: gaps
    });
  } catch (err: any) {
    console.error('[ModelRoute] CRITICAL ERROR:', err);
    if (err.stack) console.error(err.stack);
    res.status(500).send({ error: 'Failed to get model: ' + err.message });
  }
});

router.get('/:planId', authMiddleware, async (req, res) => {
  const planId = Number(req.params.planId);
  try {
    const plan = await prisma.plan.findUnique({ where: { id: planId }, include: { dayContents: true } });
    if (!plan) { res.status(404).send({ error: 'plan not found' }); return; }
    res.json(plan);
  } catch (err: any) {
    res.status(500).send({ error: err.message || 'Failed to get plan' });
  }
});

router.get('/:planId/day/:dayNumber', authMiddleware, async (req, res) => {
  const planId = Number(req.params.planId);
  const dayNumber = Number(req.params.dayNumber);
  try {
    const entry = await prisma.dayContent.findFirst({ where: { planId, dayNumber } });
    if (!entry) return res.status(404).send({ error: 'day not found' });

    // generate content
    console.log(`[DayContent] Fetching day ${dayNumber} for plan ${planId}`);
    const planRecord = await prisma.plan.findUnique({ where: { id: planId } });
    const topic = planRecord?.topic || 'Topic';
    const skillLevel = planRecord?.skillLevel || 'Intermediate';

    // Check if content is already generated AND looks valid
    // Must: have substantial content, have ### markdown headers, not be raw JSON, not be HTML
    const theoryHasHtml = (text: string) =>
      /<(p|div|span|h[1-6]|br|li|ul|ol|pre|strong|em|b|i)\b/i.test(text);

    const isValid = entry.theory &&
      entry.theory.length > 300 &&
      entry.theory.includes('### ') &&
      !entry.theory.trim().startsWith('{') &&
      !entry.theory.trim().startsWith('```json') &&
      !theoryHasHtml(entry.theory); // Reject if HTML was stored by older code

    if (isValid) return res.json({ ...entry, planTopic: topic });

    const generated = await generateDayContent(topic, entry.title, dayNumber, skillLevel);
    console.log(`[DayContent] Generated content, updating DB...`);

    // Helper to ensure we don't double-stringify
    const ensureString = (val: any) => typeof val === 'string' ? val : JSON.stringify(val || []);

    const updated = await prisma.dayContent.update({
      where: { id: entry.id },
      data: {
        theory: typeof generated.theory === 'string' ? generated.theory : JSON.stringify(generated.theory || ''),
        mcq: ensureString(generated.mcq),
        practice: ensureString(generated.practice),
        links: ensureString(generated.links),
      }
    });
    res.json({
      ...updated,
      planTopic: topic
    });
  } catch (err: any) {
    console.error(`[DayContent] Error fetching day ${dayNumber}:`, err?.message);
    res.status(500).send({ error: err.message || 'Failed to generate content' });
  }
});

router.put('/:planId/day/:dayNumber/notes', authMiddleware, async (req, res) => {
  const planId = Number(req.params.planId);
  const dayNumber = Number(req.params.dayNumber);
  const { notes } = req.body;
  try {
    await prisma.dayContent.updateMany({
      where: { planId, dayNumber },
      data: { notes }
    });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).send({ error: 'Failed to save notes' });
  }
});

router.post('/:planId/feedback', authMiddleware, async (req, res) => {
  const planId = Number(req.params.planId);
  const { dayNumber, struggled } = req.body;
  if (struggled) {
    // create additional practice day by inserting a new DayContent after dayNumber
    const plan = await prisma.plan.findUnique({ where: { id: planId }, include: { dayContents: true } });
    if (!plan) return res.status(404).send({ error: 'plan not found' });
    const maxDay = Math.max(...plan.dayContents.map((d) => d.dayNumber));
    const newDay = maxDay + 1;
    const created = await prisma.dayContent.create({ data: { planId, dayNumber: newDay, title: `Extra practice for day ${dayNumber}`, theory: '', mcq: '', practice: '', links: '' } });
    return res.json({ created });
  }
  res.json({ ok: true });
});

// --- Learner Model & Assessment Routes ---

import { generateMotivationNudge } from '../agents/motivationAgent';
import { detectSkillGaps } from '../agents/skillGapAgent';



router.post('/:planId/complete-day', authMiddleware, async (req, res) => {
  const planId = Number(req.params.planId);
  const { dayNumber, quizScore } = req.body;
  const userId = (req as any).user.userId;

  try {
    await prisma.dayContent.updateMany({
      where: { planId, dayNumber },
      data: { completed: true }
    });

    // Handle Learner Model, Streaks, and Achievements
    let model = await prisma.learnerModel.findUnique({ where: { userId } });
    if (!model) {
      model = await prisma.learnerModel.create({ data: { userId } });
    }

    const now = new Date();
    const lastActivity = new Date(model.lastActivity);
    const dayDiff = Math.floor((now.getTime() - lastActivity.getTime()) / (1000 * 3600 * 24));

    let newStreak = model.streak;
    if (dayDiff === 1) {
      newStreak += 1;
    } else if (dayDiff > 1) {
      newStreak = 1;
    } else if (model.streak === 0) {
      newStreak = 1;
    }

    const achievements = JSON.parse(model.achievements || '[]');
    if (quizScore >= 90) {
      const ach = `Master of Day ${dayNumber}`;
      if (!achievements.includes(ach)) achievements.push(ach);
    }

    // AI Analysis
    const plan = await prisma.plan.findUnique({ where: { id: planId } });
    const analysis = await analyzeLearnerProgress(
      {
        strengths: JSON.parse(model.strengths),
        weaknesses: JSON.parse(model.weaknesses),
        preferences: JSON.parse(model.preferences),
        conceptualGaps: model.conceptualGaps,
        learningPace: model.learningPace
      },
      `Completed Day ${dayNumber} of "${plan?.topic}"`,
      `Quiz score: ${quizScore}/100`
    );

    await prisma.learnerModel.update({
      where: { userId },
      data: {
        strengths: JSON.stringify(analysis.strengths),
        weaknesses: JSON.stringify(analysis.weaknesses),
        conceptualGaps: analysis.conceptualGaps,
        learningPace: analysis.learningPace,
        streak: newStreak,
        lastActivity: now,
        achievements: JSON.stringify(achievements)
      }
    });

    res.json({ ok: true, streak: newStreak, achievements });
  } catch (err: any) {
    console.error('[CompleteDay] Error:', err);
    res.status(500).send({ error: 'Failed to update progress' });
  }
});

router.post('/:planId/assessment/generate', authMiddleware, async (req, res) => {
  const planId = Number(req.params.planId);
  const userId = (req as any).user.userId;

  try {
    const plan = await prisma.plan.findUnique({ where: { id: planId } });
    const model = await prisma.learnerModel.findUnique({ where: { userId } });

    const assessment = await generateAssessment(
      plan?.topic || 'General',
      'Intermediate',
      model ? `Strengths: ${model.strengths}, Gaps: ${model.conceptualGaps}` : ''
    );

    const record = await prisma.assessment.create({
      data: {
        planId,
        title: assessment.title,
        questions: JSON.stringify(assessment.questions)
      }
    });

    res.json(record);
  } catch (err: any) {
    res.status(500).send({ error: 'Failed to generate assessment' });
  }
});
router.post('/assessment/:assessmentId/submit', authMiddleware, async (req, res) => {
  const assessmentId = Number(req.params.assessmentId);
  const { answers } = req.body; // Array of { questionIndex, answer }
  const userId = (req as any).user.userId;

  try {
    const assessment = await prisma.assessment.findUnique({ where: { id: assessmentId } });
    if (!assessment) return res.status(404).send({ error: 'Assessment not found' });

    const questions = JSON.parse(assessment.questions);

    // Use AI-driven evaluation for fair marking
    const { score, basis } = await evaluateAssessmentAnswers(questions, answers);
    const passed = score >= 60;

    const updated = await prisma.assessment.update({
      where: { id: assessmentId },
      data: {
        score,
        completed: true,
        interpretableBasis: basis
      }
    });

    // Only mark the plan as completed if the learner passed (≥ 60%)
    if (passed) {
      await prisma.plan.update({
        where: { id: assessment.planId },
        data: { completed: true }
      });
    }

    res.json({ ...updated, passed });
  } catch (err: any) {
    res.status(500).send({ error: 'Failed to submit assessment' });
  }
});

export default router;
