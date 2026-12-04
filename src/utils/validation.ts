import type {
  ActivityLevel,
  ExperienceLevel,
  FitnessGoal,
  NutritionGoal,
  WorkoutLocation,
} from '../types/fitness.ts';

export interface ValidationResult<T> {
  ok: boolean;
  errors: string[];
  data?: T;
}

const VALID_GOALS: FitnessGoal[] = ['muscle_gain', 'weight_loss', 'strength', 'general_fitness'];
const VALID_NUTRITION_GOALS: NutritionGoal[] = ['muscle_gain', 'fat_loss', 'maintenance'];
const VALID_EXPERIENCE: ExperienceLevel[] = ['beginner', 'intermediate', 'advanced'];
const VALID_LOCATIONS: WorkoutLocation[] = ['home', 'gym'];
const VALID_ACTIVITY: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'very_active'];

export function validateProfileInput(input: {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  fitnessGoal: string;
  experienceLevel: string;
  workoutLocation: string;
  availableEquipment: string[];
}): ValidationResult<{
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  fitnessGoal: FitnessGoal;
  experienceLevel: ExperienceLevel;
  workoutLocation: WorkoutLocation;
  availableEquipment: string[];
}> {
  const errors: string[] = [];
  const trimmedName = typeof input.name === 'string' ? input.name.trim() : '';

  if (trimmedName.length < 1 || trimmedName.length > 80) {
    errors.push('Name must be between 1 and 80 characters.');
  }
  if (!Number.isFinite(input.age) || input.age < 13 || input.age > 110) {
    errors.push('Age must be between 13 and 110 years.');
  }
  if (!Number.isFinite(input.heightCm) || input.heightCm < 90 || input.heightCm > 260) {
    errors.push('Height must be between 90 and 260 cm.');
  }
  if (!Number.isFinite(input.weightKg) || input.weightKg < 20 || input.weightKg > 350) {
    errors.push('Weight must be between 20 and 350 kg.');
  }
  if (!Number.isFinite(input.targetWeightKg) || input.targetWeightKg < 20 || input.targetWeightKg > 350) {
    errors.push('Target weight must be between 20 and 350 kg.');
  }
  if (!VALID_GOALS.includes(input.fitnessGoal as FitnessGoal)) {
    errors.push('Invalid fitness goal selected.');
  }
  if (!VALID_EXPERIENCE.includes(input.experienceLevel as ExperienceLevel)) {
    errors.push('Invalid experience level selected.');
  }
  if (!VALID_LOCATIONS.includes(input.workoutLocation as WorkoutLocation)) {
    errors.push('Invalid workout location selected.');
  }

  const equipment = Array.isArray(input.availableEquipment)
    ? input.availableEquipment
        .map((item) => String(item).trim())
        .filter((item) => item.length > 0 && item.length <= 40)
        .slice(0, 15)
    : [];

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    data: {
      name: trimmedName,
      age: Math.round(input.age),
      heightCm: Math.round(input.heightCm),
      weightKg: Number(input.weightKg.toFixed(1)),
      targetWeightKg: Number(input.targetWeightKg.toFixed(1)),
      fitnessGoal: input.fitnessGoal as FitnessGoal,
      experienceLevel: input.experienceLevel as ExperienceLevel,
      workoutLocation: input.workoutLocation as WorkoutLocation,
      availableEquipment: equipment.length > 0 ? equipment : ['Bodyweight'],
    },
  };
}

export function validateProgressInput(input: {
  date: string;
  weightKg: number;
  heightCm: number;
  waterLiters: number;
  workoutsCompleted: number;
  weeklyActivityMinutes: number;
  notes?: string;
}): ValidationResult<{
  date: string;
  weightKg: number;
  heightCm: number;
  waterLiters: number;
  workoutsCompleted: number;
  weeklyActivityMinutes: number;
  notes?: string;
}> {
  const errors: string[] = [];
  const dateStr = typeof input.date === 'string' ? input.date.trim() : '';

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    errors.push('Date must be in YYYY-MM-DD format.');
  }
  if (!Number.isFinite(input.weightKg) || input.weightKg < 20 || input.weightKg > 350) {
    errors.push('Weight must be between 20 and 350 kg.');
  }
  if (!Number.isFinite(input.heightCm) || input.heightCm < 90 || input.heightCm > 260) {
    errors.push('Height must be between 90 and 260 cm.');
  }
  if (!Number.isFinite(input.waterLiters) || input.waterLiters < 0 || input.waterLiters > 20) {
    errors.push('Daily water intake must be between 0 and 20 liters.');
  }
  if (!Number.isFinite(input.workoutsCompleted) || input.workoutsCompleted < 0 || input.workoutsCompleted > 21) {
    errors.push('Workouts completed must be between 0 and 21.');
  }
  if (
    !Number.isFinite(input.weeklyActivityMinutes) ||
    input.weeklyActivityMinutes < 0 ||
    input.weeklyActivityMinutes > 2000
  ) {
    errors.push('Weekly activity minutes must be between 0 and 2000.');
  }

  const notes = typeof input.notes === 'string' ? input.notes.trim().slice(0, 300) : undefined;

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    data: {
      date: dateStr,
      weightKg: Number(input.weightKg.toFixed(1)),
      heightCm: Math.round(input.heightCm),
      waterLiters: Number(input.waterLiters.toFixed(1)),
      workoutsCompleted: Math.round(input.workoutsCompleted),
      weeklyActivityMinutes: Math.round(input.weeklyActivityMinutes),
      ...(notes ? { notes } : {}),
    },
  };
}

export function validateWorkoutConfig(input: {
  fitnessGoal: string;
  experienceLevel: string;
  workoutLocation: string;
  availableEquipment: string[];
  daysPerWeek: number;
  durationMinutes: number;
}): ValidationResult<{
  fitnessGoal: FitnessGoal;
  experienceLevel: ExperienceLevel;
  workoutLocation: WorkoutLocation;
  availableEquipment: string[];
  daysPerWeek: number;
  durationMinutes: number;
}> {
  const errors: string[] = [];

  if (!VALID_GOALS.includes(input.fitnessGoal as FitnessGoal)) {
    errors.push('Please select a valid fitness goal.');
  }
  if (!VALID_EXPERIENCE.includes(input.experienceLevel as ExperienceLevel)) {
    errors.push('Please select a valid experience level.');
  }
  if (!VALID_LOCATIONS.includes(input.workoutLocation as WorkoutLocation)) {
    errors.push('Please select home or gym.');
  }
  if (!Number.isFinite(input.daysPerWeek) || input.daysPerWeek < 1 || input.daysPerWeek > 7) {
    errors.push('Days per week must be between 1 and 7.');
  }
  if (!Number.isFinite(input.durationMinutes) || input.durationMinutes < 15 || input.durationMinutes > 180) {
    errors.push('Workout duration must be between 15 and 180 minutes.');
  }

  const equipment = Array.isArray(input.availableEquipment)
    ? input.availableEquipment.map((e) => String(e).trim()).filter(Boolean).slice(0, 15)
    : [];

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    data: {
      fitnessGoal: input.fitnessGoal as FitnessGoal,
      experienceLevel: input.experienceLevel as ExperienceLevel,
      workoutLocation: input.workoutLocation as WorkoutLocation,
      availableEquipment: equipment.length > 0 ? equipment : ['Bodyweight'],
      daysPerWeek: Math.round(input.daysPerWeek),
      durationMinutes: Math.round(input.durationMinutes),
    },
  };
}

export function validateNutritionInput(input: {
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: string;
  goal: string;
}): ValidationResult<{
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: NutritionGoal;
}> {
  const errors: string[] = [];
  if (!Number.isFinite(input.age) || input.age < 13 || input.age > 110) {
    errors.push('Age must be between 13 and 110.');
  }
  if (!Number.isFinite(input.heightCm) || input.heightCm < 90 || input.heightCm > 260) {
    errors.push('Height must be between 90 and 260 cm.');
  }
  if (!Number.isFinite(input.weightKg) || input.weightKg < 20 || input.weightKg > 350) {
    errors.push('Weight must be between 20 and 350 kg.');
  }
  if (!VALID_ACTIVITY.includes(input.activityLevel as ActivityLevel)) {
    errors.push('Select a valid activity level.');
  }
  if (!VALID_NUTRITION_GOALS.includes(input.goal as NutritionGoal)) {
    errors.push('Select a valid nutrition goal.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    data: {
      age: Math.round(input.age),
      heightCm: Math.round(input.heightCm),
      weightKg: Number(input.weightKg.toFixed(1)),
      activityLevel: input.activityLevel as ActivityLevel,
      goal: input.goal as NutritionGoal,
    },
  };
}
