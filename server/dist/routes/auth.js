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
    if (!email || !password)
        return res.status(400).send({ error: 'email+password required' });
    const hashed = await bcryptjs_1.default.hash(password, 10);
    const u = await prisma.user.create({ data: { email, password: hashed, name } });
    // Auto-login: return JWT token after registration
    const token = jsonwebtoken_1.default.sign({ userId: u.id }, process.env.JWT_SECRET || 'dev', { expiresIn: '30d' });
    res.json({ id: u.id, email: u.email, token });
});
router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
        return res.status(401).send({ error: 'invalid' });
    const ok = await bcryptjs_1.default.compare(password, user.password);
    if (!ok)
        return res.status(401).send({ error: 'invalid' });
    const token = jsonwebtoken_1.default.sign({ userId: user.id }, process.env.JWT_SECRET || 'dev', { expiresIn: '30d' });
    res.json({ token });
});
exports.default = router;
