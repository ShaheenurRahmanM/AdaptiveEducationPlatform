import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
    const h = req.headers.authorization;
    if (!h) {
        return res.status(401).send({ error: 'Authentication required' });
    }

    const token = h.split(' ')[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev');
        (req as any).user = decoded;
        next();
    } catch (e) {
        res.status(401).send({ error: 'Invalid or expired token' });
    }
}
