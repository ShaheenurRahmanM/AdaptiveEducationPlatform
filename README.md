# Elevare — AI-Powered Personalized Learning platform

**Elevare** is a production-ready, multi-agent AI education platform designed to transform how people learn complex skills. By leveraging the power of LLMs (via Groq), Elevare creates fully customized, adaptive learning roadmaps that evolve with the user's progress.

---

## 🚀 Investor Pitch Summary

### The Problem
Traditional online learning is one-size-fits-all. Learners either get overwhelmed by complex topics or bored by things they already know. Static roadmaps don't account for individual struggles or varying skill levels.

### The Solution: Elevare
Elevare is a **Living Learning Workspace**. 
1. **Multi-Agent Intelligence**: Three distinct AI agents (Planner, Content, and Tutor) work in sync to provide a seamless educational experience.
2. **Adaptive Curriculums**: If a user struggles with a concept, the AI automatically injects "Deep Dive" days to ensure mastery before moving on.
3. **Interactive Environment**: Real-time AI Tutoring, markdown lessons, code syntax highlighting, and interactive MCQs create an immersive classroom feel.
4. **Cinematic UX**: A premium, motion-rich interface built for focus and engagement, featuring progress visualization and milestone celebrations.

---

## ✨ Features

### Phase 1-11 Upgrades
- **Premium Landing Page**: Stunning public entry point with motion graphics and social proof.
- **Advanced Dashboard**: Progress rings, streak tracking, and "Continue Learning" persistence.
- **Smart Plan Creation**: Multi-step AI generation with skill-level selection (Beginner to Advanced).
- **Interactive Lessons**: Markdown rendering, code blocks with syntax highlighting, and "Mark as Complete" persistence.
- **AI Tutor 2.0**: Persistent chat history, markdown support, suggested prompts, and copy-to-clipboard code blocks.
- **User Profiles**: Comprehensive profile management with achievement tracking.
- **Backend Hardening**: Rate limiting, security headers (Helmet), request logging (Morgan), and unified Auth middleware.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, TypeScript, Framer Motion, Lucide React, React Markdown.
- **Backend**: Node.js, Express, TypeScript, Prisma ORM, SQLite.
- **AI Engine**: Groq Cloud API (Llama3/Mixtral).
- **Security**: JWT, Bcrypt, Helmet, Express-Rate-Limit.

---

## 📦 Quick Start

### 1. Prerequisites
- Node.js 18+
- Groq API Key

### 2. Installation

**Backend:**
```bash
cd server
npm install
npx prisma db push
```

**Frontend:**
```bash
cd client
npm install
```

### 3. Environment Setup
Create a `.env` file in the `server` directory:
```env
PORT=4000
DATABASE_URL="file:./dev.db"
JWT_SECRET="your_secure_secret"
GROQ_API_KEY="your_groq_api_key"
NODE_ENV="development"
```

### 4. Run Development
**Server:** `npm run dev` (Port 4000)
**Client:** `npm run dev` (Port 5173)

---

## 📈 Project Roadmap

- [x] **Phase 1-7**: Core platform overhaul & content rendering.
- [x] **Phase 8-11**: AI Tutor, Backend Hardening, UX Polish, and Profiles.
- [ ] **Coming Soon**: PDF Certificate Generation, Team Learning Rooms, and Mobile App (React Native).

---

## 📄 License & Credits

Built with ❤️ by the Elevare Team. Powered by **Groq**.
- Icons: [Lucide](https://lucide.dev/)
- Animations: [Framer Motion](https://www.framer.com/motion/)
- Design: Modern Glassmorphism & Minimalist tokens.

---

*“Elevare: Elevating education through individual intelligence.”* 🚀
