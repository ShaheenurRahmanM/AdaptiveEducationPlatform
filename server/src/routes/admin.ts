import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/auth';

const prisma = new PrismaClient();
const router = express.Router();

router.get('/dashboard', authMiddleware, async (req, res) => {
    try {
        const totalUsers = await prisma.user.count();
        const totalPlans = await prisma.plan.count();
        const totalAssessments = await prisma.assessment.count();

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
                avgScore
            },
            recentUsers,
            recentPlans
        });
    } catch (err: any) {
        res.status(500).json({ error: 'Failed to fetch admin data' });
    }
});

export default router;
