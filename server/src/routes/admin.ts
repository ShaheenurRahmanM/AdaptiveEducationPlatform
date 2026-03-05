import express from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { authMiddleware } from '../middleware/auth';
import { adminMiddleware } from '../middleware/admin';
import { generateRoadmap } from '../agents/planner';

const prisma = new PrismaClient();
const router = express.Router();

router.get('/dashboard', adminMiddleware, async (req, res) => {
    try {
        const totalUsers = await prisma.user.count();
        const totalPlans = await prisma.plan.count();
        const totalAssessments = await prisma.assessment.count();
        const totalAPIUsage = await prisma.dayContent.count(); // Mock API usage index proxy based on generated content chunks!

        const recentUsers = await prisma.user.findMany({
            take: 5,
            orderBy: { createdAt: 'desc' },
            select: { id: true, name: true, email: true, createdAt: true }
        });

        const recentPlans = await prisma.plan.findMany({
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: { user: { select: { name: true, email: true } } }
        });

        const allAssessments = await prisma.assessment.findMany({
            where: { completed: true },
            select: { score: true }
        });
        const avgScore = allAssessments.length > 0
            ? Math.round(allAssessments.reduce((acc, a) => acc + (a.score || 0), 0) / allAssessments.length)
            : 0;

        res.json({
            metrics: {
                totalUsers,
                totalPlans,
                totalAssessments,
                avgScore,
                totalAPIUsage
            },
            recentUsers,
            recentPlans
        });
    } catch (err: any) {
        res.status(500).json({ error: 'Failed to fetch admin data' });
    }
});

// Admin User CRUD Operations
router.post('/users', adminMiddleware, async (req, res) => {
    try {
        const { email, password, name, isAdmin } = req.body;
        const exists = await prisma.user.findUnique({ where: { email } });
        if (exists) return res.status(400).json({ error: 'Email already in use' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await prisma.user.create({
            data: { email, password: hashedPassword, name, isAdmin: isAdmin || false }
        });

        await prisma.learnerModel.create({ data: { userId: newUser.id } });
        res.json(newUser);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

router.get('/users', adminMiddleware, async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: { id: true, email: true, name: true, isAdmin: true, createdAt: true }
        });
        res.json(users);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

router.put('/users/:id', adminMiddleware, async (req, res) => {
    try {
        const userId = Number(req.params.id);
        const { isAdmin } = req.body;
        const up = await prisma.user.update({
            where: { id: userId },
            data: { isAdmin }
        });
        res.json(up);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

router.delete('/users/:id', adminMiddleware, async (req, res) => {
    try {
        const userId = Number(req.params.id);
        const user = await prisma.user.findUnique({ where: { id: userId }, include: { plans: true } });
        if (!user) return res.status(404).json({ error: 'User not found' });

        // Delete related entities to not violate constraints
        await prisma.learnerModel.deleteMany({ where: { userId } });
        const planIds = user.plans.map(p => p.id);
        await prisma.dayContent.deleteMany({ where: { planId: { in: planIds } } });
        await prisma.assessment.deleteMany({ where: { planId: { in: planIds } } });
        await prisma.plan.deleteMany({ where: { userId } });
        await prisma.user.delete({ where: { id: userId } });

        res.json({ success: true });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// Admin Plan CRUD Operations
router.post('/plans', adminMiddleware, async (req, res) => {
    try {
        const { topic, days, skillLevel, targetUserId } = req.body;
        if (!targetUserId) return res.status(400).json({ error: 'targetUserId is required' });

        const model = await prisma.learnerModel.findUnique({ where: { userId: Number(targetUserId) } });
        const insights = model ? `Strengths: ${model.strengths}, Weaknesses: ${model.weaknesses}` : '';

        const roadmap = await generateRoadmap(topic, days, skillLevel, insights);

        const plan = await prisma.plan.create({
            data: { userId: Number(targetUserId), topic, days, skillLevel: skillLevel || 'Intermediate' }
        });

        const dayItems = roadmap.slice(0, days).map((item, idx) => ({
            planId: plan.id,
            dayNumber: item.dayNumber || idx + 1,
            title: item.title,
            theory: '', mcq: '', practice: '', links: ''
        }));

        for (const item of dayItems) {
            await prisma.dayContent.create({ data: item });
        }

        res.json({ planId: plan.id, success: true });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

router.get('/plans', adminMiddleware, async (req, res) => {
    try {
        const plans = await prisma.plan.findMany({
            include: { user: { select: { email: true, name: true } } }
        });
        res.json(plans);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

router.delete('/plans/:id', adminMiddleware, async (req, res) => {
    try {
        const planId = Number(req.params.id);
        await prisma.assessment.deleteMany({ where: { planId } });
        await prisma.dayContent.deleteMany({ where: { planId } });
        await prisma.plan.delete({ where: { id: planId } });
        res.json({ success: true });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

export default router;
