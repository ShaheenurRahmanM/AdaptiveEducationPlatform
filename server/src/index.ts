import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import net from 'net';
import path from 'path';
import { authMiddleware } from './middleware/auth';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth';
import planRoutes from './routes/plans';
import aiTutorRoutes from './routes/aiTutor';
import adminRoutes from './routes/admin';

dotenv.config();

const prisma = new PrismaClient();
const app = express();

// Security and Logging
app.use(helmet());
app.use(morgan('dev'));
app.use(cors());
app.use(express.json());

// Rate limiting: 100 requests per 15 minutes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  const userId = (req as any).user.userId;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ id: user.id, email: user.email, name: user.name });
});

app.use('/api/auth', authRoutes);
app.use('/api/plan', planRoutes);
app.use('/api/ai-tutor', aiTutorRoutes);
app.use('/api/admin', adminRoutes);


// Error Handling Middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'An internal server error occurred',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// In production, serve the client build (Vite) from the client/dist folder
if (process.env.NODE_ENV === 'production') {
  const clientDist = path.join(__dirname, '../../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Find an available port starting at desiredPort
async function findAvailablePort(startPort: number, maxTries = 10): Promise<number> {
  for (let p = startPort; p < startPort + maxTries; p++) {
    const isFree = await new Promise<boolean>((resolve) => {
      const tester = net.createServer()
      const cleanup = () => {
        try { tester.close() } catch (_) { }
      }
      tester.once('error', (err: any) => {
        cleanup()
        resolve(false)
      })
      tester.once('listening', () => {
        cleanup()
        resolve(true)
      })
      // listen without host to cover IPv4/IPv6 cases
      try {
        tester.listen(p)
      } catch (e) {
        cleanup()
        resolve(false)
      }
    })
    if (isFree) return p
  }
  // fallback to startPort if none found
  return startPort
}

async function start() {
  const desired = Number(process.env.PORT || 4000)
  const port = await findAvailablePort(desired, 20)
  if (port !== desired) {
    console.warn(`Port ${desired} in use — falling back to ${port}. Update client API_BASE if needed.`)
  }
  const server = app.listen(port, () => {
    console.log(`Server running on port ${port}`)
  })

  // graceful shutdown signals
  const shutdown = () => {
    console.log('Shutting down server...')
    server.close(() => process.exit(0))
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

start().catch(err => {
  console.error('Failed to start server:', err)
  process.exit(1)
})
