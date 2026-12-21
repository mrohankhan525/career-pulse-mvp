# CareerPulse AI — Smart Job & Internship Application Tracker

CareerPulse AI is a full-stack, AI-powered Minimum Viable Product (MVP) built to help students and job seekers track their job/internship applications and receive personalized, context-aware career coaching and interview preparation.

## Features
- **AI Personalization Memory:** Save your full name, target role, skills, and bio in Supabase so the AI Coach tailors every answer to your profile.
- **Full CRUD Job & Internship Tracker:** Add, view, search, filter, update status (`Applied`, `Interview`, `Offer`, `Rejected`), and delete applications with persistent database storage.
- **Real-Time Career Analytics:** Live dashboard metrics tracking Total Applied, Interviews, Offers, Rejections, and Interview Conversion Rate.
- **Context-Aware AI Coach:** Powered by **OpenRouter API**, the chatbot dynamically reads your saved profile and job applications from Supabase to provide tailored interview prep, skill analysis, and cover letters in English or Roman Urdu.

## Technology Stack
- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide Icons
- **Backend:** Next.js Server-Side API Routes (`/api/applications`, `/api/chat`)
- **Database:** Supabase (PostgreSQL)
- **AI Integration:** OpenRouter API (`openrouter/free`)
- **Deployment:** Vercel & GitHub

## System Architecture
1. **Frontend Layer (`app/page.tsx`):** Responsive Aurora-themed SaaS UI handling state, forms, search/filtering, and interactive chat.
2. **Backend API Layer (`app/api/*`):** Server-side endpoints managing CRUD database operations and injecting real-time user context into OpenRouter LLM prompts.
3. **Database Layer (Supabase):** Persistent PostgreSQL tables (`user_profile` and `job_applications`) ensuring data persists across sessions.
