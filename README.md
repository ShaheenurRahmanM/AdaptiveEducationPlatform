# AI Edu — Multi-Agent Adaptive Learning Platform

An AI-powered education platform that creates personalized learning roadmaps and adapts to your learning pace using Groq's free AI API. Multi-agent architecture: one agent generates roadmaps, another creates daily content, and a third adapts the schedule based on your feedback.

## Features

- **Smart Roadmap Generation**: AI creates a customized learning path based on your topic and available days
- **Daily Content Generation**: Theory, MCQs, practice problems, and curated YouTube/LeetCode links for each day
- **Adaptive Learning**: If you struggle with a topic, an extra practice day is inserted into your schedule
- **Multi-Agent Architecture**: Uses Groq API for planner, content, and scheduler agents
- **User Authentication**: Email/password registration and JWT-based login
- **Persistent Storage**: SQLite database with Prisma ORM
- **Modern UI**: React + Vite + TypeScript frontend

## Quick Start

### Prerequisites
- Node.js 18+
- Groq API key (free at https://console.groq.com)

### Backend Setup

```bash
cd server
npm install
npx prisma generate
npx prisma db push
```

Create `.env` file (copy from `.env.example`):
```
DATABASE_URL="file:./dev.db"
GROQ_API_KEY="your_groq_api_key_here"
JWT_SECRET="your_jwt_secret_here"
```

Run server:
```bash
npm run dev
# Server runs on http://localhost:4000
```

### Frontend Setup

```bash
cd client
npm install
npm run dev
# Frontend runs on http://localhost:5173
```

## Usage

1. Open http://localhost:5173
2. Register or login with email/password
3. Enter a topic (e.g., "React.js") and number of days (e.g., 5)
4. View your personalized learning roadmap
5. Go through each day's content (theory, MCQs, practice)
6. Provide feedback: "I learned well" or "I struggled" for adaptive scheduling

## Project Structure

```
.
├── server/
│   ├── src/
│   │   ├── agents/
│   │   │   ├── groqAgent.ts       # Groq API wrapper
│   │   │   ├── planner.ts         # Roadmap generation agent
│   │   │   └── contentGenerator.ts # Daily content agent
│   │   ├── routes/
│   │   │   ├── auth.ts            # Registration & login
│   │   │   └── plans.ts           # Plan & schedule management
│   │   └── index.ts               # Express app entry
│   ├── prisma/
│   │   └── schema.prisma          # DB schema
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api.ts                 # API client
│   │   ├── App.tsx                # Main app router
│   │   ├── AuthPage.tsx           # Login/Register
│   │   ├── CreatePlanPage.tsx     # Plan creation
│   │   ├── PlanViewPage.tsx       # Roadmap view
│   │   ├── DayContentPage.tsx     # Daily learning
│   │   └── styles.css
│   └── package.json
└── README.md
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get JWT token

### Plans
- `POST /api/plan` - Create a new learning plan
- `GET /api/plan/:planId` - Get plan details and all day titles
- `GET /api/plan/:planId/day/:dayNumber` - Get content for a specific day (generates if not cached)
- `POST /api/plan/:planId/feedback` - Submit learning feedback (triggers adaptive scheduling)

## How Groq Agents Work

### 1. Planner Agent
Generates a day-by-day learning roadmap. When you create a plan:
```
Input: Topic="React", Days=5
Output: 
  Day 1: Introduction to React and JSX
  Day 2: Components and Props
  ...
```

### 2. Content Generator Agent
Creates rich daily content whenever you view a day:
```
Output includes:
  - Theoretical explanation
  - 5 Multiple Choice Questions with answers
  - 3 Practice problems
  - Links to YouTube tutorials & LeetCode/GFG problems
```

### 3. Adaptive Scheduler (Backend Logic)
When you submit feedback:
- "I learned well" → move to next day
- "I struggled" → insert extra practice day after current day

## Configuration

Environment variables in `server/.env`:
- `GROQ_API_KEY` - Your Groq API key
- `GROQ_MODEL` - Override default model (optional)
- `JWT_SECRET` - Secret for JWT signing
- `DATABASE_URL` - SQLite file path
- `PORT` - Server port (default: 4000)

## Fallback & Mock Responses

If Groq API is unavailable or rate-limited, the system falls back to mock responses so the platform remains functional for testing and demos.

## Build for Production

**Server:**
```bash
cd server
npm run build
npm start
```

**Client:**
```bash
cd client
npm run build
# Deploy dist/ folder
```

## Licenses & Credits

- Groq API: https://groq.com
- Vite: https://vitejs.dev
- Prisma: https://www.prisma.io
- Express: https://expressjs.com

---

Made with ❤️ for lifelong learners 🚀
