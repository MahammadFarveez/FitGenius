import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateNutritionInput,
  validateProfileInput,
  validateProgressInput,
  validateWorkoutConfig,
} from './validation';

test('validateProfileInput rejects out-of-bounds values and accepts valid profile', () => {
  const invalid = validateProfileInput({
    name: '   ',
    age: 9,
    heightCm: 175,
    weightKg: 70,
    targetWeightKg: 75,
    fitnessGoal: 'muscle_gain',
    experienceLevel: 'beginner',
    workoutLocation: 'gym',
    availableEquipment: [],
  });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.length >= 2);

  const valid = validateProfileInput({
    name: '  Rohan  ',
    age: 21,
    heightCm: 176,
    weightKg: 71.4,
    targetWeightKg: 75,
    fitnessGoal: 'muscle_gain',
    experienceLevel: 'beginner',
    workoutLocation: 'home',
    availableEquipment: ['Dumbbells'],
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.data?.name, 'Rohan');
});

test('validateProgressInput verifies date format and physiological bounds', () => {
  const invalid = validateProgressInput({
    date: '12/03/2026',
    weightKg: 70,
    heightCm: 175,
    waterLiters: 25,
    workoutsCompleted: 4,
    weeklyActivityMinutes: 150,
  });
  assert.equal(invalid.ok, false);

  const valid = validateProgressInput({
    date: '2026-12-03',
    weightKg: 70.2,
    heightCm: 175,
    waterLiters: 3,
    workoutsCompleted: 4,
    weeklyActivityMinutes: 160,
    notes: 'Solid upper body session',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.data?.notes, 'Solid upper body session');
});

test('validateWorkoutConfig & validateNutritionInput enforce range checks', () => {
  const badWorkout = validateWorkoutConfig({
    fitnessGoal: 'muscle_gain',
    experienceLevel: 'beginner',
    workoutLocation: 'home',
    availableEquipment: [],
    daysPerWeek: 9,
    durationMinutes: 45,
  });
  assert.equal(badWorkout.ok, false);

  const badNutrition = validateNutritionInput({
    age: 22,
    heightCm: 175,
    weightKg: 70,
    activityLevel: 'moderate',
    goal: 'extreme_starve',
  });
  assert.equal(badNutrition.ok, false);
});
