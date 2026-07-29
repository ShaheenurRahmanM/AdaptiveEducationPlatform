# Elevare — AI-Powered Personalized Learning Platform 🚀

**Elevare** is a production-ready, multi-agent AI education platform designed to transform how people learn complex skills. By leveraging the power of Large Language Models (via Groq) and **Reinforcement Learning**, Elevare creates fully customized, adaptive learning roadmaps that evolve with the user's progress.

---

## ✨ The Vision
Traditional online learning is one-size-fits-all. Elevare solves this by being a **Living Learning Workspace**. Our system doesn't just deliver content; it adapts to your cognitive gaps, tailors content to your preferred learning style, celebrates your streaks, and provides a persistent AI Tutor to guide you through every hurdle.

---

## 🧠 Multi-Agent Intelligence (Python Backend)
Elevare is powered by a suite of distinct AI agents working in harmony within a **Python FastAPI** backend:

| Agent | Responsibility |
| :--- | :--- |
| **Planner Agent** | Orchestrates the entire curriculum. Breaks down any topic into structured daily objectives. |
| **Content Style Agent** | Generates high-fidelity daily lessons in **6 distinct learning styles** (Game, Story, Puzzle, Visual, Podcast, Standard). |
| **RL Agent (UCB Bandit)** | Personalizes content depth and pacing using Reinforcement Learning based on your quiz performance. |
| **YouTube Agent** | Fetches relevant YouTube video tutorials for the day's content. |
| **AI Tutor (Aura)** | A persistent companion that knows your current lesson context, XP, and skill gaps, and helps you in real-time. |
| **Learner Model Agent** | Continuously analyzes your performance to detect skill gaps and adjust your profile. |

---

## 🎮 Gamification & Progression
- **XP & Levels:** Earn XP by completing days and scoring well on quizzes to level up.
- **Streaks & Motivation:** Maintain your learning streak and receive personalized motivation nudges.
- **Achievements:** Earn badges like "Master" for acing assessments.
- **Adaptive Review:** If you struggle, the RL agent automatically triggers review lessons and adjusts future content.

---

## 🛠️ Tech Stack

### Frontend
- **React 18 & Vite**: For a lightning-fast SPA experience.
- **TypeScript**: Ensuring robustness across the codebase.
- **Framer Motion**: Powering cinematic transitions and motion graphics.
- **Tailwind CSS & Lucide React**: Modern, responsive styling and consistent iconography.
- **React Markdown**: Rendering rich instructional content with code highlighting.

### Backend (Primary: Python FastAPI)
- **Python 3 & FastAPI**: High-performance, async API layer.
- **SQLAlchemy ORM**: Database access sharing the exact same SQLite database as the legacy Node.js server.
- **Groq Cloud API**: Leveraging Llama 3 models for near-instant AI inference with key rotation.
- **SlowAPI**: Rate limiting for robust endpoint protection.

### Security
- **JWT & Bcrypt**: Secure authentication and password hashing.
- **CORS & Rate Limiting**: Hardening the server against common vulnerabilities.

---

## 📦 Getting Started

### 1. Prerequisites
- Node.js 18+ (for Frontend)
- Python 3.9+ (for Backend)
- [Groq API Key](https://console.groq.com)

### 2. Installation

**Backend Setup (Python):**
```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
```

**Frontend Setup:**
```bash
cd client
npm install
```

*(Note: The legacy Node.js backend remains in `server/` for reference but is not required to run the app).*

### 3. Environment Configuration
Create a `.env` file in the `backend` directory (see `backend/.env` for a full example):
```env
PORT=8000
DATABASE_URL=../server/prisma/dev.db
JWT_SECRET=your_secure_secret_here
GROQ_KEY_1=gsk_your_groq_key_here
YOUTUBE_API_KEY=your_youtube_api_key_here # Optional
NODE_ENV=development
```

### 4. Running the App

**Start Backend (Python):**
```bash
cd backend
# Make sure your venv is activated
python main.py
```
*(Runs on Port 8000)*

**Start Client (React):**
```bash
cd client
npm run dev
```
*(Runs on Port 5173)*

### 5. Production Build
To serve the frontend directly from the Python backend in production:
```bash
cd client
npm run build
```
Then set `NODE_ENV=production` in `backend/.env`. The FastAPI server will automatically serve the `client/dist` static files!

---

## 🌐 API Reference (FastAPI Swagger)
Once the backend is running, you can explore the fully documented interactive API at:
👉 **[http://localhost:8000/api/docs](http://localhost:8000/api/docs)**

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new learner & receive JWT |
| `POST` | `/api/auth/login` | Authenticate and receive JWT |
| `POST` | `/api/plan` | Generate a new adaptive roadmap |
| `GET` | `/api/plan` | List all user plans |
| `GET` | `/api/plan/:id/day/:num` | Fetch/Generate daily content (triggers RL & Content generation) |
| `POST` | `/api/plan/:id/complete-day` | Complete day, award XP, update RL state |
| `POST` | `/api/ai-tutor/chat` | Chat with Aura (includes auto-plan creation detection) |
| `GET` | `/api/admin/dashboard` | System health, API usage, and user metrics (Admin only) |

---

## 📁 Project Structure
```text
AI Edu/
├── client/                # React Vite Frontend (Connects to Port 8000)
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Dashboard, Lesson, Admin views
│   │   └── api.ts         # Centralized API client pointing to Python backend
├── backend/               # Primary Python FastAPI Backend
│   ├── agents/            # RL Agent, Content Style, Planner, Groq, YouTube
│   ├── routes/            # Auth, Plans, AI Tutor, and Admin endpoints
│   ├── main.py            # FastAPI Entry Point
│   ├── models.py          # SQLAlchemy Models (Matches Prisma schema)
│   └── database.py        # SQLite Engine & Migrations
├── server/                # Legacy Node.js Express Backend (Reference)
└── ...docs                # Documentation & Assets
```

---

## 📄 License & Credits
Built with ❤️ by the Elevare Team. Powered by **Groq** and **FastAPI**.
- Icons: [Lucide](https://lucide.dev/)
- Animations: [Framer Motion](https://www.framer.com/motion/)
- Design: Modern Glassmorphism & Minimalist tokens.

---
*"Elevare: Elevating education through individual intelligence."* 🚀
