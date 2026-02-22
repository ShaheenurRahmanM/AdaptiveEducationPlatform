# AI Edu — Multi-Agent Learning Platform (Scaffold)

This repository contains a minimal scaffold for an AI-powered adaptive learning platform using a Groq agent, Node + TypeScript backend, Prisma + SQLite, and a small React frontend.

Quick start (server):

1. Copy `.env.example` to `.env` and fill in `GROQ_API_KEY` and `JWT_SECRET`.
2. cd server
3. npm install
4. npx prisma generate
5. npx prisma db push
6. npm run dev

Front-end: a minimal Vite React app will be added under `client/`.
