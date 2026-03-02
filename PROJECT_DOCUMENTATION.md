# 🎓 ELEVARE AI - Project Documentation

**Complete Guide to the Project Workflow, Tech Stack, and Architecture**

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Architecture](#architecture)
4. [Directory Structure](#directory-structure)
5. [Features](#features)
6. [Workflow & User Journey](#workflow--user-journey)
7. [API Endpoints](#api-endpoints)
8. [Database Schema](#database-schema)
9. [How Components Work](#how-components-work)
10. [Setup & Running](#setup--running)
11. [Key Technologies Explained](#key-technologies-explained)
12. [Future Enhancements](#future-enhancements)

---

## 🎯 Project Overview

**ELEVARE AI** is a personalized micro-learning platform powered by artificial intelligence. It uses Groq and OpenAI APIs to generate customized learning pathways, daily content, and real-time tutoring assistance.

### Core Purpose

- **Generate personalized learning plans** based on any topic
- **Create daily micro-content** (theory, MCQs, practice problems, resources)
- **Provide AI tutoring** through an interactive chatbot
- **Track progress** and adapt learning paths

### Target Users

- Students learning new topics
- Professionals upskilling
- Learners seeking personalized education paths

---

## 🛠️ Tech Stack

### **Frontend (Client)**

| Technology     | Version | Purpose                 |
| -------------- | ------- | ----------------------- |
| **React**      | ^18.2.0 | UI framework            |
| **TypeScript** | ^5.0.0  | Type safety             |
| **Vite**       | ^5.0.0  | Build tool & dev server |
| **React DOM**  | ^18.2.0 | DOM rendering           |

**Styling:** Pure CSS + Inline styles (CSS-in-JS)

### **Backend (Server)**

| Technology     | Version | Purpose                   |
| -------------- | ------- | ------------------------- |
| **Node.js**    | Latest  | Runtime                   |
| **Express.js** | ^4.18.2 | REST API framework        |
| **TypeScript** | ^5.0.0  | Type safety               |
| **Prisma**     | ^4.0.0  | ORM & database management |
| **PostgreSQL** | Latest  | Primary database          |
| **JWT**        | ^9.0.0  | Authentication tokens     |
| **bcryptjs**   | ^2.4.3  | Password hashing          |
| **CORS**       | ^2.8.5  | Cross-origin requests     |
| **node-fetch** | ^2.6.7  | HTTP client for API calls |

### **External APIs**

| Service        | Purpose                                              |
| -------------- | ---------------------------------------------------- |
| **Groq API**   | Primary LLM for content generation (faster, cheaper) |
| **OpenAI API** | Fallback LLM for content generation                  |

### **Development Tools**

| Tool            | Purpose                           |
| --------------- | --------------------------------- |
| **ts-node-dev** | Hot-reload TypeScript development |
| **dotenv**      | Environment variable management   |

---

## 🏗️ Architecture

### **High-Level Architecture**

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT (Vite + React)                 │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Pages: Auth, Dashboard, CreatePlan, PlanView, Day,  │   │
│  │        AITutor, Navbar                               │   │
│  └──────────────────────────────────────────────────────┘   │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP/REST API
                     ↓
┌─────────────────────────────────────────────────────────────┐
│              SERVER (Express + TypeScript)                  │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Routes:                                              │   │
│  │  - /api/auth (login, register)                      │   │
│  │  - /api/plan (create, list, get, update, delete)   │   │
│  │  - /api/ai-tutor (chat with AI)                     │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Agents (AI Integration):                             │   │
│  │  - groqAgent: Calls Groq/OpenAI LLMs                │   │
│  │  - planner: Generates learning roadmaps             │   │
│  │  - contentGenerator: Creates daily content           │   │
│  └──────────────────────────────────────────────────────┘   │
└────────────────────┬────────────────────────────────────────┘
                     │ Query/ORM
                     ↓
┌─────────────────────────────────────────────────────────────┐
│         DATABASE (PostgreSQL + Prisma ORM)                  │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Tables:                                              │   │
│  │  - User (id, email, password, name)                 │   │
│  │  - Plan (id, userId, topic, days, createdAt)       │   │
│  │  - DayContent (id, planId, dayNumber, content)      │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### **Data Flow**

```
1. USER REGISTRATION/LOGIN
   Client → AuthPage → API (/auth/login) → Server validates & returns JWT + userName
   → localStorage stores token + userName → Navbar displays name

2. CREATE LEARNING PLAN
   User enters topic + days → CreatePlanPage → API (/plan POST)
   → Server calls planner agent (Groq) → Generates roadmap
   → Creates Plan + DayContent records → Returns planId
   → Redirects to PlanViewPage

3. VIEW PLAN & DAYS
   User sees all days in grid → Clicks day → API (/plan/{id}/day/{dayNumber})
   → Server checks if content is generated; if not, calls contentGenerator (Groq)
   → Returns theory, MCQs, practice, links → Displays in DayContentPage

4. AI TUTOR INTERACTION
   User types message → AITutorPage → API (/ai-tutor POST)
   → Server calls groqAgent with message
   → Returns AI response → Displayed in chat

5. PROGRESS TRACKING
   Frontend calculates progress: (days_with_content / total_days) * 100
   User gives feedback → Server adds extra practice days if needed
```

---

## 📁 Directory Structure

```
AI Edu/
├── client/                          # React Frontend
│   ├── src/
│   │   ├── App.tsx                 # Main app, routing, navbar
│   │   ├── AuthPage.tsx            # Login/Register
│   │   ├── Dashboard.tsx           # All user's plans
│   │   ├── CreatePlanPage.tsx      # Create new learning plan
│   │   ├── PlanViewPage.tsx        # View plan with all days
│   │   ├── DayContentPage.tsx      # Single day content (theory, MCQ, practice)
│   │   ├── AITutorPage.tsx         # AI chat interface
│   │   ├── api.ts                  # API client functions
│   │   ├── main.tsx                # React entry point
│   │   └── styles.css              # Global styles
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── server/                          # Express Backend
│   ├── src/
│   │   ├── index.ts                # Server setup, port, routes mounting
│   │   ├── types.ts                # TypeScript interfaces
│   │   ├── agents/
│   │   │   ├── groqAgent.ts        # LLM API calls (Groq/OpenAI fallback)
│   │   │   ├── planner.ts          # Generate learning roadmaps
│   │   │   └── contentGenerator.ts # Generate daily content
│   │   └── routes/
│   │       ├── auth.ts             # /api/auth endpoints
│   │       ├── plans.ts            # /api/plan endpoints
│   │       └── aiTutor.ts          # /api/ai-tutor endpoints
│   ├── prisma/
│   │   └── schema.prisma           # Database schema
│   ├── package.json
│   ├── tsconfig.json
│   └── .env                        # Environment variables
│
└── Documentation files (README, etc.)
```

---

## ✨ Features

### **1. User Authentication**

- ✅ Email/password registration
- ✅ Email/password login
- ✅ JWT token-based authentication
- ✅ Secure password hashing (bcryptjs)
- ✅ User name stored and displayed in navbar

### **2. Learning Plan Management**

- ✅ Create custom learning plan (topic + duration in days)
- ✅ AI-powered roadmap generation using Groq
- ✅ View all user's plans in dashboard
- ✅ Update and delete plans
- ✅ View plan progress with visual progress bar

### **3. Daily Content Generation**

- ✅ Theory/concepts explanation
- ✅ Multiple-choice questions with instant feedback
- ✅ Practice problems
- ✅ Resource links (YouTube, GeeksforGeeks, etc.)
- ✅ On-demand generation (lazy loading)
- ✅ Time tracking for each day

### **4. AI Tutor Chatbot**

- ✅ Real-time chat interface
- ✅ Groq/OpenAI powered responses
- ✅ Context-aware learning assistance
- ✅ Beautiful chat UI with animations

### **5. Progress Tracking**

- ✅ Day-by-day completion tracking
- ✅ Visual progress bar
- ✅ Adaptive learning (extra days added for struggling topics)
- ✅ User feedback on difficulty

### **6. Responsive Design**

- ✅ Mobile-friendly UI
- ✅ Gradient backgrounds and modern styling
- ✅ Smooth transitions and animations
- ✅ Accessible buttons and forms

---

## 🔄 Workflow & User Journey

### **Step 1: Authentication**

```
User → Opens app → AuthPage
→ Chooses Register or Login
→ Enters email, password (and name for register)
→ JWT token received → Stored in localStorage
→ Redirected to Dashboard
→ User name displayed in navbar
```

### **Step 2: Create Learning Plan**

```
Click "Create Plan" → CreatePlanPage
→ Enter topic (e.g., "React Hooks")
→ Select number of days (7, 14, 30, custom)
→ Click "Generate Plan"
→ Server calls Groq API → planner agent
→ Receives day-by-day roadmap
→ Plan + DayContent records created in DB
→ Redirected to PlanViewPage
```

### **Step 3: View Plan**

```
PlanViewPage shows:
- Plan title and description
- All days in grid layout
- Progress bar (0% initially)
- Tags: "Day X of Y", "Advanced", "Extra Practice"
→ Can filter by: All, Remaining, Practice
```

### **Step 4: Study Daily Content**

```
Click a day → DayContentPage
→ Sticky header with day number, progress, time spent
→ Left column: Theory + Resource links
→ Right column: MCQs + Practice problems
→ Answer MCQs → Get instant feedback (✅/❌)
→ View full theory and practice problems
→ Time tracker counts study time
→ "Struggled?" feedback button
  → If yes: Server adds extra practice day
  → If no: Unlock next day
→ Progress bar updates
→ Can go back or next
```

### **Step 5: Use AI Tutor (Anytime)**

```
Click "AI Tutor" in navbar → AITutorPage
→ Beautiful chat interface
→ Type any question (concept explanation, practice tips, etc.)
→ AI responds using Groq/OpenAI
→ Full conversation history in chat
→ Can ask follow-up questions
```

### **Step 6: Dashboard Overview**

```
Click "Dashboard" → Dashboard
→ Shows all your created plans
→ Each plan card displays:
  - Topic name
  - Total days
  - Progress percentage
  - Last updated
→ Quick actions: View, Delete
→ Can create new plan from here
```

---

## 📡 API Endpoints

### **Authentication Endpoints**

| Method | Endpoint             | Body                      | Response               | Auth |
| ------ | -------------------- | ------------------------- | ---------------------- | ---- |
| POST   | `/api/auth/register` | `{email, password, name}` | `{id, email, token}`   | ❌   |
| POST   | `/api/auth/login`    | `{email, password}`       | `{token, name, email}` | ❌   |

### **Plan Management Endpoints**

| Method | Endpoint            | Body              | Response                           | Auth |
| ------ | ------------------- | ----------------- | ---------------------------------- | ---- |
| POST   | `/api/plan`         | `{topic, days}`   | `{planId}`                         | ✅   |
| GET    | `/api/plan`         | -                 | `[{id, topic, days, dayContents}]` | ✅   |
| GET    | `/api/plan/:planId` | -                 | `{id, topic, days, dayContents}`   | ✅   |
| PUT    | `/api/plan/:planId` | `{topic?, days?}` | `{...updated plan}`                | ✅   |
| DELETE | `/api/plan/:planId` | -                 | `{ok: true}`                       | ✅   |

### **Day Content Endpoints**

| Method | Endpoint                           | Body                           | Response                                           | Auth |
| ------ | ---------------------------------- | ------------------------------ | -------------------------------------------------- | ---- |
| GET    | `/api/plan/:planId/day/:dayNumber` | -                              | `{dayNumber, title, theory, mcq, practice, links}` | ✅   |
| POST   | `/api/plan/:planId/feedback`       | `{dayNumber, struggled: bool}` | `{created?}` or `{ok:true}`                        | ✅   |

### **AI Tutor Endpoints**

| Method | Endpoint        | Body        | Response  | Auth |
| ------ | --------------- | ----------- | --------- | ---- |
| POST   | `/api/ai-tutor` | `{message}` | `{reply}` | ✅   |

---

## 💾 Database Schema

### **User Table**

```prisma
model User {
  id        Int     @id @default(autoincrement())
  email     String  @unique
  password  String
  name      String?
  plans     Plan[]
  createdAt DateTime @default(now())
}
```

### **Plan Table**

```prisma
model Plan {
  id          Int     @id @default(autoincrement())
  userId      Int
  user        User    @relation(fields: [userId], references: [id])
  topic       String
  days        Int
  dayContents DayContent[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

### **DayContent Table**

```prisma
model DayContent {
  id        Int     @id @default(autoincrement())
  planId    Int
  plan      Plan    @relation(fields: [planId], references: [id], onDelete: Cascade)
  dayNumber Int
  title     String
  theory    String  (can be empty initially)
  mcq       String  (JSON array as string)
  practice  String  (JSON array as string)
  links     String  (JSON array as string)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

---

## 🔧 How Components Work

### **1. groqAgent.ts**

Handles all LLM API calls with fallback logic:

```
1. Try Groq API with multiple models (llama-3.3-70b, llama-3.1-8b, gemma2-9b)
2. If all Groq models fail → Try OpenAI (gpt-3.5-turbo)
3. If both fail → Return mock response (development mode)
```

### **2. planner.ts**

Generates learning roadmap:

```
Input: topic, days
Output: [{day: 1, title: "..."}, {day: 2, title: "..."}, ...]
Uses Groq to structure day-by-day learning path
```

### **3. contentGenerator.ts**

Creates daily content:

```
Input: topic, day title, day number
Output: {
  theory: "explanation text",
  mcq: [{question, options[], answer}],
  practice: [{title, description}],
  links: [{label, url}]
}
```

### **4. App.tsx (Main App)**

- Handles page routing (auth → create → plan → day)
- Manages authentication state
- Displays navbar with user name
- Persists last visited page in localStorage
- On refresh: restores user to last page (or dashboard if logged in)

### **5. AuthPage.tsx**

- Login/Register toggle
- Form validation
- Calls register() or login() API
- Stores token + userName in localStorage
- Passes token to App via onLogin callback

### **6. Dashboard.tsx**

- Fetches all user's plans
- Displays plan cards with progress
- Allows delete plan
- Quick filter by status
- "Create New Plan" button

### **7. CreatePlanPage.tsx**

- Topic input
- Days selector
- Calls createPlan() API
- Shows loading state while AI generates
- Redirects to PlanViewPage on success

### **8. PlanViewPage.tsx**

- Shows all days in grid
- Dynamic progress calculation (based on content generated)
- Filter buttons (All, Remaining, Practice)
- Clicking day → switches to DayContentPage

### **9. DayContentPage.tsx**

- Two-column layout:
  - Left: Theory + Resource links
  - Right: MCQs + Practice problems
- Inter active MCQ with instant feedback
- Time tracker
- "Next" and "Back" buttons
- Difficulty feedback (Struggled?)

### **10. AITutorPage.tsx**

- Chat interface with message history
- Input field + Send button
- Calls aiTutorChat() API
- Displays responses from Groq/OpenAI
- Smooth animations

### **11. api.ts**

- Auto-detects API base URL using runtime probing
- Tries candidate URLs (env var, origin-based, localhost:4000-4010)
- Caches resolved URL in `API_BASE`
- All functions use Bearer token for auth

---

## 🚀 Setup & Running

### **Prerequisites**

```bash
Node.js 18+
PostgreSQL (or use a cloud PostgreSQL instance)
Groq API key (from console.groq.com)
OpenAI API key (optional, for fallback)
```

### **1. Clone & Install**

```bash
cd server
npm install

cd ../client
npm install
```

### **2. Setup Environment Variables**

Create `server/.env`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/elevare_db"
JWT_SECRET="your-secret-key"
GROQ_API_KEY="your-groq-api-key"
OPENAI_API_KEY="your-openai-api-key"  # optional
PORT=4000
NODE_ENV=development
```

### **3. Setup Database**

```bash
cd server
npx prisma migrate dev --name init
```

### **4. Run Development Servers**

```bash
# Terminal 1 - Backend
cd server
npm run dev
# Runs on http://localhost:4000

# Terminal 2 - Frontend
cd client
npm run dev
# Runs on http://localhost:5173
```

### **5. Build for Production**

```bash
# Client
cd client
npm run build
# Creates client/dist

# Server
cd server
npm run build
# Creates server/dist
```

---

## 🧠 Key Technologies Explained

### **Groq API**

- ⚡ **Speed**: 2-10x faster than OpenAI
- 💰 **Cost**: 80-90% cheaper than OpenAI
- 📊 **Models**: llama-3.3-70b, llama-3.1-8b, gemma2-9b
- 📌 **Use**: Content generation, roadmap planning, tutoring

### **Prisma ORM**

- 🔒 Type-safe database access
- 🔄 Auto-migrations with schema first approach
- 📝 Simple, readable query syntax
- 🚀 Built-in relation management

### **JWT Authentication**

- 🔐 Stateless token-based auth
- ⏱️ Tokens expire in 30 days
- 🔑 Verified on every protected request
- 💾 No session storage needed

### **Vite**

- ⚡ Lightning-fast hot module replacement
- 📦 Tree-shaking and code splitting
- 🎯 Optimized build process
- 🔧 Native ES6 module support

### **React**

- 🎨 Component-based UI
- ⚛️ Hooks for state management
- 🔄 Virtual DOM for performance
- 📱 Responsive design capable

---

## 🎯 Future Enhancements

### **Phase 2: Advanced Features**

- [ ] Video content integration
- [ ] Gamification (badges, streaks, leaderboards)
- [ ] Discussion forums/community
- [ ] Progress analytics dashboard
- [ ] Mobile app (React Native)

### **Phase 3: AI Improvements**

- [ ] Personalized learning path adaptation
- [ ] Spaced repetition algorithm
- [ ] Voice input/output for tutor
- [ ] Real-time collaborative learning
- [ ] Multi-language support

### **Phase 4: Enterprise Features**

- [ ] Organization/team management
- [ ] Learning analytics for instructors
- [ ] Custom curriculum builder
- [ ] Certification system
- [ ] Integration with LMS platforms

### **Phase 5: Infrastructure**

- [ ] Caching (Redis) for performance
- [ ] Load balancing
- [ ] CDN for static assets
- [ ] Background job queue (Bull)
- [ ] Real-time notifications (WebSocket)

---

## 📊 Performance Metrics

| Metric             | Target  | Current      |
| ------------------ | ------- | ------------ |
| Page Load          | < 2s    | ~1.5s        |
| Content Generation | < 10s   | ~3-5s (Groq) |
| API Response       | < 500ms | ~200-400ms   |
| Chat Response      | < 3s    | ~2-4s (Groq) |
| DB Queries         | < 100ms | ~50-80ms     |

---

## 🔐 Security Features

✅ Password hashing (bcryptjs, 10 rounds)
✅ JWT token expiration (30 days)
✅ HTTPS ready
✅ CORS middleware configured
✅ Protected API routes (authMiddleware)
✅ SQL injection prevention (Prisma)
✅ XSS protection (React escapes by default)
✅ Environment variables for secrets

---

## 📞 Support & Troubleshooting

### **Common Issues**

**"API base not resolving"**
→ Ensure server running on port 4000 or check VITE_API_BASE env var

**"Database connection failed"**
→ Check DATABASE_URL in .env, ensure PostgreSQL is running

**"Groq API 401"**
→ Verify GROQ_API_KEY is valid at console.groq.com

**"Name not showing in navbar"**
→ Check localStorage has userName key after login

---

## 📄 License & Credits

**Built with ❤️ by Shaheenur Rahman**

Technologies: React, Node.js, Express, Prisma, Groq API, PostgreSQL

---

**Last Updated:** February 24, 2026
**Version:** 1.0.0
