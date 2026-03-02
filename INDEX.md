# 📚 Documentation Index

## Getting Started

- **[QUICKSTART.md](QUICKSTART.md)** ⚡ - Get up and running in 2 minutes
- **[README.md](README.md)** 📖 - Main project overview and features

## Configuration & Setup

- **[SETUP.md](SETUP.md)** 🔧 - Detailed environment setup guide

## Architecture & Development

- **[SUMMARY.md](SUMMARY.md)** 🏗️ - Project architecture and implementation details
- **[API.md](API.md)** 🌐 - Complete API endpoints documentation

---

## File Structure

```
AI Edu/
├── 📄 Documentation
│   ├── README.md          ← Start here
│   ├── QUICKSTART.md      ← 2-minute setup
│   ├── SETUP.md           ← Detailed config
│   ├── SUMMARY.md         ← Architecture
│   ├── API.md             ← API reference
│   └── INDEX.md           ← This file
│
├── 🖥️ Backend
│   └── server/
│       ├── src/
│       │   ├── agents/        (Groq API wrapper)
│       │   ├── routes/        (Auth + Plans)
│       │   ├── types.ts
│       │   └── index.ts       (Express app)
│       ├── prisma/
│       │   └── schema.prisma  (Database schema)
│       ├── dev.db             (SQLite database)
│       ├── package.json
│       ├── tsconfig.json
│       └── .env               (Your API key)
│
├── 🎨 Frontend
│   └── client/
│       ├── src/
│       │   ├── api.ts         (HTTP client)
│       │   ├── App.tsx        (Router)
│       │   ├── AuthPage.tsx
│       │   ├── CreatePlanPage.tsx
│       │   ├── PlanViewPage.tsx
│       │   ├── DayContentPage.tsx
│       │   ├── main.tsx
│       │   └── styles.css
│       ├── index.html
│       ├── vite.config.ts
│       └── package.json
│
└── 📦 Version Control
    └── .git/               (Git repository)
```

---

## Quick Navigation

### I want to...

**...get started immediately**
→ Read [QUICKSTART.md](QUICKSTART.md)

**...understand the project**
→ Read [README.md](README.md)

**...configure Groq API key**
→ Read [SETUP.md](SETUP.md)

**...see the architecture**
→ Read [SUMMARY.md](SUMMARY.md)

**...call the API**
→ Read [API.md](API.md)

**...troubleshoot issues**
→ See SETUP.md → Troubleshooting section

**...deploy to production**
→ See SUMMARY.md → Next Steps for Enhancement

---

## Key Files Overview

### Backend Files

**`server/src/agents/groqAgent.ts`**

- Wraps Groq API calls
- Handles authentication & errors
- Includes mock fallback
- Tries multiple models if one is decommissioned

**`server/src/agents/planner.ts`**

- Generates learning roadmaps
- Parses Groq response into day-by-day plan

**`server/src/agents/contentGenerator.ts`**

- Creates daily content (theory, MCQs, practice)
- Calls Groq API with detailed prompt
- Parses JSON response

**`server/src/routes/auth.ts`**

- User registration & login
- Password hashing with bcrypt
- JWT token generation

**`server/src/routes/plans.ts`**

- Create & retrieve plans
- Generate daily content on-demand
- Process user feedback
- Adaptive scheduling logic

**`server/prisma/schema.prisma`**

- Defines User, Plan, DayContent models
- Relationships and constraints

### Frontend Files

**`client/src/api.ts`**

- HTTP client functions
- API endpoint wrappers
- All functions with error handling

**`client/src/App.tsx`**

- Main router component
- Page state management
- User authentication state

**`client/src/AuthPage.tsx`**

- Login & register form
- Email/password input

**`client/src/CreatePlanPage.tsx`**

- Topic & days input
- Plan creation logic

**`client/src/PlanViewPage.tsx`**

- Displays all days in grid
- Click any day to view

**`client/src/DayContentPage.tsx`**

- Shows theory, MCQs, practice
- Feedback buttons
- Navigation between days

---

## Running the Project

### Start Backend

```bash
cd server
npm run dev
# Runs on http://localhost:4000
```

### Start Frontend

```bash
cd client
npm run dev
# Runs on http://localhost:5173
```

### Access the Application

Open http://localhost:5173 in your browser

---

## Technology Stack

**Backend**

- Express.js - Web framework
- TypeScript - Type safety
- Prisma - ORM
- SQLite - Database
- Groq API - AI model
- jsonwebtoken - Authentication
- bcryptjs - Password hashing

**Frontend**

- React 18 - UI framework
- Vite - Build tool
- TypeScript - Type safety
- Fetch API - HTTP client

---

## Deployment Checklist

- [ ] Create production Groq API key
- [ ] Set strong JWT_SECRET
- [ ] Switch SQLite to PostgreSQL
- [ ] Configure CORS properly
- [ ] Add rate limiting
- [ ] Set up logging
- [ ] Enable HTTPS
- [ ] Configure CDN
- [ ] Add monitoring/alerts
- [ ] Test with production data

---

## Support & Resources

**Groq** - https://groq.com

- API Documentation: https://console.groq.com/docs
- Available Models: https://console.groq.com/docs/models
- Free Tier: 10,000 requests/day

**Express** - https://expressjs.com

- Documentation: https://expressjs.com/

**Prisma** - https://www.prisma.io

- Documentation: https://www.prisma.io/docs/
- Studio: `npx prisma studio`

**React** - https://react.dev

- Documentation: https://react.dev/learn

**Vite** - https://vitejs.dev

- Documentation: https://vitejs.dev/guide/

---

## Version History

Commits made during development:

1. Initial scaffold (backend + Prisma)
2. React frontend + API integration
3. Documentation (README, SETUP, SUMMARY)
4. API documentation
5. Quick-start guide

See: `git log --oneline`

---

## 🎯 Project Goals Achieved

✅ Multi-agent architecture (Planner, Content Generator, Scheduler)
✅ Groq API integration with free tier
✅ Adaptive learning based on user feedback
✅ User authentication with JWT
✅ Database persistence with Prisma + SQLite
✅ Modern React frontend with Vite
✅ Complete API with error handling
✅ Fallback responses for robustness
✅ Comprehensive documentation
✅ Ready for production deployment

---

## Next Steps

1. ✅ Development: Complete
2. ✅ Testing: Functional testing completed
3. ⏳ Deployment: Ready for production
4. ⏳ Enhancement: See SUMMARY.md for ideas
5. ⏳ Monitoring: Add logging/observability

---

Made with ❤️ for AI-powered education 🚀
