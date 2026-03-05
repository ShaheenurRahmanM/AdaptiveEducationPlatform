# Elevare — AI-Powered Personalized Learning platform 🚀

**Elevare** is a production-ready, multi-agent AI education platform designed to transform how people learn complex skills. By leveraging the power of Large Language Models (via Groq), Elevare creates fully customized, adaptive learning roadmaps that evolve with the user's progress.

---

## ✨ The Vision
Traditional online learning is one-size-fits-all. Elevare solves this by being a **Living Learning Workspace**. Our system doesn't just deliver content; it adapts to your cognitive gaps, celebrates your streaks, and provides a persistent AI Tutor to guide you through every hurdle.

---

## 🧠 Multi-Agent Intelligence
Elevare is powered by three distinct AI agents working in harmony:

| Agent | Responsibility |
| :--- | :--- |
| **Planner Agent** | Orchestrates the entire curriculum. Breaks down any topic into structured daily objectives. |
| **Content Agent** | Generates high-fidelity daily lessons, including theory, MCQs, and practice problems. |
| **AI Tutor 2.0** | A persistent companion that knows your current lesson context and helps you solve problems in real-time. |
| **Learner Model** | Continuously analyzes your performance to detect skill gaps and adjust your learning pace. |

---

## 🛠️ Tech Stack

### Frontend
- **React 18 & Vite**: For a lightning-fast SPA experience.
- **TypeScript**: Ensuring robustness across the codebase.
- **Framer Motion**: Powering cinematic transitions and motion graphics.
- **Lucide React**: Modern, consistent iconography.
- **React Markdown**: Rendering rich instructional content with code highlighting.

### Backend
- **Node.js & Express**: High-performance API layer.
- **Prisma ORM**: Type-safe database access.
- **SQLite**: Local development database (easily switchable to PostgreSQL).
- **Groq Cloud API**: Leveraging Llama3 and Mixtral for near-instant AI inference.

### Security
- **JWT & Bcrypt**: Secure authentication and password hashing.
- **Helmet & Rate Limiting**: Hardening the server against common vulnerabilities.

---

## 📦 Getting Started

### 1. Prerequisites
- Node.js 18+
- [Groq API Key](https://console.groq.com)

### 2. Installation

**Backend Setup:**
```bash
cd server
npm install
npx prisma db push
```

**Frontend Setup:**
```bash
cd client
npm install
```

### 3. Environment Configuration
Create a `.env` file in the `server` directory:
```env
PORT=4000
DATABASE_URL="file:./dev.db"
JWT_SECRET="your_secure_secret"
GROQ_API_KEY="your_groq_api_key"
NODE_ENV="development"
```

### 4. Running the App
**Start Server:** `npm run dev` (Runs on Port 4000)  
**Start Client:** `npm run dev` (Runs on Port 5173)

---

## 🌐 API Reference (Quick View)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new learner |
| `POST` | `/api/auth/login` | Authenticate and receive JWT |
| `POST` | `/api/plan` | Generate a new adaptive roadmap |
| `GET` | `/api/plan/:id` | Fetch plan details and daily grid |
| `GET` | `/api/plan/:id/day/:num` | Fetch/Generate daily content |
| `POST` | `/api/plan/:id/feedback` | Submit feedback (triggers adaptation) |
| `GET` | `/api/admin/dashboard` | System health and user metrics (Admin only) |

---

## 📁 Project Structure
```text
AI Edu/
├── client/                # React Vite Frontend
│   ├── src/
│   │   ├── agents/        # Frontend AI wrappers
│   │   ├── components/    # Reusable UI components
│   │   └── api.ts         # Centralized API client
├── server/                # Express TypeScript Backend
│   ├── src/
│   │   ├── agents/        # AI Prompt engineering & logic
│   │   ├── routes/        # Auth, Plans, and Admin controllers
│   │   └── middleware/    # Auth & Security layers
│   └── prisma/            # Database schema & migrations
└── ...docs                # Documentation & Assets
```

---

## 📈 Roadmap & Enhancements
- [x] **Phase 1-11**: Core architecture, AI Tutor, Profiles, and Backend hardening.
- [x] **Bug Squash**: Progress calculation and Notes persistence fixes.
- [ ] **Coming Soon**: PDF Certificate Generation, Team Learning Rooms, and Mobile App support.

---

## 📄 License & Credits
Built with ❤️ by the Elevare Team. Powered by **Groq**.
- Icons: [Lucide](https://lucide.dev/)
- Animations: [Framer Motion](https://www.framer.com/motion/)
- Design: Modern Glassmorphism & Minimalist tokens.

---
*"Elevare: Elevating education through individual intelligence."* 🚀
