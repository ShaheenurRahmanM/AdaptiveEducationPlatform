"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const client_1 = require("@prisma/client");
const planner_1 = require("../agents/planner");
const contentGenerator_1 = require("../agents/contentGenerator");
const learnerModelAgent_1 = require("../agents/learnerModelAgent");
const assessmentAgent_1 = require("../agents/assessmentAgent");
const prisma = new client_1.PrismaClient();
const router = express_1.default.Router();
const auth_1 = require("../middleware/auth");
router.post('/', auth_1.authMiddleware, async (req, res) => {
    const { topic, days, skillLevel } = req.body;
    const userId = req.user.userId;
    try {
        // 1. Fetch Learner Model for context
        const model = await prisma.learnerModel.findUnique({ where: { userId } });
        const insights = model ? `Strengths: ${model.strengths}, Weaknesses: ${model.weaknesses}, Conceptual Gaps: ${model.conceptualGaps}` : '';
        console.log(`[Plans] Creating plan with insights: topic="${topic}", days=${days}`);
        const roadmap = await (0, planner_1.generateRoadmap)(topic, days, skillLevel, insights);
        const plan = await prisma.plan.create({
            data: { userId, topic, days },
        });
        const dayItems = roadmap.slice(0, days).map((item, idx) => ({
            planId: plan.id,
            dayNumber: item.dayNumber || idx + 1,
            title: item.title,
            theory: '',
            mcq: '',
            practice: '',
            links: ''
        }));
        const createdDays = [];
        for (const item of dayItems) {
            const d = await prisma.dayContent.create({ data: item });
            createdDays.push(d);
        }
        res.json({ planId: plan.id });
    }
    catch (err) {
        res.status(500).send({ error: err.message || 'Failed to create plan' });
    }
});
// List plans for the current user
router.get('/', auth_1.authMiddleware, async (req, res) => {
    const userId = req.user.userId;
    try {
        const plans = await prisma.plan.findMany({ where: { userId }, include: { dayContents: true } });
        res.json(plans);
    }
    catch (err) {
        res.status(500).send({ error: err.message || 'Failed to list plans' });
    }
});
// Update a plan (topic/days)
router.put('/:planId', auth_1.authMiddleware, async (req, res) => {
    const planId = Number(req.params.planId);
    const { topic, days } = req.body;
    try {
        const updated = await prisma.plan.update({ where: { id: planId }, data: { topic, days } });
        res.json(updated);
    }
    catch (err) {
        res.status(500).send({ error: err.message || 'Failed to update plan' });
    }
});
// Delete a plan and its day contents
router.delete('/:planId', auth_1.authMiddleware, async (req, res) => {
    const planId = Number(req.params.planId);
    try {
        await prisma.dayContent.deleteMany({ where: { planId } });
        await prisma.plan.delete({ where: { id: planId } });
        res.json({ ok: true });
    }
    catch (err) {
        res.status(500).send({ error: err.message || 'Failed to delete plan' });
    }
});
router.get('/model', auth_1.authMiddleware, async (req, res) => {
    const userId = req.user.userId;
    try {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        let model = await prisma.learnerModel.findUnique({ where: { userId } });
        if (!model) {
            model = await prisma.learnerModel.create({ data: { userId } });
        }
        // 1. Generate Motivation Nudge
        const lastActivity = new Date(model.lastActivity);
        const dayDiff = Math.floor((new Date().getTime() - lastActivity.getTime()) / (1000 * 3600 * 24));
        const nudge = await (0, motivationAgent_1.generateMotivationNudge)(user?.name?.split(' ')[0] || 'Learner', model.streak, dayDiff, 85 // Mocked for now, will pull from real assessment history later
        );
        // 2. Proactive Skill Gap Detection (for the most recent plan)
        const latestPlan = await prisma.plan.findFirst({
            where: { userId },
            orderBy: { createdAt: 'desc' }
        });
        let parsedStrengths = [];
        let parsedWeaknesses = [];
        try {
            parsedStrengths = typeof model.strengths === 'string' ? JSON.parse(model.strengths || '[]') : model.strengths;
        }
        catch (e) { }
        try {
            parsedWeaknesses = typeof model.weaknesses === 'string' ? JSON.parse(model.weaknesses || '[]') : model.weaknesses;
        }
        catch (e) { }
        let gaps = [];
        if (latestPlan) {
            gaps = await (0, skillGapAgent_1.detectSkillGaps)(latestPlan.topic, parsedStrengths, parsedWeaknesses);
        }
        res.json({
            ...model,
            motivation: nudge,
            skillGaps: gaps
        });
    }
    catch (err) {
        console.error('[ModelRoute] CRITICAL ERROR:', err);
        if (err.stack)
            console.error(err.stack);
        res.status(500).send({ error: 'Failed to get model: ' + err.message });
    }
});
router.get('/:planId', auth_1.authMiddleware, async (req, res) => {
    const planId = Number(req.params.planId);
    try {
        const plan = await prisma.plan.findUnique({ where: { id: planId }, include: { dayContents: true } });
        if (!plan) {
            res.status(404).send({ error: 'plan not found' });
            return;
        }
        res.json(plan);
    }
    catch (err) {
        res.status(500).send({ error: err.message || 'Failed to get plan' });
    }
});
router.get('/:planId/day/:dayNumber', auth_1.authMiddleware, async (req, res) => {
    const planId = Number(req.params.planId);
    const dayNumber = Number(req.params.dayNumber);
    try {
        const entry = await prisma.dayContent.findFirst({ where: { planId, dayNumber } });
        if (!entry)
            return res.status(404).send({ error: 'day not found' });
        // Check if content is already generated AND looks valid (not raw JSON/broken)
        const isValid = entry.theory &&
            entry.theory.length > 100 &&
            !entry.theory.trim().startsWith('{') &&
            !entry.theory.trim().startsWith('```json');
        if (isValid)
            return res.json(entry);
        // generate content
        console.log(`[DayContent] Fetching day ${dayNumber} for plan ${planId}`);
        const planRecord = await prisma.plan.findUnique({ where: { id: planId } });
        const topic = planRecord?.topic || 'Topic';
        const generated = await (0, contentGenerator_1.generateDayContent)(topic, entry.title, dayNumber);
        console.log(`[DayContent] Generated content, updating DB...`);
        const updated = await prisma.dayContent.update({
            where: { id: entry.id },
            data: {
                theory: typeof generated.theory === 'string' ? generated.theory : String(generated.theory || ''),
                mcq: JSON.stringify(Array.isArray(generated.mcq) ? generated.mcq : []),
                practice: JSON.stringify(Array.isArray(generated.practice) ? generated.practice : []),
                links: JSON.stringify(Array.isArray(generated.links) ? generated.links : []),
            }
        });
        res.json(updated);
    }
    catch (err) {
        console.error(`[DayContent] Error fetching day ${dayNumber}:`, err?.message);
        res.status(500).send({ error: err.message || 'Failed to generate content' });
    }
});
router.post('/:planId/feedback', auth_1.authMiddleware, async (req, res) => {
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
// --- Learner Model & Assessment Routes ---
const motivationAgent_1 = require("../agents/motivationAgent");
const skillGapAgent_1 = require("../agents/skillGapAgent");
router.post('/:planId/complete-day', auth_1.authMiddleware, async (req, res) => {
    const planId = Number(req.params.planId);
    const { dayNumber, quizScore } = req.body;
    const userId = req.user.userId;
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
        }
        else if (dayDiff > 1) {
            newStreak = 1;
        }
        else if (model.streak === 0) {
            newStreak = 1;
        }
        const achievements = JSON.parse(model.achievements || '[]');
        if (quizScore >= 90) {
            const ach = `Master of Day ${dayNumber}`;
            if (!achievements.includes(ach))
                achievements.push(ach);
        }
        // AI Analysis
        const plan = await prisma.plan.findUnique({ where: { id: planId } });
        const analysis = await (0, learnerModelAgent_1.analyzeLearnerProgress)({
            strengths: JSON.parse(model.strengths),
            weaknesses: JSON.parse(model.weaknesses),
            preferences: JSON.parse(model.preferences),
            conceptualGaps: model.conceptualGaps,
            learningPace: model.learningPace
        }, `Completed Day ${dayNumber} of "${plan?.topic}"`, `Quiz score: ${quizScore}/100`);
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
    }
    catch (err) {
        console.error('[CompleteDay] Error:', err);
        res.status(500).send({ error: 'Failed to update progress' });
    }
});
router.post('/:planId/assessment/generate', auth_1.authMiddleware, async (req, res) => {
    const planId = Number(req.params.planId);
    const userId = req.user.userId;
    try {
        const plan = await prisma.plan.findUnique({ where: { id: planId } });
        const model = await prisma.learnerModel.findUnique({ where: { userId } });
        const assessment = await (0, assessmentAgent_1.generateAssessment)(plan?.topic || 'General', 'Intermediate', model ? `Strengths: ${model.strengths}, Gaps: ${model.conceptualGaps}` : '');
        const record = await prisma.assessment.create({
            data: {
                planId,
                title: assessment.title,
                questions: JSON.stringify(assessment.questions)
            }
        });
        res.json(record);
    }
    catch (err) {
        res.status(500).send({ error: 'Failed to generate assessment' });
    }
});
router.post('/assessment/:assessmentId/submit', auth_1.authMiddleware, async (req, res) => {
    const assessmentId = Number(req.params.assessmentId);
    const { answers } = req.body; // Array of { questionIndex, answer }
    const userId = req.user.userId;
    try {
        const assessment = await prisma.assessment.findUnique({ where: { id: assessmentId } });
        if (!assessment)
            return res.status(404).send({ error: 'Assessment not found' });
        const questions = JSON.parse(assessment.questions);
        let correctCount = 0;
        questions.forEach((q, idx) => {
            const userAnswer = answers.find((a) => a.questionIndex === idx)?.answer;
            if (userAnswer === q.correctAnswer)
                correctCount++;
        });
        const score = Math.round((correctCount / questions.length) * 100);
        const updated = await prisma.assessment.update({
            where: { id: assessmentId },
            data: {
                score,
                completed: true,
                interpretableBasis: `You answered ${correctCount} out of ${questions.length} questions correctly.`
            }
        });
        await prisma.plan.update({
            where: { id: assessment.planId },
            data: { completed: true }
        });
        res.json(updated);
    }
    catch (err) {
        res.status(500).send({ error: 'Failed to submit assessment' });
    }
});
exports.default = router;
