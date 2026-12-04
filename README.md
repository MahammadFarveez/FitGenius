# FitGenius AI — Your AI-Powered Personal Fitness Coach

FitGenius AI is a full-stack, dark-themed gym and fitness assistant built with React, Tailwind CSS, Node.js/Express, Google Gemini API (`@google/genai`), Recharts, and Firebase Firestore.

## Core Modules

1. **Dashboard Overview**: Personalized welcome, fitness goal, current weight & BMI, weekly workout summary, weight trend chart, and quick module navigation.
2. **AI Fitness Chatbot**: Conversational coaching assistant powered by Google Gemini (`gemini-4-hydrogen`) on the server side. Context-aware of the user's fitness profile, experience level, and equipment, with suggested prompts, chat history, and built-in safety guardrails.
3. **AI Workout Plan Generator**: Dynamic weekly workout builder tailored to goal, experience, home/gym location, equipment, days/week, and session duration, with day tabs, exercise completion tracking, and plan persistence.
4. **AI Nutrition Assistant**: BMR/TDEE calorie and protein requirement estimator with safety floors, affordable Indian food staples reference (eggs, milk, rice, dal, paneer, chicken, fish, oats, bananas), and Gemini-generated Indian daily meal plans labeled as approximate estimates.
5. **Fitness Progress Tracker**: Log current weight, height, daily water intake, completed workouts, and weekly activity minutes with interactive Recharts visualizations and historical log management.
6. **Exercise Library & Alternative Finder**: Searchable database covering Chest, Back, Shoulders, Biceps, Triceps, Legs, and Abs & Core, with muscle/equipment/difficulty filters, form mistakes, and an AI equipment-based alternative finder.
7. **User Profile & Cloud Sync**: Editable fitness profile persisted locally on the Express server and optionally synchronized to Firebase Firestore via Google Sign-In.

## Project Folder Structure

```
.
├── server.ts                       # Express + Vite server (port 3000)
├── server/
│   ├── ai.ts                       # Server-side @google/genai integration & safety prompts
│   └── store.ts                    # Local persistent JSON store (./data/fitgenius-store.json)
├── src/
│   ├── types/fitness.ts            # Shared TypeScript interfaces
│   ├── utils/
│   │   ├── fitnessMath.ts          # BMR/TDEE, BMI, protein, and progress calculations
│   │   ├── fitnessMath.test.ts     # Unit tests (node:test)
│   │   ├── validation.ts           # Input validation rules
│   │   └── validation.test.ts      # Validation unit tests (node:test)
│   ├── data/
│   │   ├── exercises.ts            # Searchable exercise database (7 muscle groups)
│   │   └── indianFoods.ts          # Affordable Indian nutrition staples
│   ├── firebase/
│   │   ├── firebase.ts             # Firebase SDK initialization & Firestore error handler
│   │   └── FirebaseProvider.tsx    # Google Auth & real-time Firestore sync
│   └── components/
│       ├── LayoutShell.tsx         # Sidebar navigation & responsive header
│       ├── ErrorBoundary.tsx       # Graceful React error recovery
│       ├── DashboardView.tsx
│       ├── ChatbotView.tsx
│       ├── WorkoutGeneratorView.tsx
│       ├── NutritionView.tsx
│       ├── ProgressTrackerView.tsx
│       ├── ExerciseLibraryView.tsx
│       └── ProfileView.tsx
├── firebase-blueprint.json         # Firestore data model blueprint
├── firestore.rules                 # Audited Firestore security rules
├── requirements.txt                # Runtime & dependency overview
└── package.json
```

## Setup & Execution Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env` (or configure secrets in your hosting environment):
   - `GEMINI_API_KEY`: Server-side Google Gemini API key (never exposed to browser code).
   - `APP_URL`: Hosted application URL.
3. **Firebase configuration**:
   - `firebase-applet-config.json` contains the provisioned Firebase web configuration.
   - `firestore.rules` enforces owner-only access (`request.auth.uid == userId`) for cloud-synced profiles, workout plans, progress logs, and chat history.
   - Local server persistence (`./data/fitgenius-store.json`) works automatically out of the box even before signing in with Google.
4. **Run unit tests**:
   ```bash
   npx tsx --test src/utils/fitnessMath.test.ts src/utils/validation.test.ts
   ```
5. **Run development server** (port `3000`):
   ```bash
   npm run dev
   ```
6. **Build for production**:
   ```bash
   npm run build
   npm start
   ```

## AI Safety Notice

FitGenius AI provides educational fitness and nutrition guidance only. It does not diagnose medical conditions, prescribe clinical diets, or replace medical professionals. Users should stop exercising immediately if they experience concerning pain, dizziness, or chest discomfort, and treat all calorie/macro outputs as approximate estimates.
