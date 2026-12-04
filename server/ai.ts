import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AIAlternativeSuggestion,
  ChatMessage,
  ExperienceLevel,
  FitnessGoal,
  GeneratedMealPlan,
  NutritionGoal,
  UserProfile,
  WorkoutLocation,
} from '../src/types/fitness.ts';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';
const PRIMARY_TIMEOUT_MS = 14000;
const FALLBACK_TIMEOUT_MS = 14000;

const AI_SAFETY_RULES = `
MANDATORY AI SAFETY & COACHING GUIDELINES:
1. Never diagnose medical conditions, prescribe clinical treatments, or claim to replace a physician.
2. Never recommend dangerous exercises, ego-lifting loads, or extreme/unsafe training regimens.
3. Explicitly advise the user to stop exercising immediately and seek medical attention if they experience sharp pain, dizziness, lightheadedness, shortness of breath, or chest discomfort.
4. Never suggest extreme calorie deficits, crash diets, or unsafe rapid weight-loss targets.
5. Clearly state that nutritional, calorie, and macro figures are approximate estimates, not exact laboratory measurements.
6. Recommend consulting a qualified healthcare professional, physiotherapist, or registered dietitian when appropriate.
`;

function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('timed out') || raw.includes('Timeout')) {
    return 'The AI coach took too long to respond. Please try sending your question again.';
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return 'The Gemini AI service is experiencing temporary high demand. Please wait a few seconds and try again.';
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return 'AI request rate limit reached. Please wait a few seconds and try again.';
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return 'Gemini API key is missing or invalid. Please check GEMINI_API_KEY in Settings > Secrets.';
  }
  return raw;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('AI request timed out.'));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isAuthOrConfigError(message: string): boolean {
  return (
    message.includes('GEMINI_API_KEY is not configured') ||
    message.includes('PERMISSION_DENIED') ||
    message.includes('API_KEY_INVALID') ||
    message.includes('403') ||
    message.includes('401')
  );
}

async function callGeminiWithFallback<T>(
  runner: (modelName: string, isPrimary: boolean) => Promise<T>
): Promise<T> {
  try {
    return await withTimeout(runner(PRIMARY_MODEL, true), PRIMARY_TIMEOUT_MS);
  } catch (primaryErr) {
    const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
    if (isAuthOrConfigError(msg)) {
      throw new Error(formatGeminiError(primaryErr));
    }

    try {
      return await withTimeout(runner(FALLBACK_MODEL, false), FALLBACK_TIMEOUT_MS);
    } catch (fallbackErr) {
      throw new Error(formatGeminiError(fallbackErr));
    }
  }
}

function parseJsonSafely<T>(rawText: string | undefined, contextLabel: string): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  if (!cleaned) {
    throw new Error(`Failed to generate ${contextLabel}: empty response from AI.`);
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error(`The AI returned malformed ${contextLabel} data. Please try generating again.`);
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildProfileContext(profile?: Partial<UserProfile>): string {
  if (!profile) return 'No user profile provided yet.';
  return `User Fitness Profile:
- Name: ${profile.name ?? 'Athlete'}
- Age: ${profile.age ?? 'Not set'}
- Height: ${profile.heightCm ?? 'Not set'} cm
- Current Weight: ${profile.weightKg ?? 'Not set'} kg (Target: ${profile.targetWeightKg ?? 'Not set'} kg)
- Primary Goal: ${profile.fitnessGoal ?? 'general_fitness'}
- Experience Level: ${profile.experienceLevel ?? 'beginner'}
- Workout Location: ${profile.workoutLocation ?? 'home'}
- Available Equipment: ${(profile.availableEquipment ?? ['Bodyweight']).join(', ')}`;
}

export async function generateFitnessChatReply(params: {
  message: string;
  history: ChatMessage[];
  profile?: UserProfile;
}): Promise<string> {
  const ai = getAiClient();
  const { message, history, profile } = params;

  const systemInstruction = `You are FitGenius AI, a friendly, knowledgeable, beginner-friendly personal fitness coach.
${AI_SAFETY_RULES}

${buildProfileContext(profile)}

Coaching instructions:
- Tailor exercise selections to the user's experience level, workout location, and available equipment.
- Explain exercise techniques clearly, highlight common form mistakes, and offer practical alternatives if needed.
- Use clean, structured formatting with concise bullet points and clear headings where helpful.
- Keep responses practical, encouraging, and grounded in evidence-based exercise science.`;

  // Ensure conversation history starts with a user turn and alternates cleanly
  const trimmedHistory = history
    .filter((msg) => typeof msg?.content === 'string' && msg.content.trim().length > 0)
    .slice(-12);
  while (trimmedHistory.length > 0 && trimmedHistory[0].role !== 'user') {
    trimmedHistory.shift();
  }

  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  for (const msg of trimmedHistory) {
    const role = msg.role === 'assistant' ? 'model' : 'user';
    const text = msg.content.trim();
    const prev = contents[contents.length - 1];
    if (prev && prev.role === role) {
      prev.parts.push({ text });
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }

  const last = contents[contents.length - 1];
  if (last && last.role === 'user') {
    last.parts.push({ text: message });
  } else {
    contents.push({
      role: 'user',
      parts: [{ text: message }],
    });
  }

  return callGeminiWithFallback(async (modelName, isPrimary) => {
    const response = await ai.models.generateContent({
      model: modelName,
      contents,
      config: {
        systemInstruction,
        ...(isPrimary ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
      },
    });
    const text = response.text?.trim();
    if (!text) {
      throw new Error('The AI coach returned an empty response. Please try again.');
    }
    return text;
  });
}

export async function generateWorkoutPlanAI(params: {
  fitnessGoal: FitnessGoal;
  experienceLevel: ExperienceLevel;
  workoutLocation: WorkoutLocation;
  availableEquipment: string[];
  daysPerWeek: number;
  durationMinutes: number;
  profile?: UserProfile;
}): Promise<{
  title: string;
  days: Array<{
    dayNumber: number;
    dayTitle: string;
    focus: string;
    warmup: string;
    exercises: Array<{
      id: string;
      name: string;
      muscleGroup: string;
      sets: number;
      reps: string;
      restSeconds: number;
      instructions: string;
      difficulty: ExperienceLevel;
    }>;
  }>;
}> {
  const ai = getAiClient();

  const prompt = `Create a safe, effective ${params.daysPerWeek}-day weekly workout plan.
Parameters:
- Goal: ${params.fitnessGoal}
- Experience level: ${params.experienceLevel}
- Workout location: ${params.workoutLocation}
- Available equipment: ${params.availableEquipment.join(', ')}
- Target session duration: ${params.durationMinutes} minutes per workout
${buildProfileContext(params.profile)}

Ensure every exercise strictly matches the user's available equipment and workout location. Include 4-6 exercises per day with clear beginner-friendly form instructions, appropriate rest times in seconds, and realistic sets/reps.`;

  const parsed = await callGeminiWithFallback(async (modelName, isPrimary) => {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        systemInstruction: `You are FitGenius AI, a certified strength and conditioning coach. ${AI_SAFETY_RULES}`,
        ...(isPrimary ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'Descriptive plan title.' },
            days: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  dayNumber: { type: Type.INTEGER },
                  dayTitle: { type: Type.STRING },
                  focus: { type: Type.STRING },
                  warmup: { type: Type.STRING },
                  exercises: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        name: { type: Type.STRING },
                        muscleGroup: { type: Type.STRING },
                        sets: { type: Type.INTEGER },
                        reps: { type: Type.STRING },
                        restSeconds: { type: Type.INTEGER },
                        instructions: { type: Type.STRING },
                        difficulty: { type: Type.STRING, enum: ['beginner', 'intermediate', 'advanced'] },
                      },
                      required: ['id', 'name', 'muscleGroup', 'sets', 'reps', 'restSeconds', 'instructions', 'difficulty'],
                    },
                  },
                },
                required: ['dayNumber', 'dayTitle', 'focus', 'warmup', 'exercises'],
              },
            },
          },
          required: ['title', 'days'],
        },
      },
    });
    return parseJsonSafely<{ title?: string; days?: any[] }>(response.text, 'workout plan');
  });
  const normalizedDays = Array.isArray(parsed.days)
    ? parsed.days.slice(0, 7).map((day: any, dIdx: number) => ({
        dayNumber: Number(day.dayNumber) || dIdx + 1,
        dayTitle: String(day.dayTitle || `Day ${dIdx + 1}`),
        focus: String(day.focus || 'Full Body'),
        warmup: String(day.warmup || '5 minutes dynamic mobility and light cardio.'),
        exercises: Array.isArray(day.exercises)
          ? day.exercises.map((ex: any, eIdx: number) => ({
              id: `d${dIdx + 1}_e${eIdx + 1}_${String(ex.name || 'ex')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '_')
                .slice(0, 24)}`,
              name: String(ex.name || 'Exercise'),
              muscleGroup: String(ex.muscleGroup || 'Full Body'),
              sets: Math.max(1, Math.min(8, Number(ex.sets) || 3)),
              reps: String(ex.reps || '10-12'),
              restSeconds: Math.max(15, Math.min(300, Number(ex.restSeconds) || 60)),
              instructions: String(ex.instructions || 'Perform with controlled tempo and steady breathing.'),
              difficulty: (['beginner', 'intermediate', 'advanced'].includes(ex.difficulty)
                ? ex.difficulty
                : params.experienceLevel) as ExperienceLevel,
            }))
          : [],
      }))
    : [];

  return {
    title: String(parsed.title || 'Personalized Weekly Workout Plan'),
    days: normalizedDays,
  };
}

export async function generateIndianMealPlanAI(params: {
  age: number;
  heightCm: number;
  weightKg: number;
  goal: NutritionGoal;
  targetCalories: number;
  targetProteinG: number;
  dietaryPreference: 'all' | 'vegetarian' | 'eggetarian';
}): Promise<GeneratedMealPlan> {
  const ai = getAiClient();

  const prefText =
    params.dietaryPreference === 'vegetarian'
      ? 'Strictly vegetarian Indian foods (paneer, dal, milk, curd, oats, rice, roti, soy chunks, bananas, peanuts).'
      : params.dietaryPreference === 'eggetarian'
        ? 'Vegetarian plus eggs (eggs, paneer, milk, dal, oats, rice, roti, bananas).'
        : 'Includes affordable Indian staples (eggs, chicken breast/curry, fish, paneer, dal, milk, rice, roti, oats, bananas).';

  const prompt = `Build an affordable, practical Indian daily meal plan (Breakfast, Mid-Morning Snack, Lunch, Evening Snack, Dinner) tailored to:
- Goal: ${params.goal}
- Approximate daily calorie target: ~${params.targetCalories} kcal (safe, sustainable estimate)
- Approximate daily protein target: ~${params.targetProteinG} g
- Dietary preference: ${prefText}

Use common everyday Indian household foods (e.g., oats, milk, boiled eggs/omelette, dal, steamed rice, chapati, paneer bhurji, grilled chicken, fish curry, banana, curd).
Explicitly label nutritional totals as approximate estimates.`;

  return callGeminiWithFallback(async (modelName, isPrimary) => {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        systemInstruction: `You are FitGenius AI, a practical sports nutrition educator. ${AI_SAFETY_RULES}`,
        ...(isPrimary ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            meals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  mealType: { type: Type.STRING },
                  title: { type: Type.STRING },
                  items: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        portion: { type: Type.STRING },
                        approxCalories: { type: Type.NUMBER },
                        approxProteinG: { type: Type.NUMBER },
                        approxCarbsG: { type: Type.NUMBER },
                        approxFatsG: { type: Type.NUMBER },
                      },
                      required: ['name', 'portion', 'approxCalories', 'approxProteinG', 'approxCarbsG', 'approxFatsG'],
                    },
                  },
                  totalCalories: { type: Type.NUMBER },
                  totalProteinG: { type: Type.NUMBER },
                },
                required: ['mealType', 'title', 'items', 'totalCalories', 'totalProteinG'],
              },
            },
            totalApproxCalories: { type: Type.NUMBER },
            totalApproxProteinG: { type: Type.NUMBER },
            estimateDisclaimer: { type: Type.STRING },
            safetyNote: { type: Type.STRING },
          },
          required: [
            'summary',
            'meals',
            'totalApproxCalories',
            'totalApproxProteinG',
            'estimateDisclaimer',
            'safetyNote',
          ],
        },
      },
    });
    return parseJsonSafely<GeneratedMealPlan>(response.text, 'meal plan');
  });
}

export async function generateExerciseAlternativesAI(params: {
  exerciseName: string;
  targetMuscles: string[];
  availableEquipment: string[];
  experienceLevel: ExperienceLevel;
  reason?: string;
}): Promise<AIAlternativeSuggestion[]> {
  const ai = getAiClient();

  const prompt = `Suggest 3 safe, effective alternative exercises for "${params.exerciseName}".
Target muscles: ${params.targetMuscles.join(', ')}.
User's available equipment: ${params.availableEquipment.join(', ')}.
Experience level: ${params.experienceLevel}.
User note/reason: ${params.reason || 'Need a practical substitute with available equipment.'}`;

  return callGeminiWithFallback(async (modelName, isPrimary) => {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        systemInstruction: `You are FitGenius AI, a strength training coach. ${AI_SAFETY_RULES}`,
        ...(isPrimary ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              targetMuscles: { type: Type.STRING },
              equipment: { type: Type.STRING },
              whyItFits: { type: Type.STRING },
              formCue: { type: Type.STRING },
            },
            required: ['name', 'targetMuscles', 'equipment', 'whyItFits', 'formCue'],
          },
        },
      },
    });
    return parseJsonSafely<AIAlternativeSuggestion[]>(response.text, 'exercise alternatives');
  });
}
