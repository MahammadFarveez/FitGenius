import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBMI,
  calculateGoalProgress,
  calculateNutritionTargets,
  getBMICategory,
  summarizeProgressStats,
} from './fitnessMath';
import type { ProgressEntry, UserProfile, WorkoutPlan } from '../types/fitness';

test('calculateBMI and getBMICategory compute accurate body mass metrics', () => {
  const bmi = calculateBMI(72, 175);
  assert.equal(bmi, 23.5);
  assert.equal(getBMICategory(bmi), 'Normal range');
  assert.equal(getBMICategory(17.5), 'Underweight');
  assert.equal(getBMICategory(27.2), 'Overweight');
});

test('calculateNutritionTargets enforces safety calorie floor for aggressive fat loss', () => {
  const lightUser = calculateNutritionTargets({
    age: 24,
    heightCm: 155,
    weightKg: 48,
    activityLevel: 'sedentary',
    goal: 'fat_loss',
  });
  assert.ok(lightUser.targetCalories >= 1400);
  assert.equal(lightUser.safetyApplied, true);

  const bulkUser = calculateNutritionTargets({
    age: 22,
    heightCm: 178,
    weightKg: 72,
    activityLevel: 'moderate',
    goal: 'muscle_gain',
  });
  assert.ok(bulkUser.targetCalories > bulkUser.tdee);
  assert.equal(bulkUser.proteinGrams, Math.round(72 * 1.8));
  assert.equal(bulkUser.safetyApplied, false);
});

test('calculateGoalProgress tracks directional movement toward target weight', () => {
  const profile: UserProfile = {
    name: 'Aarav',
    age: 21,
    heightCm: 175,
    weightKg: 70,
    targetWeightKg: 75,
    fitnessGoal: 'muscle_gain',
    experienceLevel: 'beginner',
    workoutLocation: 'gym',
    availableEquipment: ['Dumbbells', 'Barbell'],
  };

  const logs: ProgressEntry[] = [
    {
      id: 'l1',
      date: '2026-11-01',
      weightKg: 70,
      heightCm: 175,
      waterLiters: 2.5,
      workoutsCompleted: 3,
      weeklyActivityMinutes: 150,
      createdAt: '2026-11-01T10:00:00Z',
    },
    {
      id: 'l2',
      date: '2026-11-15',
      weightKg: 72.5,
      heightCm: 175,
      waterLiters: 3.0,
      workoutsCompleted: 4,
      weeklyActivityMinutes: 190,
      createdAt: '2026-11-15T10:00:00Z',
    },
  ];

  const progress = calculateGoalProgress(logs, profile);
  assert.equal(progress.startWeightKg, 70);
  assert.equal(progress.currentWeightKg, 72.5);
  assert.equal(progress.progressPercent, 50);
  assert.equal(progress.weightDeltaKg, 2.5);
});

test('summarizeProgressStats aggregates logs and workout plan completion', () => {
  const logs: ProgressEntry[] = [
    {
      id: 'l1',
      date: '2026-11-01',
      weightKg: 70,
      heightCm: 175,
      waterLiters: 2.5,
      workoutsCompleted: 3,
      weeklyActivityMinutes: 120,
      createdAt: '2026-11-01T10:00:00Z',
    },
    {
      id: 'l2',
      date: '2026-11-08',
      weightKg: 70.5,
      heightCm: 175,
      waterLiters: 3.2,
      workoutsCompleted: 4,
      weeklyActivityMinutes: 180,
      createdAt: '2026-11-08T10:00:00Z',
    },
  ];

  const plans: WorkoutPlan[] = [
    {
      id: 'p1',
      title: 'Beginner Split',
      fitnessGoal: 'muscle_gain',
      experienceLevel: 'beginner',
      workoutLocation: 'home',
      daysPerWeek: 2,
      durationMinutes: 45,
      days: [
        {
          dayNumber: 1,
          dayTitle: 'Day 1',
          focus: 'Upper',
          warmup: '5m',
          exercises: [
            {
              id: 'e1',
              name: 'Push-up',
              muscleGroup: 'Chest',
              sets: 3,
              reps: '10-12',
              restSeconds: 60,
              instructions: 'Keep core tight.',
              difficulty: 'beginner',
            },
            {
              id: 'e2',
              name: 'Row',
              muscleGroup: 'Back',
              sets: 3,
              reps: '10-12',
              restSeconds: 60,
              instructions: 'Pull elbows back.',
              difficulty: 'beginner',
            },
          ],
        },
      ],
      completedExerciseIds: ['e1'],
      createdAt: '2026-11-01T10:00:00Z',
      updatedAt: '2026-11-01T10:00:00Z',
    },
  ];

  const summary = summarizeProgressStats(logs, plans);
  assert.equal(summary.latestWaterLiters, 3.2);
  assert.equal(summary.totalWorkoutsLogged, 7);
  assert.equal(summary.avgWeeklyMinutes, 150);
  assert.equal(summary.planCompletionPercent, 50);
});
