import fs from 'node:fs';
import path from 'node:path';
import type { ChatMessage, ProgressEntry, UserProfile, WorkoutPlan } from '../src/types/fitness.ts';

export interface WorkspaceStoreData {
  profile: UserProfile;
  workoutPlans: WorkoutPlan[];
  progressLogs: ProgressEntry[];
  chatMessages: ChatMessage[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'fitgenius-store.json');

function createSeedData(): WorkspaceStoreData {
  const now = new Date().toISOString();
  return {
    profile: {
      name: 'Arjun Mehta',
      age: 22,
      heightCm: 175,
      weightKg: 71.2,
      targetWeightKg: 75.0,
      fitnessGoal: 'muscle_gain',
      experienceLevel: 'beginner',
      workoutLocation: 'home',
      availableEquipment: ['Dumbbells', 'Resistance Bands', 'Pull-up Bar', 'Bodyweight'],
      createdAt: '2026-11-01T09:00:00.000Z',
      updatedAt: now,
    },
    workoutPlans: [
      {
        id: 'plan_starter_upper_lower',
        title: '4-Day Balanced Strength & Muscle Starter',
        fitnessGoal: 'muscle_gain',
        experienceLevel: 'beginner',
        workoutLocation: 'home',
        daysPerWeek: 4,
        durationMinutes: 45,
        days: [
          {
            dayNumber: 1,
            dayTitle: 'Day 1 · Upper Body Push & Pull',
            focus: 'Chest, Back & Shoulders',
            warmup: '5 min arm circles, band pull-aparts, and scapular push-ups.',
            exercises: [
              {
                id: 'd1_e1_pushups',
                name: 'Standard Push-ups',
                muscleGroup: 'Chest',
                sets: 3,
                reps: '10-12',
                restSeconds: 60,
                instructions: 'Brace your core, lower your chest smoothly toward the floor with elbows at 45 degrees, and press back up.',
                difficulty: 'beginner',
              },
              {
                id: 'd1_e2_db_row',
                name: 'Single-Arm Dumbbell Row',
                muscleGroup: 'Back',
                sets: 3,
                reps: '10-12 per side',
                restSeconds: 60,
                instructions: 'Hinge at the hips with a flat back and pull the dumbbell toward your hip pocket.',
                difficulty: 'beginner',
              },
              {
                id: 'd1_e3_db_shoulder_press',
                name: 'Seated Dumbbell Shoulder Press',
                muscleGroup: 'Shoulders',
                sets: 3,
                reps: '10',
                restSeconds: 75,
                instructions: 'Press dumbbells overhead without overarching your lower back; control the descent for 2 seconds.',
                difficulty: 'beginner',
              },
              {
                id: 'd1_e4_plank',
                name: 'Forearm Plank',
                muscleGroup: 'Abs & Core',
                sets: 3,
                reps: '35-45 sec',
                restSeconds: 45,
                instructions: 'Keep glutes squeezed and ribs tucked down so your spine stays neutral.',
                difficulty: 'beginner',
              },
            ],
          },
          {
            dayNumber: 2,
            dayTitle: 'Day 2 · Lower Body Foundation',
            focus: 'Quads, Hamstrings & Glutes',
            warmup: '5 min bodyweight squats, hip hinges, and ankle mobility.',
            exercises: [
              {
                id: 'd2_e1_goblet_squat',
                name: 'Dumbbell Goblet Squat',
                muscleGroup: 'Legs',
                sets: 3,
                reps: '10-12',
                restSeconds: 90,
                instructions: 'Hold one dumbbell vertically at chest height, sit between your hips, and drive up through mid-foot.',
                difficulty: 'beginner',
              },
              {
                id: 'd2_e2_rdl',
                name: 'Dumbbell Romanian Deadlift',
                muscleGroup: 'Legs',
                sets: 3,
                reps: '10-12',
                restSeconds: 75,
                instructions: 'Keep knees softly bent and push hips straight back until you feel a hamstring stretch.',
                difficulty: 'beginner',
              },
              {
                id: 'd2_e3_reverse_lunge',
                name: 'Alternating Reverse Lunges',
                muscleGroup: 'Legs',
                sets: 3,
                reps: '8 per leg',
                restSeconds: 60,
                instructions: 'Step back smoothly, keep your front shin upright, and press through the front heel.',
                difficulty: 'beginner',
              },
            ],
          },
        ],
        completedExerciseIds: ['d1_e1_pushups', 'd1_e2_db_row'],
        createdAt: '2026-11-18T10:00:00.000Z',
        updatedAt: '2026-11-28T10:00:00.000Z',
      },
    ],
    progressLogs: [
      {
        id: 'log_w1',
        date: '2026-11-05',
        weightKg: 69.8,
        heightCm: 175,
        waterLiters: 2.4,
        workoutsCompleted: 3,
        weeklyActivityMinutes: 135,
        notes: 'Started consistent home dumbbell sessions.',
        createdAt: '2026-11-05T18:00:00.000Z',
      },
      {
        id: 'log_w2',
        date: '2026-11-12',
        weightKg: 70.2,
        heightCm: 175,
        waterLiters: 2.7,
        workoutsCompleted: 4,
        weeklyActivityMinutes: 165,
        notes: 'Added protein from eggs and paneer.',
        createdAt: '2026-11-12T18:00:00.000Z',
      },
      {
        id: 'log_w3',
        date: '2026-11-19',
        weightKg: 70.7,
        heightCm: 175,
        waterLiters: 3.0,
        workoutsCompleted: 4,
        weeklyActivityMinutes: 180,
        notes: 'Increased goblet squat reps cleanly.',
        createdAt: '2026-11-19T18:00:00.000Z',
      },
      {
        id: 'log_w4',
        date: '2026-11-26',
        weightKg: 71.2,
        heightCm: 175,
        waterLiters: 3.1,
        workoutsCompleted: 4,
        weeklyActivityMinutes: 195,
        notes: 'Feeling stronger on push-ups and rows.',
        createdAt: '2026-11-26T18:00:00.000Z',
      },
    ],
    chatMessages: [
      {
        id: 'msg_welcome_1',
        role: 'assistant',
        content:
          "Welcome to **FitGenius AI**. I have your current profile loaded (Muscle Gain · Beginner · Home with Dumbbells & Resistance Bands). Ask me anything about workout form, muscle-building nutrition, recovery days, or exercise alternatives.",
        createdAt: '2026-11-26T09:00:00.000Z',
      },
    ],
  };
}

function ensureStore(): WorkspaceStoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as WorkspaceStoreData;
    return parsed;
  } catch {
    const seed = createSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

function writeStore(data: WorkspaceStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function getWorkspaceData(): WorkspaceStoreData {
  return ensureStore();
}

export function saveProfile(profile: UserProfile): UserProfile {
  const store = ensureStore();
  const updated: UserProfile = {
    ...store.profile,
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  store.profile = updated;
  writeStore(store);
  return updated;
}

export function saveWorkoutPlan(plan: WorkoutPlan): WorkoutPlan[] {
  const store = ensureStore();
  const existsIdx = store.workoutPlans.findIndex((p) => p.id === plan.id);
  if (existsIdx >= 0) {
    store.workoutPlans[existsIdx] = plan;
  } else {
    store.workoutPlans.unshift(plan);
  }
  writeStore(store);
  return store.workoutPlans;
}

export function toggleWorkoutExercise(planId: string, exerciseId: string): WorkoutPlan | null {
  const store = ensureStore();
  const plan = store.workoutPlans.find((p) => p.id === planId);
  if (!plan) return null;
  const idx = plan.completedExerciseIds.indexOf(exerciseId);
  if (idx >= 0) {
    plan.completedExerciseIds.splice(idx, 1);
  } else {
    plan.completedExerciseIds.push(exerciseId);
  }
  plan.updatedAt = new Date().toISOString();
  writeStore(store);
  return plan;
}

export function deleteWorkoutPlan(planId: string): WorkoutPlan[] {
  const store = ensureStore();
  store.workoutPlans = store.workoutPlans.filter((p) => p.id !== planId);
  writeStore(store);
  return store.workoutPlans;
}

export function addProgressEntry(entry: ProgressEntry): WorkspaceStoreData {
  const store = ensureStore();
  store.progressLogs.push(entry);
  store.progressLogs.sort((a, b) => a.date.localeCompare(b.date));
  store.profile.weightKg = entry.weightKg;
  store.profile.heightCm = entry.heightCm;
  store.profile.updatedAt = new Date().toISOString();
  writeStore(store);
  return store;
}

export function deleteProgressEntry(logId: string): ProgressEntry[] {
  const store = ensureStore();
  store.progressLogs = store.progressLogs.filter((l) => l.id !== logId);
  writeStore(store);
  return store.progressLogs;
}

export function appendChatMessages(messages: ChatMessage[]): ChatMessage[] {
  const store = ensureStore();
  store.chatMessages.push(...messages);
  writeStore(store);
  return store.chatMessages;
}

export function clearChatMessages(): ChatMessage[] {
  const store = ensureStore();
  store.chatMessages = [
    {
      id: `msg_reset_${Date.now()}`,
      role: 'assistant',
      content:
        'Chat cleared. Ask me anything about training form, weekly splits, nutrition estimates, or exercise substitutes.',
      createdAt: new Date().toISOString(),
    },
  ];
  writeStore(store);
  return store.chatMessages;
}
