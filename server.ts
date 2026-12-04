import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  generateExerciseAlternativesAI,
  generateFitnessChatReply,
  generateIndianMealPlanAI,
  generateWorkoutPlanAI,
} from './server/ai.ts';
import {
  addProgressEntry,
  appendChatMessages,
  clearChatMessages,
  deleteProgressEntry,
  deleteWorkoutPlan,
  getWorkspaceData,
  saveProfile,
  saveWorkoutPlan,
  toggleWorkoutExercise,
} from './server/store.ts';
import { calculateNutritionTargets } from './src/utils/fitnessMath.ts';
import {
  validateNutritionInput,
  validateProfileInput,
  validateProgressInput,
  validateWorkoutConfig,
} from './src/utils/validation.ts';
import type { ChatMessage, ProgressEntry, WorkoutPlan } from './src/types/fitness.ts';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'FitGenius AI' });
  });

  // Workspace persistence API (local/guest mode)
  app.get('/api/workspace', (_req, res) => {
    res.json(getWorkspaceData());
  });

  app.put('/api/workspace/profile', (req, res) => {
    const check = validateProfileInput(req.body);
    if (!check.ok || !check.data) {
      return res.status(400).json({ error: check.errors.join(' ') });
    }
    const saved = saveProfile(check.data);
    return res.json({ profile: saved });
  });

  app.post('/api/workspace/workout-plans', (req, res) => {
    const body = req.body as Partial<WorkoutPlan>;
    if (!body || typeof body.title !== 'string' || !Array.isArray(body.days) || body.days.length === 0) {
      return res.status(400).json({ error: 'Invalid workout plan payload.' });
    }
    const now = new Date().toISOString();
    const plan: WorkoutPlan = {
      id: body.id && /^[a-zA-Z0-9_-]+$/.test(body.id) ? body.id : `plan_${Date.now()}`,
      title: body.title.trim().slice(0, 120),
      fitnessGoal: body.fitnessGoal ?? 'general_fitness',
      experienceLevel: body.experienceLevel ?? 'beginner',
      workoutLocation: body.workoutLocation ?? 'home',
      daysPerWeek: Number(body.daysPerWeek) || body.days.length,
      durationMinutes: Number(body.durationMinutes) || 45,
      days: body.days.slice(0, 7),
      completedExerciseIds: Array.isArray(body.completedExerciseIds) ? body.completedExerciseIds.slice(0, 100) : [],
      createdAt: body.createdAt || now,
      updatedAt: now,
    };
    const plans = saveWorkoutPlan(plan);
    return res.json({ plan, workoutPlans: plans });
  });

  app.patch('/api/workspace/workout-plans/:planId/toggle', (req, res) => {
    const { planId } = req.params;
    const { exerciseId } = req.body as { exerciseId?: string };
    if (!planId || !exerciseId || typeof exerciseId !== 'string') {
      return res.status(400).json({ error: 'planId and exerciseId are required.' });
    }
    const updated = toggleWorkoutExercise(planId, exerciseId);
    if (!updated) {
      return res.status(404).json({ error: 'Workout plan not found.' });
    }
    return res.json({ plan: updated });
  });

  app.delete('/api/workspace/workout-plans/:planId', (req, res) => {
    const plans = deleteWorkoutPlan(req.params.planId);
    return res.json({ workoutPlans: plans });
  });

  app.post('/api/workspace/progress', (req, res) => {
    const check = validateProgressInput(req.body);
    if (!check.ok || !check.data) {
      return res.status(400).json({ error: check.errors.join(' ') });
    }
    const entry: ProgressEntry = {
      id: `log_${Date.now()}`,
      ...check.data,
      createdAt: new Date().toISOString(),
    };
    const store = addProgressEntry(entry);
    return res.json({ entry, progressLogs: store.progressLogs, profile: store.profile });
  });

  app.delete('/api/workspace/progress/:logId', (req, res) => {
    const progressLogs = deleteProgressEntry(req.params.logId);
    return res.json({ progressLogs });
  });

  app.delete('/api/workspace/chat', (_req, res) => {
    const chatMessages = clearChatMessages();
    return res.json({ chatMessages });
  });

  // Server-side Google Gemini AI endpoints
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        message?: string;
        history?: ChatMessage[];
        profile?: any;
        persist?: boolean;
      };
      const { message, history, profile, persist } = body;

      const trimmed = typeof message === 'string' ? message.trim() : '';
      if (!trimmed || trimmed.length > 2000) {
        return res.status(400).json({ error: 'Please enter a valid message under 2000 characters.' });
      }

      const reply = await generateFitnessChatReply({
        message: trimmed,
        history: Array.isArray(history) ? history : [],
        profile,
      });

      const now = new Date().toISOString();
      const userMsg: ChatMessage = {
        id: `msg_u_${Date.now()}`,
        role: 'user',
        content: trimmed,
        createdAt: now,
      };
      const assistantMsg: ChatMessage = {
        id: `msg_a_${Date.now() + 1}`,
        role: 'assistant',
        content: reply,
        createdAt: new Date().toISOString(),
      };

      if (persist !== false) {
        appendChatMessages([userMsg, assistantMsg]);
      }

      return res.json({ reply, userMessage: userMsg, assistantMessage: assistantMsg });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to reach AI coach.';
      console.error('AI Chat Error:', msg);
      return res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/workout-plan', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, any>;
      const check = validateWorkoutConfig(body as any);
      if (!check.ok || !check.data) {
        return res.status(400).json({ error: check.errors.join(' ') });
      }
      const generated = await generateWorkoutPlanAI({
        ...check.data,
        profile: body.profile,
      });
      const now = new Date().toISOString();
      const plan: WorkoutPlan = {
        id: `plan_${Date.now()}`,
        title: generated.title,
        fitnessGoal: check.data.fitnessGoal,
        experienceLevel: check.data.experienceLevel,
        workoutLocation: check.data.workoutLocation,
        daysPerWeek: check.data.daysPerWeek,
        durationMinutes: check.data.durationMinutes,
        days: generated.days,
        completedExerciseIds: [],
        createdAt: now,
        updatedAt: now,
      };
      return res.json({ plan });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to generate workout plan.';
      console.error('AI Workout Error:', msg);
      return res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/meal-plan', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, any>;
      const check = validateNutritionInput(body as any);
      if (!check.ok || !check.data) {
        return res.status(400).json({ error: check.errors.join(' ') });
      }
      const targets = calculateNutritionTargets(check.data);
      const dietaryPreference = ['all', 'vegetarian', 'eggetarian'].includes(body.dietaryPreference)
        ? body.dietaryPreference
        : 'all';

      const mealPlan = await generateIndianMealPlanAI({
        age: check.data.age,
        heightCm: check.data.heightCm,
        weightKg: check.data.weightKg,
        goal: check.data.goal,
        targetCalories: targets.targetCalories,
        targetProteinG: targets.proteinGrams,
        dietaryPreference,
      });

      return res.json({ targets, mealPlan });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to generate meal plan.';
      console.error('AI Meal Plan Error:', msg);
      return res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/exercise-alternatives', async (req, res) => {
    try {
      const { exerciseName, targetMuscles, availableEquipment, experienceLevel, reason } = (req.body ?? {}) as {
        exerciseName?: string;
        targetMuscles?: string[];
        availableEquipment?: string[];
        experienceLevel?: 'beginner' | 'intermediate' | 'advanced';
        reason?: string;
      };

      if (!exerciseName || typeof exerciseName !== 'string') {
        return res.status(400).json({ error: 'Exercise name is required.' });
      }

      const alternatives = await generateExerciseAlternativesAI({
        exerciseName: exerciseName.trim().slice(0, 100),
        targetMuscles: Array.isArray(targetMuscles) ? targetMuscles.map(String).slice(0, 6) : ['General'],
        availableEquipment: Array.isArray(availableEquipment)
          ? availableEquipment.map(String).slice(0, 10)
          : ['Bodyweight'],
        experienceLevel: ['beginner', 'intermediate', 'advanced'].includes(String(experienceLevel))
          ? (experienceLevel as 'beginner' | 'intermediate' | 'advanced')
          : 'beginner',
        reason: typeof reason === 'string' ? reason.trim().slice(0, 200) : undefined,
      });

      return res.json({ alternatives });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to fetch exercise alternatives.';
      console.error('AI Alternatives Error:', msg);
      return res.status(502).json({ error: msg });
    }
  });

  // Always return JSON for unknown /api routes (never fall through to HTML SPA fallback)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // JSON error handler for malformed JSON bodies or unexpected Express errors
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      return res.status(400).json({ error: err.message || 'Invalid API request.' });
    }
    return next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FitGenius AI server running on http://localhost:${PORT}`);
  });
}

startServer();
