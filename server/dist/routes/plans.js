"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const client_1 = require("@prisma/client");
const planner_1 = require("../agents/planner");
const contentGenerator_1 = require("../agents/contentGenerator");
const prisma = new client_1.PrismaClient();
const router = express_1.default.Router();
function authMiddleware(req, res, next) {
    const h = req.headers.authorization;
    if (!h)
        return res.status(401).send({ error: 'no auth' });
    const token = h.split(' ')[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET || 'dev');
        req.user = decoded;
        next();
    }
    catch (e) {
        res.status(401).send({ error: 'invalid token' });
    }
}
router.post('/', authMiddleware, async (req, res) => {
    const { topic, days } = req.body;
    const userId = req.user.userId;
    const roadmap = await (0, planner_1.generateRoadmap)(topic, days);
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
// List plans for the current user
router.get('/', authMiddleware, async (req, res) => {
    const userId = req.user.userId;
    const plans = await prisma.plan.findMany({ where: { userId }, include: { dayContents: true } });
    res.json(plans);
});
// Update a plan (topic/days)
router.put('/:planId', authMiddleware, async (req, res) => {
    const planId = Number(req.params.planId);
    const { topic, days } = req.body;
    const updated = await prisma.plan.update({ where: { id: planId }, data: { topic, days } });
    res.json(updated);
});
// Delete a plan and its day contents
router.delete('/:planId', authMiddleware, async (req, res) => {
    const planId = Number(req.params.planId);
    await prisma.dayContent.deleteMany({ where: { planId } });
    await prisma.plan.delete({ where: { id: planId } });
    res.json({ ok: true });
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
    if (!entry)
        return res.status(404).send({ error: 'day not found' });
    if (entry.theory && entry.theory.length > 10)
        return res.json(entry);
    // generate content
    const planRecord = await prisma.plan.findUnique({ where: { id: planId } });
    const topic = planRecord?.topic || 'Topic';
    const generated = await (0, contentGenerator_1.generateDayContent)(topic, entry.title, dayNumber);
    const updated = await prisma.dayContent.update({ where: { id: entry.id }, data: { theory: generated.theory || String(generated), mcq: JSON.stringify(generated.mcq || []), practice: JSON.stringify(generated.practice || []), links: generated.links || '' } });
    res.json(updated);
});
router.post('/:planId/feedback', authMiddleware, async (req, res) => {
    const planId = Number(req.params.planId);
    const { dayNumber, struggled } = req.body;
    if (struggled) {
        // create additional practice day by inserting a new DayContent after dayNumber
        const plan = await prisma.plan.findUnique({ where: { id: planId }, include: { dayContents: true } });
        if (!plan)
            return res.status(404).send({ error: 'plan not found' });
        const maxDay = Math.max(...plan.dayContents.map((d) => d.dayNumber));
        const newDay = maxDay + 1;
        const created = await prisma.dayContent.create({ data: { planId, dayNumber: newDay, title: `Extra practice for day ${dayNumber}`, theory: '', mcq: '', practice: '', links: '' } });
        return res.json({ created });
    }
    res.json({ ok: true });
});
exports.default = router;
