# Setup & Configuration Guide

## Getting Groq API Key

1. Go to https://console.groq.com
2. Sign up for a free account
3. Navigate to API Keys section
4. Create a new API key
5. Copy it to your `.env` file under `GROQ_API_KEY`

The free tier includes:

- Up to 10,000 requests per day
- Several high-quality models to choose from

## Environment Setup

### Windows

```batch
cd server
copy .env.example .env
# Edit .env with your Groq API key and JWT_SECRET
npm install
npx prisma generate
npx prisma db push
npm run dev
```

### macOS/Linux

```bash
cd server
cp .env.example .env
# Edit .env with your Groq API key and JWT_SECRET
npm install
npx prisma generate
npx prisma db push
npm run dev
```

## Running Both Services Simultaneously

### Option 1: Two Terminal Windows

**Terminal 1 (Backend)**:

```bash
cd server
npm run dev
```

**Terminal 2 (Frontend)**:

```bash
cd client
npm run dev
```

### Option 2: Using npm-run-all (recommended)

From project root:

```bash
npm install -g npm-run-all
npm install npm-run-all --save-dev
```

Then create a root `package.json`:

```json
{
  "scripts": {
    "dev": "npm-run-all --parallel \"npm:dev --prefix server\" \"npm:dev --prefix client\""
  }
}
```

Run with: `npm run dev`

## Database

SQLite database is automatically created and synced via Prisma:

- Location: `server/dev.db`
- Schema: `server/prisma/schema.prisma`

To reset the database:

```bash
cd server
npx prisma migrate reset
```

## Available Groq Models

The system tries these models in order (some may be decommissioned):

- `llama-3.2-90b-vision-preview`
- `llama-3.2-11b-vision-preview`
- `llama-3.1-8b-instant`

To use a specific model, set in `.env`:

```
GROQ_MODEL=llama-3.2-90b-vision-preview
```

Check available models at: https://console.groq.com/docs/models

## Troubleshooting

### "GROQ_API_KEY not set"

- Copy `.env.example` to `.env`
- Add your actual Groq API key
- Restart the server

### Port 4000 already in use

Change in `server/src/index.ts`:

```typescript
const PORT = process.env.PORT || 4000;
```

Or set environment variable:

```bash
PORT=5000 npm run dev
```

### Port 5173 already in use (Vite)

Vite will auto-increment to the next available port

### CORS errors from frontend

- Ensure backend is running on http://localhost:4000
- Frontend API calls target: `http://localhost:4000/api`

### Prisma migration errors

```bash
cd server
npx prisma db push --force-reset
npx prisma generate
```

### Frontend can't reach backend

- Check backend is running: `curl http://localhost:4000/api/auth/login`
- Verify CORS is enabled in `server/src/index.ts`
- Check browser console for network errors

## Testing Endpoints with curl

### Register User

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"testpass","name":"Test User"}'
```

### Login

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"testpass"}'
```

### Create Plan (replace TOKEN with JWT from login)

```bash
curl -X POST http://localhost:4000/api/plan \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"topic":"Python","days":5}'
```

### Get Plan

```bash
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:4000/api/plan/1
```

### Get Day Content

```bash
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:4000/api/plan/1/day/1
```

## Production Deployment

### Using Vercel (Frontend)

```bash
cd client
npm run build
# Deploy dist/ to Vercel
```

### Using Railway/Fly.io (Backend)

```bash
cd server
npm run build
npm start
```

Add environment variables on platform:

- `GROQ_API_KEY`
- `JWT_SECRET`
- `DATABASE_URL` (use PostgreSQL for production)

## Performance Tips

1. **Caching**: Day content is cached in DB after first generation
2. **Rate Limiting**: Groq free tier has 10,000 req/day limit
3. **Batch Operations**: Create multiple plans to test adaptive scheduling
4. **Model Selection**: `llama-3.1-8b-instant` is fastest for free tier

## Next Steps

1. ✅ Backend running on :4000
2. ✅ Frontend running on :5173
3. 📝 Register & create your first learning plan
4. 📖 Go through the daily content flow
5. 💡 Test adaptive scheduling with feedback
6. 🚀 Deploy to production!
