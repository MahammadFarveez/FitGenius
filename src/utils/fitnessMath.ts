import type {
  ActivityLevel,
  FitnessGoal,
  NutritionGoal,
  NutritionTargets,
  ProgressEntry,
  UserProfile,
  WorkoutPlan,
} from '../types/fitness.ts';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export function mapFitnessGoalToNutritionGoal(goal: FitnessGoal): NutritionGoal {
  if (goal === 'muscle_gain' || goal === 'strength') return 'muscle_gain';
  if (goal === 'weight_loss') return 'fat_loss';
  return 'maintenance';
}

export function calculateBMI(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

export function getBMICategory(bmi: number): string {
  if (bmi <= 0) return 'Unknown';
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal range';
  if (bmi < 30) return 'Overweight';
  return 'Obese range';
}

/**
 * Estimates daily calorie and macronutrient targets using Mifflin-St Jeor (neutral midpoint offset)
 * with built-in AI safety floors to prevent extreme calorie deficits.
 */
export function calculateNutritionTargets(params: {
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: NutritionGoal;
}): NutritionTargets {
  const { age, heightCm, weightKg, activityLevel, goal } = params;
  // Mifflin-St Jeor neutral midpoint (-78 offset between +5 and -161)
  const rawBmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 78;
  const bmr = Math.max(1000, Math.round(rawBmr));
  const multiplier = ACTIVITY_MULTIPLIERS[activityLevel] ?? 1.55;
  const tdee = Math.round(bmr * multiplier);

  let rawTargetCalories = tdee;
  let proteinMultiplier = 1.6;
  let goalLabel = 'Weight Maintenance';

  if (goal === 'muscle_gain') {
    rawTargetCalories = tdee + 300;
    proteinMultiplier = 1.8;
    goalLabel = 'Muscle Gain';
  } else if (goal === 'fat_loss') {
    rawTargetCalories = tdee - 450;
    proteinMultiplier = 1.9;
    goalLabel = 'Fat Loss';
  }

  // Safety floor: never recommend extreme deficits below 1400 kcal/day
  const safeMinCalories = 1400;
  const safetyApplied = rawTargetCalories < safeMinCalories;
  const targetCalories = Math.max(safeMinCalories, Math.round(rawTargetCalories / 10) * 10);

  const proteinGrams = Math.round(weightKg * proteinMultiplier);
  const proteinCalories = proteinGrams * 4;
  const fatCalories = Math.round(targetCalories * 0.25);
  const fatsGrams = Math.round(fatCalories / 9);
  const remainingCalories = Math.max(200, targetCalories - proteinCalories - fatCalories);
  const carbsGrams = Math.round(remainingCalories / 4);

  return {
    bmr,
    tdee,
    targetCalories,
    proteinGrams,
    carbsGrams,
    fatsGrams,
    goalLabel,
    safetyApplied,
  };
}

/**
 * Computes percentage progress toward the user's target weight using starting weight from earliest log.
 */
export function calculateGoalProgress(
  logs: ProgressEntry[],
  profile: UserProfile
): {
  startWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  progressPercent: number;
  weightDeltaKg: number;
} {
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const startWeightKg = sorted.length > 0 ? sorted[0].weightKg : profile.weightKg;
  const currentWeightKg = sorted.length > 0 ? sorted[sorted.length - 1].weightKg : profile.weightKg;
  const targetWeightKg = profile.targetWeightKg;
  const weightDeltaKg = Number((currentWeightKg - startWeightKg).toFixed(1));

  const totalDistance = Math.abs(targetWeightKg - startWeightKg);
  if (totalDistance < 0.2) {
    return {
      startWeightKg,
      currentWeightKg,
      targetWeightKg,
      progressPercent: 100,
      weightDeltaKg,
    };
  }

  const movingTowardTarget =
    (targetWeightKg >= startWeightKg && currentWeightKg >= startWeightKg) ||
    (targetWeightKg <= startWeightKg && currentWeightKg <= startWeightKg);

  if (!movingTowardTarget) {
    return {
      startWeightKg,
      currentWeightKg,
      targetWeightKg,
      progressPercent: 0,
      weightDeltaKg,
    };
  }

  const covered = Math.abs(currentWeightKg - startWeightKg);
  const progressPercent = Math.min(100, Math.max(0, Math.round((covered / totalDistance) * 100)));

  return {
    startWeightKg,
    currentWeightKg,
    targetWeightKg,
    progressPercent,
    weightDeltaKg,
  };
}

export function summarizeProgressStats(logs: ProgressEntry[], plans: WorkoutPlan[]): {
  latestWaterLiters: number;
  totalWorkoutsLogged: number;
  avgWeeklyMinutes: number;
  planCompletionPercent: number;
} {
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted[sorted.length - 1];
  const latestWaterLiters = latest ? latest.waterLiters : 0;
  const totalWorkoutsLogged = logs.reduce((acc, entry) => acc + entry.workoutsCompleted, 0);
  const avgWeeklyMinutes =
    logs.length > 0
      ? Math.round(logs.reduce((acc, entry) => acc + entry.weeklyActivityMinutes, 0) / logs.length)
      : 0;

  let planCompletionPercent = 0;
  if (plans.length > 0) {
    const activePlan = plans[0];
    const totalExercises = activePlan.days.reduce((sum, day) => sum + day.exercises.length, 0);
    if (totalExercises > 0) {
      planCompletionPercent = Math.min(
        100,
        Math.round((activePlan.completedExerciseIds.length / totalExercises) * 100)
      );
    }
  }

  return {
    latestWaterLiters,
    totalWorkoutsLogged,
    avgWeeklyMinutes,
    planCompletionPercent,
  };
}

export function formatGoalLabel(goal: FitnessGoal): string {
  switch (goal) {
    case 'muscle_gain':
      return 'Muscle Gain';
    case 'weight_loss':
      return 'Weight Loss';
    case 'strength':
      return 'Strength Training';
    case 'general_fitness':
      return 'General Fitness';
  }
}
