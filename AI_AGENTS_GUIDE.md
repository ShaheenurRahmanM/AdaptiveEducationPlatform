# 🤖 Elevare - AI Agents Guide

This document explains all the AI agents in the Elevare - AI platform and how they work together to personalize your learning experience.

---

## 🏗️ Architecture Overview

The platform uses **three specialized AI agents** that work together to create a fully personalized learning experience:

```
User Input (Topic + Days)
       ↓
┌─────────────────────────────────────┐
│  1. PLANNER AGENT (Roadmap Gen)    │
│  ├─ Generates personalized roadmap │
│  ├─ Creates day-by-day titles      │
│  └─ Uses prompt-based AI to break  │
│     down topic into logical steps  │
└─────────────────────────────────────┘
       ↓
┌─────────────────────────────────────┐
│  2. CONTENT GENERATOR AGENT (On-    │
│     demand)                          │
│  ├─ Creates content when day viewed │
│  ├─ Generates theory sections       │
│  ├─ Creates MCQs with answers       │
│  ├─ Generates practice problems     │
│  └─ Provides learning resource      │
│     links                           │
└─────────────────────────────────────┘
       ↓
    User Learns
       ↓
┌─────────────────────────────────────┐
│  3. ADAPTIVE SCHEDULER AGENT        │
│  ├─ Listens to user feedback        │
│  ├─ If user struggled:              │
│  │  └─ Adds extra practice day      │
│  ├─ If user understood well:        │
│  │  └─ Continues normal schedule    │
│  └─ Adapts roadmap dynamically     │
└─────────────────────────────────────┘
```

---

## 🎯 Agent 1: Planner Agent (Roadmap Generator)

### Location

- **Backend File**: `server/src/agents/planner.ts`
- **Called From**: `server/src/routes/plans.ts` → POST `/plans` endpoint

### What It Does

The Planner Agent creates a personalized learning roadmap for any topic over a specified number of days.

### When It's Used

1. **User creates a new plan** with a topic and number of days
2. Example: Topic = "React.js", Days = 14

### How It Works

```typescript
generateRoadmap("React.js", 14);
// Generates AI prompt:
// "Create a 14-day learning roadmap for the topic: React.js.
//  For each day output a short title and 1-2 sentence objective..."
```

### Output

Returns an array of 14 days with:

- `day`: Day number (1-14)
- `title`: AI-generated title for that day
  - Example: "Introduction to JSX and Components"
  - Example: "State Management with Hooks"
  - Example: "Advanced Performance Optimization"

### Key Features

- ✅ Uses Groq API with fallback to mock responses
- ✅ Tries multiple LLM models for reliability
- ✅ Breaks complex topics into logical daily lessons
- ✅ Creates structured, progressive learning paths

### AI Engine

- **Primary API**: Groq (Free tier: 10k requests/day)
- **Models Used**:
  - `llama-3.2-90b-vision-preview` (Primary)
  - `llama-3.2-11b-vision-preview` (Fallback)
  - `llama-3.1-8b-instant` (Fallback)

---

## 📚 Agent 2: Content Generator Agent

### Location

- **Backend File**: `server/src/agents/contentGenerator.ts`
- **Called From**: `server/src/routes/plans.ts` → GET `/plans/{planId}/day/{dayNumber}` endpoint

### What It Does

Generates comprehensive daily learning content including theory, exercises, MCQs, and resource links.

### When It's Used

1. **User clicks on a day** in the roadmap
2. Content is generated **on-demand** (lazy loading for efficiency)
3. If already generated, returns cached content from database

### How It Works

```typescript
generateDayContent("React.js", "Introduction to JSX and Components", 1);
// Generates AI prompt:
// "Create content for day 1 of a course on React.js. Include:
//  1) Short theory section
//  2) 5 MCQs (with answers)
//  3) 3 practice problems
//  4) Links to YouTube and coding practice (LeetCode/GFG)"
```

### Output

Returns a JSON object with:

```json
{
  "title": "Introduction to JSX and Components",
  "theory": "JSX is a syntax extension to JavaScript. It lets you write HTML-like code in JavaScript...",
  "mcq": "[{q: 'What is JSX?', options: [...], answer: 'A'}, ...]",
  "practice": "[{problem: 'Create a button component', difficulty: 'easy'}, ...]",
  "links": "YouTube: [link] | LeetCode: [link] | freeCodeCamp: [link]"
}
```

### Key Features

- ✅ Generates 4 types of content per day:
  - **Theory**: Core concepts explained
  - **MCQs**: 5 multiple choice questions with answers
  - **Practice**: 3-5 hands-on problems
  - **Resources**: YouTube, LeetCode, GeeksforGeeks links
- ✅ On-demand generation (server doesn't generate all content upfront)
- ✅ Caches content in SQLite database
- ✅ JSON parsing with fallback for formatting issues

### AI Engine

- **Primary API**: Groq
- **Models**: Same as Planner Agent with fallback chain

---

## 🎛️ Agent 3: Adaptive Scheduler Agent

### Location

- **Backend File**: `server/src/routes/plans.ts` → POST `/plans/{planId}/feedback` endpoint
- **Logic**: Smart feedback-based scheduling

### What It Does

Listens to user feedback after each learning day and dynamically adjusts the learning schedule:

- **If user struggled** → Adds an extra practice day
- **If user learned well** → Continues planned schedule
- Creates personalized, adaptive learning paths

### When It's Used

**After user completes a day** and provides feedback:

1. User clicks either:
   - "🎉 I understood well & ready for next!"
   - "🤔 I struggled, need more practice"
2. Feedback is sent to backend
3. Adaptive agent decides: Add practice day or continue?

### How It Works

#### Case 1: User Struggled (struggled = true)

```typescript
POST /plans/1/feedback
{
  "dayNumber": 3,
  "struggled": true
}

// Adaptive Agent Logic:
// 1. Find original plan with 14 days
// 2. Calculate max day number = 14
// 3. Insert new practice day at position 15
// 4. Create: "Extra practice for day 3"
// 5. User now has 15 days instead of 14
```

#### Case 2: User Learned Well (struggled = false)

```typescript
POST /plans/1/feedback
{
  "dayNumber": 3,
  "struggled": false
}

// Adaptive Agent Logic:
// 1. Record that user completed day 3 successfully
// 2. Continue with planned schedule
// 3. No changes to roadmap
```

### Output

Returns updated plan with:

- New total days (if practice day added)
- Updated dayContents array
- New extra practice day in database

### Key Features

- ✅ **Real-time adaptation**: Roadmap changes based on performance
- ✅ **Unlimited practice days**: Can add multiple practice days
- ✅ **Personalized pacing**: Some users finish in 14 days, others in 20+
- ✅ **Zero latency**: Only database operations, no AI calls needed
- ✅ **Stateful learning**: Memories feedback from previous days

### Example Scenario

```
Original Plan: React.js in 14 days
│
├─ Day 1: Components ✓ (learned well)
├─ Day 2: Props ✓ (learned well)
├─ Day 3: State & Hooks ??? (struggled!)
│   └─ Adaptive Agent: "Let's add a practice day"
├─ Day 4: Extra Practice for Day 3 [NEW]
├─ Day 5: State & Hooks (retry) ✓ (learned well)
├─ Day 6-14: Continue original roadmap
│
Result: 15 days total (1 extra practice day added)
```

---

## 🔄 Data Flow Through Agents

### Flow 1: Plan Creation

```
1. User Input: Topic="Python", Days=7
       ↓
2. POST /plans
       ↓
3. Planner Agent generates roadmap
       ↓
4. Database: Create Plan + 7 DayContent entries
       ↓
5. Response: planId=1
```

### Flow 2: Daily Content Loading

```
1. User clicks "Day 3"
       ↓
2. GET /plans/1/day/3
       ↓
3. Check if content cached in DB
       ├─ If YES: Return cached content
       └─ If NO: Content Generator Agent creates it
       ↓
4. Save to database
       ↓
5. Return content to frontend
```

### Flow 3: Adaptive Scheduling

```
1. User completes Day 3
       ↓
2. Selects: "I struggled, need more practice"
       ↓
3. POST /plans/1/feedback with {dayNumber: 3, struggled: true}
       ↓
4. Adaptive Scheduler checks max day
       ↓
5. Creates Day 15: "Extra practice for day 3"
       ↓
6. User now sees 15 days instead of original 14
```

---

## 📊 Database Integration

### Table: Plan

```sql
CREATE TABLE "Plan" (
  id           Int     @id @default(autoincrement())
  userId       Int
  topic        String  -- "React.js"
  days         Int     -- 14 (original days, NOT updated)
  dayContents  DayContent[]
  user         User    @relation(fields: [userId], references: [id])
)
```

### Table: DayContent

```sql
CREATE TABLE "DayContent" (
  id        Int     @id @default(autoincrement())
  planId    Int
  dayNumber Int     -- Can be > original days (inserted by Adaptive Agent)
  title     String  -- "Extra practice for day 3"
  theory    String  -- AI-generated
  mcq       String  -- JSON array
  practice  String  -- JSON array
  links     String  -- Resource links
  plan      Plan    @relation(fields: [planId], references: [id])
)
```

---

## 🎨 Frontend Integration

### Pages That Use Agents

| Page               | Agent                   | Usage                                               |
| ------------------ | ----------------------- | --------------------------------------------------- |
| **CreatePlanPage** | Planner Agent           | Shows loading spinner while agent generates roadmap |
| **PlanViewPage**   | Adaptive Agent          | Displays updated day count if practice days added   |
| **DayContentPage** | Content Generator Agent | Shows loading while agent generates day content     |
| **DayContentPage** | Adaptive Agent          | Feedback buttons trigger adaptive scheduling        |

---

## ⚙️ Configuration

### Groq API Setup

```bash
# .env file
GROQ_API_KEY=your_api_key_here
GROQ_MODEL=llama-3.2-90b-vision-preview  # Optional
JWT_SECRET=your_secret
DATABASE_URL="file:./dev.db"
```

### Model Fallback Chain

1. Try `llama-3.2-90b-vision-preview`
2. If unavailable, try `llama-3.2-11b-vision-preview`
3. If unavailable, try `llama-3.1-8b-instant`
4. If all fail, use mock response (for development/demo)

---

## 🚀 Performance Optimization

### Lazy Loading

- Content is NOT generated upfront for all 14 days
- Only generated when user views a specific day
- Reduces API calls and response time

### Caching

- Generated content is stored in SQLite database
- Viewing same day twice: returns cached content instantly
- No redundant API calls

### Batching

- All 3 agents work independently
- No cascading calls or dependencies
- Parallel processing possible

---

## 🔐 Security & Reliability

### API Key Protection

```typescript
// Keys never exposed to frontend
if (!process.env.GROQ_API_KEY) {
  throw new Error("GROQ_API_KEY not set");
}
```

### Error Handling

- Groq API down? → Returns mock responses
- Invalid model? → Tries fallback models
- Network error? → Graceful degradation with sensible defaults

### Rate Limiting

- Groq free tier: 10,000 requests/day
- Content generated on-demand: ~1 request per day viewed
- With 100 users × 7 days = 700 requests/month (well under limit)

---

## 💡 Use Cases & Examples

### Example 1: Learn React in 2 Weeks

```
Input: Topic="Advanced React Hooks", Days=14

Planner Agent Output:
  Day 1: useState & useEffect Fundamentals
  Day 2: Custom Hooks Creation
  Day 3: useContext for State Management
  ...
  Day 14: Performance Optimization Patterns

Content Generator Output (per day):
  Theory: 500-1000 words explanation
  MCQs: 5 questions to test understanding
  Practice: Code exercises to implement
  Links: YouTube tutorials, LeetCode problems, documentation
```

### Example 2: Struggling with Topic

```
Original Plan: 14 days

Day 5: "Hooks Advanced Patterns" - User clicks "I struggled"

Adaptive Agent Adds:
  → New Day 15: "Extra practice for day 5 - Hooks Deep Dive"
  → User now has 15 days to master hooks before day 6

Result: Personalized scheduling prevents falling behind
```

---

## 📈 Future Enhancements

Potential improvements for the AI agents:

1. **Planner Agent v2**
   - Difficulty level selection (Beginner/Intermediate/Advanced)
   - Topic prerequisites detection
   - Learning style preferences (visual/hands-on/theoretical)

2. **Content Generator v2**
   - Multiple languages support
   - Code examples in various programming languages
   - Interactive quizzes with instant grading

3. **Adaptive Scheduler v2**
   - Spaced repetition algorithm
   - Learning analytics dashboard
   - Recommendation engine for complementary topics
   - Time-based pacing (adjust per day if user busy)

4. **Multi-Agent Orchestration**
   - Content review agent (checks quality)
   - Plagiarism checker
   - Real-time feedback agent (evaluates practice submissions)

---

## 🎓 Summary

**Elevare - AI** uses a powerful **three-agent system**:

| Agent                  | Purpose                  | When Used      | Frequency                   |
| ---------------------- | ------------------------ | -------------- | --------------------------- |
| **Planner**            | Generate roadmap         | Plan creation  | Once per plan               |
| **Content Generator**  | Create daily content     | Day view       | Once per day (cached after) |
| **Adaptive Scheduler** | Adjust based on feedback | After each day | Up to 14+ times per plan    |

Together, these agents create a **fully personalized, adaptive learning experience** that adjusts to each student's pace and needs! 🚀✨

---

**Made with ❤️ for learners everywhere**
