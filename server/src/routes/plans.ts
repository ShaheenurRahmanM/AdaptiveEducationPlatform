import express from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { generateRoadmap } from '../agents/planner';
import { generateDayContent } from '../agents/contentGenerator';

const prisma = new PrismaClient();
const router = express.Router();

function authMiddleware(req, res, next) {
  const h = req.headers.authorization;
  if (!h) return res.status(401).send({ error: 'no auth' });
  const token = h.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev');
    (req as any).user = decoded;
    next();
  } catch (e) {
    res.status(401).send({ error: 'invalid token' });
  }
}

router.post('/', authMiddleware, async (req, res) => {
  const { topic, days } = req.body;
  const userId = (req as any).user.userId;
  const roadmap = await generateRoadmap(topic, days);
  const plan = await prisma.plan.create({
    data: { userId, topic, days, dayContents: { create: [] } },
  });
  // store day titles as DayContent entries with empty content to be generated on-demand
  for (const item of roadmap) {
    await prisma.dayContent.create({
      data: {
        planId: plan.id,
        dayNumber: item.day,
        title: item.title,
        theory: '',
        mcq: '',
        practice: '',
        links: '',
      },
    });
  }
  res.json({ planId: plan.id });
});

router.get('/:planId', authMiddleware, async (req, res) => {
  const planId = Number(req.params.planId);
  const plan = await prisma.plan.findUnique({ where: { id: planId }, include: { dayContents: true } });
  res.json(plan);
});

router.get('/:planId/day/:dayNumber', authMiddleware, async (req, res) => {
  const planId = Number(req.params.planId);
  const dayNumber = Number(req.params.dayNumber);
  const entry = await prisma.dayContent.findFirst({ where: { planId, dayNumber } });
  if (!entry) return res.status(404).send({ error: 'day not found' });
  if (entry.theory && entry.theory.length > 10) return res.json(entry);

  // generate content
  const generated = await generateDayContent((await prisma.plan.findUnique({ where: { id: planId } })).topic, entry.title, dayNumber);
  const updated = await prisma.dayContent.update({ where: { id: entry.id }, data: { theory: generated.theory || String(generated), mcq: JSON.stringify(generated.mcq || []), practice: JSON.stringify(generated.practice || []), links: generated.links || '' } });
  res.json(updated);
});

router.post('/:planId/feedback', authMiddleware, async (req, res) => {
  const planId = Number(req.params.planId);
  const { dayNumber, struggled } = req.body;
  if (struggled) {
    // create additional practice day by inserting a new DayContent after dayNumber
    const plan = await prisma.plan.findUnique({ where: { id: planId }, include: { dayContents: true } });
    const maxDay = Math.max(...plan.dayContents.map((d) => d.dayNumber));
    const newDay = maxDay + 1;
    const created = await prisma.dayContent.create({ data: { planId, dayNumber: newDay, title: `Extra practice for day ${dayNumber}`, theory: '', mcq: '', practice: '', links: '' } });
    return res.json({ created });
  }
  res.json({ ok: true });
});

export default router;
