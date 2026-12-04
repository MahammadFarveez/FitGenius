export type FitnessGoal = 'muscle_gain' | 'weight_loss' | 'strength' | 'general_fitness';
export type NutritionGoal = 'muscle_gain' | 'fat_loss' | 'maintenance';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type WorkoutLocation = 'home' | 'gym';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type MuscleGroup = 'Chest' | 'Back' | 'Shoulders' | 'Biceps' | 'Triceps' | 'Legs' | 'Abs & Core';

export interface UserProfile {
  uid?: string;
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  fitnessGoal: FitnessGoal;
  experienceLevel: ExperienceLevel;
  workoutLocation: WorkoutLocation;
  availableEquipment: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string;
  restSeconds: number;
  instructions: string;
  difficulty: ExperienceLevel;
}

export interface WorkoutDay {
  dayNumber: number;
  dayTitle: string;
  focus: string;
  warmup: string;
  exercises: WorkoutExercise[];
}

export interface WorkoutPlan {
  id: string;
  title: string;
  fitnessGoal: FitnessGoal;
  experienceLevel: ExperienceLevel;
  workoutLocation: WorkoutLocation;
  daysPerWeek: number;
  durationMinutes: number;
  days: WorkoutDay[];
  completedExerciseIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatsGrams: number;
  goalLabel: string;
  safetyApplied: boolean;
}

export interface IndianFoodItem {
  id: string;
  name: string;
  category: 'Protein' | 'Carbs' | 'Dairy' | 'Legumes' | 'Fruit' | 'Balanced Meal';
  servingSize: string;
  approxCalories: number;
  approxProteinG: number;
  approxCarbsG: number;
  approxFatsG: number;
  costTier: 'Budget' | 'Moderate';
  vegetarian: boolean;
  notes: string;
}

export interface MealPlanItem {
  name: string;
  portion: string;
  approxCalories: number;
  approxProteinG: number;
  approxCarbsG: number;
  approxFatsG: number;
}

export interface DailyMealSlot {
  mealType: string;
  title: string;
  items: MealPlanItem[];
  totalCalories: number;
  totalProteinG: number;
}

export interface GeneratedMealPlan {
  summary: string;
  meals: DailyMealSlot[];
  totalApproxCalories: number;
  totalApproxProteinG: number;
  estimateDisclaimer: string;
  safetyNote: string;
}

export interface ProgressEntry {
  id: string;
  date: string;
  weightKg: number;
  heightCm: number;
  waterLiters: number;
  workoutsCompleted: number;
  weeklyActivityMinutes: number;
  notes?: string;
  createdAt: string;
}

export interface ExerciseLibraryItem {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  targetedMuscles: string[];
  equipment: string;
  difficulty: ExperienceLevel;
  instructions: string[];
  commonMistakes: string[];
  alternatives: string[];
}

export interface AIAlternativeSuggestion {
  name: string;
  targetMuscles: string;
  equipment: string;
  whyItFits: string;
  formCue: string;
}

export type AppSection =
  | 'dashboard'
  | 'chat'
  | 'workouts'
  | 'nutrition'
  | 'progress'
  | 'library'
  | 'profile';
