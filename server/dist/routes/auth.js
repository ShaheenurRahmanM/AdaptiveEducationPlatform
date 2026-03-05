"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const router = express_1.default.Router();
router.post('/register', async (req, res) => {
    const { email, password, name } = req.body;
    if (!email || !password) {
        res.status(400).send({ error: 'email+password required' });
        return;
    }
    const hashed = await bcryptjs_1.default.hash(password, 10);
    const u = await prisma.user.create({ data: { email, password: hashed, name } });
    // Auto-login: return JWT token after registration
    const token = jsonwebtoken_1.default.sign({ userId: u.id, isAdmin: u.isAdmin }, process.env.JWT_SECRET || 'dev', { expiresIn: '30d' });
    res.json({ id: u.id, email: u.email, name: u.name, isAdmin: u.isAdmin, token });
});
router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
        res.status(401).send({ error: 'invalid' });
        return;
    }
    const ok = await bcryptjs_1.default.compare(password, user.password);
    if (!ok)
        return res.status(401).send({ error: 'invalid' });
    const token = jsonwebtoken_1.default.sign({ userId: user.id, isAdmin: user.isAdmin }, process.env.JWT_SECRET || 'dev', { expiresIn: '30d' });
    res.json({ token, id: user.id, email: user.email, name: user.name, isAdmin: user.isAdmin });
});
exports.default = router;
