# API Documentation

## Base URL

```
http://localhost:4000/api
```

## Authentication

Most endpoints require a valid JWT token in the `Authorization` header:

```
Authorization: Bearer {token}
```

Tokens are obtained from the login endpoint and expire after 30 days.

---

## Authentication Endpoints

### Register User

**POST** `/auth/register`

Create a new user account.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "securePassword123",
  "name": "John Doe"
}
```

**Response** (200):

```json
{
  "id": 1,
  "email": "user@example.com"
}
```

**Errors:**

- 400: Missing email or password

---

### Login

**POST** `/auth/login`

Authenticate user and get JWT token.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response** (200):

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Errors:**

- 401: Invalid email or password

---

## Plan Endpoints

### Create Learning Plan

**POST** `/plan`

Generate a personalized learning plan using the Planner Agent.

**Headers:**

```
Authorization: Bearer {token}
```

**Request Body:**

```json
{
  "topic": "React.js",
  "days": 5
}
```

**Response** (200):

```json
{
  "planId": 1
}
```

**Process:**

1. Planner Agent generates roadmap for topic
2. Creates DayContent entries for each day
3. Content is generated on-demand when accessed

---

### Get Plan Details

**GET** `/plan/:planId`

Fetch complete plan with all day entries.

**Headers:**

```
Authorization: Bearer {token}
```

**Response** (200):

```json
{
  "id": 1,
  "userId": 1,
  "topic": "React.js",
  "days": 5,
  "createdAt": "2026-02-22T14:30:39Z",
  "dayContents": [
    {
      "id": 1,
      "planId": 1,
      "dayNumber": 1,
      "title": "Day 1: Introduction to React and JSX",
      "theory": "",
      "mcq": "",
      "practice": "",
      "links": "",
      "createdAt": "2026-02-22T14:30:39Z"
    },
    ...
  ]
}
```

**Errors:**

- 404: Plan not found
- 401: Unauthorized

---

### Get Day Content

**GET** `/plan/:planId/day/:dayNumber`

Fetch or generate content for a specific day.

**Headers:**

```
Authorization: Bearer {token}
```

**Response** (200):

```json
{
  "id": 1,
  "planId": 1,
  "dayNumber": 1,
  "title": "Day 1: Introduction to React and JSX",
  "theory": "React is a JavaScript library for building user interfaces...",
  "mcq": "[{\"q\": \"What is React?\", \"options\": [...], \"answer\": \"A\"}]",
  "practice": "[{\"problem\": \"Create a Counter component\", \"difficulty\": \"easy\"}]",
  "links": "YouTube: https://youtube.com/... LeetCode: https://leetcode.com/...",
  "createdAt": "2026-02-22T14:30:39Z"
}
```

**Process:**

1. Check if content already cached in database
2. If not cached: call Content Generator Agent
3. Parse JSON response from Agent
4. Save to database
5. Return formatted content

**Content Agent Response:** (automatically parsed)

```json
{
  "title": "Daily Title",
  "theory": "Theoretical content...",
  "mcq": [
    {
      "q": "Question 1?",
      "options": ["A", "B", "C", "D"],
      "answer": "A"
    }
  ],
  "practice": [
    {
      "problem": "Problem statement",
      "difficulty": "medium"
    }
  ],
  "links": "YouTube: ... LeetCode: ..."
}
```

**Errors:**

- 404: Day not found
- 401: Unauthorized
- 500: Groq API error (uses mock fallback)

---

### Submit Learning Feedback

**POST** `/plan/:planId/feedback`

Provide feedback on daily content (triggers adaptive scheduling).

**Headers:**

```
Authorization: Bearer {token}
```

**Request Body:**

```json
{
  "dayNumber": 1,
  "struggled": false
}
```

**Response** (200):

```json
{
  "ok": true
}
```

Or if struggled (new practice day added):

```json
{
  "created": {
    "id": 4,
    "planId": 1,
    "dayNumber": 4,
    "title": "Extra practice for day 1",
    "theory": "",
    "mcq": "",
    "practice": "",
    "links": ""
  }
}
```

**Adaptive Logic:**

- `struggled: false` → Move to next day
- `struggled: true` → Insert extra practice day
  - New DayContent entry added
  - Position: after current day
  - Title: "Extra practice for day X"
  - Content: Generated on-demand

---

## Data Models

### User

```typescript
{
  id: number              // Primary key, auto-increment
  email: string           // Unique email
  password: string        // Bcrypt hashed
  name?: string           // Optional name
  createdAt: DateTime     // Account creation timestamp
  plans: Plan[]           // Related plans
}
```

### Plan

```typescript
{
  id: number              // Primary key, auto-increment
  userId: number          // Foreign key to User
  topic: string           // Learning topic
  days: number            // Originally planned days
  createdAt: DateTime     // Plan creation timestamp
  dayContents: DayContent[] // All days in plan
}
```

### DayContent

```typescript
{
  id: number              // Primary key
  planId: number          // Foreign key to Plan
  dayNumber: number       // Day number (1, 2, 3...)
  title: string           // AI-generated day title
  theory: string          // Theoretical content
  mcq: string             // JSON or JSON string of questions
  practice: string        // JSON or JSON string of problems
  links?: string          // Resource links
  createdAt: DateTime     // Creation/generation timestamp
}
```

---

## Error Responses

All error responses follow this format:

```json
{
  "error": "Error message describing what went wrong"
}
```

### Common Status Codes

| Code | Meaning      | Example                          |
| ---- | ------------ | -------------------------------- |
| 200  | Success      | Plan created, content fetched    |
| 400  | Bad Request  | Missing required fields          |
| 401  | Unauthorized | Invalid/expired token            |
| 404  | Not Found    | Plan or day doesn't exist        |
| 500  | Server Error | Groq API failure (fallback used) |

---

## Rate Limiting

Currently no rate limiting implemented. Production deployment should add:

- Per-user: 10 API calls/second
- Per-IP: 100 API calls/minute
- Daily limit: Aligned with Groq (10,000 reqs/day)

---

## Testing with curl

### 1. Register

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@test.com",
    "password": "test123",
    "name": "Test User"
  }'
```

### 2. Login

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@test.com",
    "password": "test123"
  }'
# Copy the token from response
```

### 3. Create Plan

```bash
curl -X POST http://localhost:4000/api/plan \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "topic": "Python",
    "days": 5
  }'
# Note the planId from response
```

### 4. Get Plan

```bash
curl -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  http://localhost:4000/api/plan/1
```

### 5. Get Day Content

```bash
curl -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  http://localhost:4000/api/plan/1/day/1
```

### 6. Submit Feedback (learned well)

```bash
curl -X POST http://localhost:4000/api/plan/1/feedback \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "dayNumber": 1,
    "struggled": false
  }'
```

### 7. Submit Feedback (struggled)

```bash
curl -X POST http://localhost:4000/api/plan/1/feedback \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "dayNumber": 1,
    "struggled": true
  }'
# This adds a new practice day
```

---

## Groq Agent Integration

### How Agents Are Called

1. **Planner Agent** (roadmap generation)

   ```
   Prompt: "Create a 5-day learning roadmap for React.js"
   Model: llama-3.2-90b-vision-preview (or first available)
   Response: Day-by-day titles and objectives
   ```

2. **Content Generator** (daily content)

   ```
   Prompt: "Create content for day 1 including theory, MCQs, practice problems, and links"
   Model: Same as above
   Response: JSON with theory, mcq, practice, links fields
   ```

3. **Scheduler** (no direct agent call)
   ```
   Logic: Adds/removes DayContent entries based on feedback
   Uses feedback database to track user progress
   ```

### Groq API Details

- **Endpoint**: `https://api.groq.com/openai/v1/chat/completions`
- **Free Tier**: 10,000 requests/day
- **Rate Limit**: 30-90 req/min per model
- **Error Handling**: Falls back to mock responses if API fails

---

## Frontend Integration

The frontend (`client/src/api.ts`) provides a typed client:

```typescript
import {
  register,
  login,
  createPlan,
  getPlan,
  getDayContent,
  sendFeedback,
} from "./api";

// Usage
const token = await login(email, password);
const { planId } = await createPlan(token, "React", 5);
const content = await getDayContent(token, planId, 1);
```

---

## Deployment

For production deployment:

1. **Environment Variables**

   ```
   GROQ_API_KEY=your_key
   JWT_SECRET=make_it_very_secure
   DATABASE_URL=postgresql://... (use Postgres in production)
   PORT=4000
   GROQ_MODEL=llama-3.2-90b-vision-preview
   ```

2. **Build & Run**

   ```bash
   npm run build
   npm start
   ```

3. **Monitor**
   - Check Groq API logs
   - Monitor database size
   - Track user requests
   - Alert on 5xx errors
