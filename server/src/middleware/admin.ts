import { Request, Response, NextFunction } from 'express';
import { authMiddleware } from './auth';

export function adminMiddleware(req: Request, res: Response, next: NextFunction) {
    authMiddleware(req, res, () => {
        if ((req as any).user && (req as any).user.isAdmin) {
            next();
        } else {
            res.status(403).json({ error: 'Admin access required' });
        }
    });
}
