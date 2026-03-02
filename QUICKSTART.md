# Quick Start Guide

## 🚀 Get Started in 2 Minutes

### Prerequisites

- Node.js 18+
- npm or yarn
- Groq API key (free at https://console.groq.com)

### Step 1: Configure Environment

```bash
cd server
cp .env.example .env
# Edit .env and add your GROQ_API_KEY
```

### Step 2: Start Backend

```bash
cd server
npm install  # Only first time
npm run dev
# Server runs on http://localhost:4000
```

### Step 3: Start Frontend

In a new terminal:

```bash
cd client
npm install  # Only first time
npm run dev
# Frontend runs on http://localhost:5173
```

### Step 4: Open in Browser

Open http://localhost:5173 and you're good to go!

---

## 🎯 First-Time User Flow

### 1. Register

- Click "Register"
- Enter email, name, password
- Click "Register"

### 2. Create a Learning Plan

- Enter topic: "Python Basics"
- Enter days: "7"
- Click "Create Plan"
- Wait 2-3 seconds for AI to generate roadmap

### 3. View Your Roadmap

- See all 7 days in a grid
- Click any day to start learning

### 4. Learn Day 1

- Read the theoretical explanation
- Review the 5 MCQs
- Read practice problems
- Click relevant links for more resources

### 5. Provide Feedback

- Click "I learned well" or "I struggled"
- Move to next day

### 6. Adaptive Schedule Demo

- Go back to any day
- Click "I struggled"
- System adds an extra practice day!
- View updated plan to see changes

---

## 🧪 Test Cases

### Test 1: Full Learning Journey (5 min)

1. Register → Create Python Plan (3 days) → Day 1 → "I learned well"
2. Day 2 → "I struggled" → Check plan (now 4 days!) → Day 3 → Done

### Test 2: Multiple Users

1. Register user1, create Plan A
2. Register user2, create Plan B
3. Login as user1, see only Plan A
4. Login as user2, see only Plan B
5. ✓ Users are isolated

### Test 3: Content Generation

1. Create plan on Python
2. View Day 1 (takes 1-2 sec to generate)
3. View Day 2 (instantly - cached)
4. Verify content has: theory, MCQs, practice, links

### Test 4: Adaptive Scheduling

1. Create 3-day plan
2. Day 1 → "I struggled" (adds Day 4)
3. Day 2 → "I learned well" (no change)
4. Day 2 → "I struggled" (adds Day 5)
5. View plan: should now have 5+ days

### Test 5: Backend API

```bash
# Test with curl
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"test","name":"Test"}'

curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"test"}'
# Copy token and use below

curl -X POST http://localhost:4000/api/plan \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"topic":"React","days":5}'
```

---

## 📱 UI Pages

### AuthPage

- Email input
- Password input
- Name input (register only)
- Toggle between Register/Login
- Error messages

### CreatePlanPage

- Topic input (e.g., "Machine Learning")
- Days slider (1-90)
- Create button (disabled if topic empty)
- Loading state

### PlanViewPage

- Grid of day buttons
- Day number + title on each button
- Click to view content
- Clickable at any time to revisit days

### DayContentPage

- Day number indicator (e.g., "Day 2 of 5")
- Theory section
- MCQ section (with detailed questions)
- Practice problems
- Resource links
- Feedback section (orange highlight)
- Navigation buttons (Back, Next)

---

## 🔧 Configuration

### Environment Variables

Required:

```
GROQ_API_KEY=gsk_...
JWT_SECRET=anything_secure
DATABASE_URL=file:./dev.db
```

Optional:

```
PORT=4000                                  # Server port
GROQ_MODEL=llama-3.2-90b-vision-preview  # Override model
```

### Database Reset

```bash
cd server
npx prisma migrate reset
npx prisma db push
```

### Change Server Port

Edit `server/src/index.ts`:

```typescript
const PORT = process.env.PORT || 5000; // Changed from 4000
```

---

## 📊 Features Overview

| Feature              | Status | Details                                |
| -------------------- | ------ | -------------------------------------- |
| User Registration    | ✅     | Email/password with bcrypt hashing     |
| User Login           | ✅     | JWT tokens, 30-day expiry              |
| Create Learning Plan | ✅     | AI generates roadmap via Groq          |
| View Roadmap         | ✅     | Grid layout, click any day             |
| View Daily Content   | ✅     | Theory, MCQs, practice, links          |
| Adaptive Scheduling  | ✅     | Adds practice days when user struggles |
| Content Caching      | ✅     | Cache in DB after generation           |
| Data Persistence     | ✅     | SQLite with Prisma                     |
| Multi-User Support   | ✅     | JWT-based user isolation               |
| Groq API Fallback    | ✅     | Mock responses if API fails            |
| Mobile Responsive    | ⚠️     | Partial (can improve)                  |
| Dark Mode            | ❌     | Not implemented                        |
| Export PDF           | ❌     | Not implemented                        |
| Progress Tracking    | ❌     | Not implemented                        |
| Streak Gamification  | ❌     | Not implemented                        |

---

## 🐛 Troubleshooting

### Frontend can't connect to backend

```bash
# Check backend is running
curl http://localhost:4000/api/auth/login
# Should get 401 (which is expected without credentials)
```

### Groq API returns 400 error

- Check `GROQ_API_KEY` is correct and not expired
- Check model is available (system tries multiple fallbacks)
- System automatically uses mock responses on failure

### Database locked error

```bash
cd server
rm dev.db
npx prisma db push
# Restart server
```

### Port already in use

```bash
# On Windows
netstat -ano | findstr :4000
taskkill /PID {PID} /F

# On macOS/Linux
lsof -ti:4000 | xargs kill -9
```

### JWT token expired

- Token validity: 30 days
- Login again to get new token
- Token stored in localStorage

---

## 📈 Next Features to Add

1. **Progress Tracking**
   - Days completed vs total
   - Time spent per day
   - Questions answered correctly

2. **Social Features**
   - Share progress
   - Leaderboard
   - Follow other learners

3. **Content Enhancements**
   - Code snippets with syntax highlighting
   - Video embeds
   - Quiz with instant feedback
   - Interactive exercises

4. **Admin Dashboard**
   - User statistics
   - Content quality feedback
   - Groq API usage monitoring

5. **Mobile App**
   - React Native version
   - Offline learning
   - Push notifications

---

## 🤝 Contributing

To contribute to this project:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

## 📞 Support

### Questions?

- Check [README.md](README.md) for overview
- Check [API.md](API.md) for API details
- Check [SETUP.md](SETUP.md) for configuration
- Check [SUMMARY.md](SUMMARY.md) for architecture

### Issues?

- Review server logs: `npm run dev` output
- Check browser console: F12 → Console tab
- Test API endpoints with curl
- View database with: `npx prisma studio`

---

## 🎓 Learning Resources

- **Groq API**: https://console.groq.com/docs
- **React**: https://react.dev
- **Express**: https://expressjs.com
- **Prisma**: https://www.prisma.io/docs
- **Vite**: https://vitejs.dev/guide

---

## 📝 License

MIT License - Feel free to use and modify!

---

## 🌟 Happy Learning!

Your AI-powered adaptive learning system is ready. Start creating plans, go through the content, and watch the schedule adapt to your learning pace!

**Pro tip**: Create multiple plans on different topics to really test the adaptive scheduling logic. 🚀
