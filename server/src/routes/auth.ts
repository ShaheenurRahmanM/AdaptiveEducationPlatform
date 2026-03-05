import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = express.Router();

router.post('/register', async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password) { res.status(400).send({ error: 'email+password required' }); return; }
  const hashed = await bcrypt.hash(password, 10);
  const u = await prisma.user.create({ data: { email, password: hashed, name } });
  // Auto-login: return JWT token after registration
  const token = jwt.sign({ userId: u.id, isAdmin: u.isAdmin }, process.env.JWT_SECRET || 'dev', { expiresIn: '30d' });
  res.json({ id: u.id, email: u.email, name: u.name, isAdmin: u.isAdmin, token });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) { res.status(401).send({ error: 'invalid' }); return; }
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).send({ error: 'invalid' });
  const token = jwt.sign({ userId: user.id, isAdmin: user.isAdmin }, process.env.JWT_SECRET || 'dev', { expiresIn: '30d' });
  res.json({ token, id: user.id, email: user.email, name: user.name, isAdmin: user.isAdmin });
});

export default router;
