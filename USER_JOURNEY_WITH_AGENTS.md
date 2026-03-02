# 🗺️ Elevare - AI User Journey & Agent Integration Map

## 📊 Complete User Journey with AI Agent Interactions

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        ELEVARE - AI USER JOURNEY                             │
└─────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ STEP 1: Authentication                                           (No AI Used) │
├──────────────────────────────────────────────────────────────────────────────┤
│                          ┌─────────────────┐                                  │
│  User Visits App  ──→   │  AuthPage.tsx   │  ← Login/Register                │
│                          └────────┬────────┘                                  │
│                                   │                                            │
│                      ┌────────────┴────────────┐                             │
│                      ↓                         ↓                             │
│                  [Login]                   [Register]                        │
│                      │                         │                             │
│                      └────────────┬────────────┘                             │
│                                   │                                            │
│                              ✅ Token Created                                 │
│                           (JWT stored in localStorage)                       │
│                                   ↓                                            │
│                          createPlanPage.tsx                                   │
└──────────────────────────────────────────────────────────────────────────────┘


┌──────────────────────────────────────────────────────────────────────────────┐
│ STEP 2: Plan Creation                    🤖 PLANNER AGENT ACTIVATED          │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                                │
│   ┌─────────────────────────────────────────────────┐                        │
│   │        CreatePlanPage                           │                        │
│   │  ┌────────────────────────────────────────────┐ │                        │
│   │  │ Topic: "React.js"                          │ │                        │
│   │  │ Days: 14                                   │ │                        │
│   │  │                                            │ │                        │
│   │  │  [✨ Generate Learning Plan]               │ │                        │
│   │  └────────────────────────────────────────────┘ │                        │
│   └────────────────┬────────────────────────────────┘                        │
│                    │                                  │                        │
│                    │ POST /plans                      │                        │
│                    ↓                                  │                        │
│   ┌───────────────────────────────────┐             │                        │
│   │  🤖 PLANNER AGENT                 │             │                        │
│   │  ────────────────                 │             │                        │
│   │  Generates Roadmap                │             │                        │
│   │                                   │             │                        │
│   │  Input:                           │             │                        │
│   │  - Topic: "React.js"              │             │                        │
│   │  - Days: 14                       │             │                        │
│   │                                   │             │                        │
│   │  Process:                         │             │                        │
│   │  "Create a 14-day learning        │             │                        │
│   │   roadmap for React.js..."        │             │                        │
│   │                                   │             │                        │
│   │  Output:                          │             │                        │
│   │  ✓ Day 1: Fundamentals & JSX     │             │                        │
│   │  ✓ Day 2: Components & Props     │             │                        │
│   │  ✓ Day 3: State & Hooks          │             │                        │
│   │  ... (14 unique day titles)       │             │                        │
│   │                                   │             │                        │
│   └───────────────┬───────────────────┘             │                        │
│                   │                                  │                        │
│                   ↓                                  │                        │
│   ┌────────────────────────────────────┐            │                        │
│   │ Save to Database:                  │            │                        │
│   │ - Create Plan record               │            │                        │
│   │ - Create 14 DayContent entries     │            │                        │
│   └────────────────┬───────────────────┘            │                        │
│                    │                                │                        │
│                    │ Return planId                  │                        │
│                    ↓                                │                        │
│   ┌────────────────────────────────┐               │                        │
│   │   PlanViewPage                 │               │                        │
│   │  ✓ "React.js — 14 Days"        │               │                        │
│   │  ✓ Progress Bar: ████░ 29%     │               │                        │
│   │  ✓ [01] [02] [03] ... [14]     │               │                        │
│   │      Fundamentals Hooks ...    │               │                        │
│   └────────────────────────────────┘               │                        │
│                                                     │                        │
│                                                  ✅ Agent Task Complete      │
└──────────────────────────────────────────────────────────────────────────────┘


┌──────────────────────────────────────────────────────────────────────────────┐
│ STEP 3: Learning Content Generation      📚 CONTENT GENERATOR ACTIVATED       │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                                │
│   User clicks: [Day 1] "Fundamentals & JSX"                                   │
│        │                                                                       │
│        ↓                                                                       │
│   ┌──────────────────────────┐                                               │
│   │  DayContentPage.tsx      │                                               │
│   │  (Loading state shown)   │                                               │
│   │  "📖 Loading content..."  │                                               │
│   └────────┬─────────────────┘                                               │
│            │                                                                  │
│            │ GET /plans/1/day/1                                              │
│            ↓                                                                  │
│   ┌─────────────────────────────────────────────────────┐                   │
│   │  📚 CONTENT GENERATOR AGENT                         │                   │
│   │  ──────────────────────────────────                 │                   │
│   │  Generates Daily Content (ON-DEMAND)                │                   │
│   │                                                     │                   │
│   │  Input:                                             │                   │
│   │  - Topic: "React.js"                               │                   │
│   │  - Day Title: "Fundamentals & JSX"                 │                   │
│   │  - Day Number: 1                                    │                   │
│   │                                                     │                   │
│   │  Process:                                           │                   │
│   │  "Create content for day 1 of React.js course      │                   │
│   │   Include: theory, 5 MCQs, 3 practice problems,   │                   │
│   │   YouTube and LeetCode links..."                  │                   │
│   │                                                     │                   │
│   │  Output (JSON):                                     │                   │
│   │  {                                                  │                   │
│   │    title: "Fundamentals & JSX",                    │                   │
│   │    theory: "JSX is a syntax extension...",         │                   │
│   │    mcq: [                                           │                   │
│   │      {q: "What is JSX?", ans: "A"},                │                   │
│   │      ...5 questions                                │                   │
│   │    ],                                              │                   │
│   │    practice: [                                      │                   │
│   │      {problem: "Create a button...", diff: "easy"} │                   │
│   │      ...3 problems                                 │                   │
│   │    ],                                              │                   │
│   │    links: "YouTube: ... LeetCode: ..."            │                   │
│   │  }                                                  │                   │
│   │                                                     │                   │
│   └─────────────┬──────────────────────────────────────┘                   │
│                 │                                                            │
│                 ↓                                                            │
│   ┌──────────────────────────────────────┐                                 │
│   │ Save to Database Cache:              │                                 │
│   │ - Cache content in DayContent table   │                                 │
│   │ - Prevent regeneration next time      │                                 │
│   └──────────────┬───────────────────────┘                                 │
│                  │                                                           │
│                  ↓                                                           │
│   ┌──────────────────────────────────────────────────┐                     │
│   │  DayContentPage (Rendered)                       │                     │
│   │  ┌──────────────────────────────────────────┐   │                     │
│   │  │ 📖 Day 01: Fundamentals & JSX           │   │                     │
│   │  │ Progress: ████░░░░░░ 7% (1/14)          │   │                     │
│   │  │                                          │   │                     │
│   │  │ 📚 Theory & Concepts                    │   │                     │
│   │  │ ────────────────────                    │   │                     │
│   │  │ JSX is a syntax extension to JavaScript │   │                     │
│   │  │ ...                                      │   │                     │
│   │  │                                          │   │                     │
│   │  │ ❓ Multiple Choice Questions             │   │                     │
│   │  │ ─────────────────────────────────       │   │                     │
│   │  │ Q1: What is JSX?                        │   │                     │
│   │  │    A) ... B) ... C) ... D) ...           │   │                     │
│   │  │ ... (5 total)                            │   │                     │
│   │  │                                          │   │                     │
│   │  │ 💪 Practice Problems                    │   │                     │
│   │  │ ─────────────────────                   │   │                     │
│   │  │ Problem 1: Create a button component    │   │                     │
│   │  │ ... (3 total)                            │   │                     │
│   │  │                                          │   │                     │
│   │  │ 🔗 Resources & Links                    │   │                     │
│   │  │ ──────────────────                      │   │                     │
│   │  │ YouTube: https://...                    │   │                     │
│   │  │ LeetCode: https://...                   │   │                     │
│   │  │ Documentation: https://...               │   │                     │
│   │  └──────────────────────────────────────────┘   │                     │
│   └──────────────────────────────────────────────────┘                     │
│                                                                              │
│                                                   ✅ Agent Task Complete     │
└──────────────────────────────────────────────────────────────────────────────┘


┌──────────────────────────────────────────────────────────────────────────────┐
│ STEP 4: Learning Feedback & Adaptation   🎛️ ADAPTIVE SCHEDULER ACTIVATED     │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                                │
│   After completing Day content, user provides feedback:                      │
│                                                                                │
│   ┌────────────────────────────────────────┐                                │
│   │  Feedback Options:                     │                                │
│   │                                        │                                │
│   │  🎉 [I understood well & ready next]  │  ← User learned well           │
│   │                                        │                                │
│   │  🤔 [I struggled, need more practice] │  ← User needs help             │
│   └────────────────┬───────────────────────┘                                │
│                    │                                                         │
│          ┌─────────┴──────────┐                                             │
│          ↓                    ↓                                             │
│   [User Understood]    [User Struggled]                                    │
│          │                    │                                             │
│          │ POST /feedback     │ POST /feedback                             │
│          │ {struggled:false}  │ {struggled:true}                           │
│          ↓                    ↓                                             │
│   ┌──────────────┐    ┌─────────────────────────────────┐                 │
│   │   Continue   │    │  🎛️ ADAPTIVE SCHEDULER AGENT    │                 │
│   │   Schedule   │    │  ─────────────────────────────   │                 │
│   │              │    │  Creates Extra Practice Day      │                 │
│   │   Next day:  │    │                                  │                 │
│   │   Day 2      │    │  Process:                        │                 │
│   │              │    │  1. Find max day in plan = 14    │                 │
│   │              │    │  2. Create new Day 15            │                 │
│   │              │    │  3. Title: "Extra practice      │                 │
│   │              │    │     for day 1 - Fundamentals"   │                 │
│   │              │    │  4. Insert into database         │                 │
│   │              │    │  5. Plan now has 15 days        │                 │
│   │              │    │     (instead of 14)              │                 │
│   │              │    │                                  │                 │
│   │              │    │  User navigates:                 │                 │
│   │              │    │  Day 1 → Day 2 → Day 3 → ...    │                 │
│   │              │    │           ↑                      │                 │
│   │              │    │    NEW: Day 15 (Extra Practice) │                 │
│   │              │    │                                  │                 │
│   │              │    │  Result:                         │                 │
│   │              │    │  ✓ User gets extra time with   │                 │
│   │              │    │    hard topics                   │                 │
│   │              │    │  ✓ Personalized pacing          │                 │
│   │              │    │  ✓ Better mastery of content    │                 │
│   │              │    │                                  │                 │
│   └──────────────┘    └─────────────────────────────────┘                 │
│          │                    │                                             │
│          └─────────────┬───────┘                                            │
│                        │                                                     │
│                        ↓                                                     │
│          ┌──────────────────────────────┐                                  │
│          │   Next Day Loaded            │                                  │
│          │   (Content Generator         │                                  │
│          │    generates if needed)      │                                  │
│          └──────────────────────────────┘                                  │
│                        │                                                     │
│                        ↓                                                     │
│          ┌──────────────────────────────┐                                  │
│          │   User continues learning    │                                  │
│          │   Days 2, 3, 4... 15        │                                  │
│          │   (potentially more if      │                                  │
│          │    more struggles)           │                                  │
│          └──────────────────────────────┘                                  │
│                        │                                                     │
│                        ↓                                                     │
│           ┌────────────────────────────┐                                   │
│           │ 🏁 Course Complete! 🎉     │                                   │
│           │                            │                                   │
│           │ 15 days of learning        │                                   │
│           │ Personalized & adaptive    │                                   │
│           │ Ready for next topic!      │                                   │
│           └────────────────────────────┘                                   │
│                                                                              │
│                                                   ✅ Agent Task Complete     │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 🎯 AI Agent Summary Table

| Agent                  | Trigger             | When                          | Frequency             | Output                           |
| ---------------------- | ------------------- | ----------------------------- | --------------------- | -------------------------------- |
| **Planner**            | Plan creation       | User clicks "Generate Plan"   | Once per plan         | 14+ day roadmap with titles      |
| **Content Generator**  | Day view            | User clicks on a specific day | Once per day (cached) | Theory + MCQs + Practice + Links |
| **Adaptive Scheduler** | Feedback submission | After completing a day        | Multiple times        | Extra practice days if needed    |

---

## 💻 Code Flow Diagram

### Step 1: Planner Agent (Plan Creation)

```
CreatePlanPage Input:
  ├─ topic: "React.js"
  └─ days: 14
       │
       ↓
  routes/plans.ts POST /
       │
       ├─ Call: generateRoadmap(topic, days)
       │
       ↓
  agents/planner.ts
       │
       ├─ Build Prompt: "Create 14-day roadmap for React.js"
       │
       ├─ Call callGroq(prompt)
       │
       ├─ callGroq checks:
       │  └─ Is GROQ_API_KEY set? ✓
       │  └─ Try model 1 (90b) → Success/Fail
       │  └─ Try model 2 (11b) → Fallback
       │  └─ Try model 3 (8b) → Fallback
       │  └─ All failed? Use mock response
       │
       ↓
  Parse output into days array
       │
       ├─ Day 1: Fundamentals & JSX
       ├─ Day 2: Component Basics
       ├─ Day 3: Props & State
       └─ ... (14 total)
       │
       ↓
  Save to database
       │
       ├─ Create Plan record (id, userId, topic, days: 14)
       └─ Create 14 DayContent entries (empty content)
       │
       ↓
  Return planId to frontend
       │
       ↓
PlanViewPage displays days
  └─ Progress: ████░░░░░░ 7% (1/14)
```

### Step 2: Content Generator Agent (Day View)

```
DayContentPage Input:
  ├─ planId: 1
  └─ dayNumber: 1
       │
       ↓
  routes/plans.ts GET /plans/:planId/day/:dayNumber
       │
       ├─ Query DB: SELECT * FROM DayContent
       │  where planId=1 AND dayNumber=1
       │
       ↓
  Check if content cached (theory.length > 10)?
       │
       ├─ YES: Return cached content → Skip agent
       │
       └─ NO: Call generateDayContent()
              │
              ↓
         agents/contentGenerator.ts
              │
              ├─ Build Prompt: "Create content for day 1 of React..."
              │
              ├─ Call callGroq(prompt)
              │
              ├─ Try to JSON.parse response
              │  └─ Success: Use parsed object
              │  └─ Fail: Wrap as {theory: response, ...}
              │
              ↓
         Save to database (cache)
              │
              ├─ UPDATE DayContent SET
              │  theory = "...",
              │  mcq = "[...]",
              │  practice = "[...]",
              │  links = "..."
              │
              ↓
         Return full content object
         │
         ↓
DayContentPage displays:
  ├─ 📚 Theory section
  ├─ ❓ MCQs (5 questions)
  ├─ 💪 Practice (3 problems)
  └─ 🔗 Resource links
```

### Step 3: Adaptive Scheduler Agent (Feedback)

```
User Feedback Input:
  ├─ planId: 1
  ├─ dayNumber: 1
  └─ struggled: true (or false)
       │
       ↓
  routes/plans.ts POST /plans/:planId/feedback
       │
       ├─ if (struggled === false)
       │  └─ return { ok: true }
       │  └─ No database changes
       │
       └─ if (struggled === true)
          │
          ├─ Query: SELECT * FROM Plan WHERE id=1
          │
          ├─ Find max day: Math.max(...dayNumbers) = 14
          │
          ├─ Calculate new day: newDay = 14 + 1 = 15
          │
          ├─ Create new DayContent:
          │  ├─ planId: 1
          │  ├─ dayNumber: 15
          │  ├─ title: "Extra practice for day 1 - Fundamentals & JSX"
          │  ├─ theory: ""
          │  ├─ mcq: ""
          │  ├─ practice: ""
          │  └─ links: ""
          │
          ↓
       Return { created: {...} }
          │
          ↓
PlanViewPage updates:
  └─ Now shows Day 15 in grid (total 15 days)
```

---

## 📊 Agent Usage Statistics

### Typical Learning Path Example: "Learn Python in 21 days"

```
Day 1:  Planner Agent ──→ Generates 21-day roadmap (1 call)
        Content Agent ──→ Generates Day 1 content (1 call)

Days 2-14: Content Agent (lazy loading) ──→ 13 calls (one per day)

Day 15:  ⚠️ User struggles

User Feedback:
  Adaptive Agent ──→ Adds Day 22 (Extra Practice Day)

Days 16-22: Content Agent continues ──→ 7 more calls

Day 3: User struggles again
  Adaptive Agent ──→ Adds Day 23

Total API Calls (to Groq):
  ├─ Planner: 1 call
  ├─ Content: ~20-25 calls (1 per day viewed)
  └─ Adaptive: 0 API calls (database only)

Total DB Operations:
  ├─ CREATE: 1 plan + 21-25 day entries
  └─ UPDATE: 20-25 content caches per view
```

---

## 🎓 Learning Outcomes with AI Agents

### Without AI Agents (Old System)

```
User creates plan
  ↓
Gets fixed 14-day curriculum
  ↓
No personalization
  ↓
Frustration if topic is hard
  ↓
Abandon course
```

### With AI Agents (Elevare - AI)

```
User creates plan
  ↓
🤖 Planner generates personalized roadmap
  ↓
📚 Content Generator creates engaging content
  ↓
🎛️ Adaptive Scheduler adjusts based on performance
  ↓
✅ User masters topic at own pace
  ↓
🎉 Complete course with confidence
```

---

## 🚀 Future Agent Enhancements

### Phase 2: Evaluation Agent

```
After each day, automatically:
  ├─ Grade MCQ responses
  ├─ Evaluate practice submissions
  ├─ Suggest weak areas
  └─ Recommend reinforcement topics
```

### Phase 3: Mentor Agent

```
In real-time during learning:
  ├─ Detect struggling patterns
  ├─ Provide hints and explanations
  ├─ Suggest learning strategies
  └─ Chat with learner for clarity
```

### Phase 4: Personalization Agent

```
Track individual learning style:
  ├─ Visual vs. hands-on vs. theoretical
  ├─ Fast vs. slow learner
  ├─ Weak vs. strong areas
  └─ Adapt content delivery method
```

---

**Elevare - AI** = Three powerful agents working in harmony to create a truly personalized, adaptive, and intelligent learning experience! 🎓✨

Made with ❤️ for lifelong learners
