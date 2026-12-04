import React, { useMemo, useState } from 'react';
import { AlertCircle, Info, Sparkles, Utensils } from 'lucide-react';
import { INDIAN_FOOD_DATABASE } from '../data/indianFoods';
import type {
  ActivityLevel,
  GeneratedMealPlan,
  NutritionGoal,
  UserProfile,
} from '../types/fitness';
import {
  calculateNutritionTargets,
  mapFitnessGoalToNutritionGoal,
} from '../utils/fitnessMath';
import { validateNutritionInput } from '../utils/validation';

interface NutritionViewProps {
  profile: UserProfile;
  onGenerateMealPlan: (payload: {
    age: number;
    heightCm: number;
    weightKg: number;
    activityLevel: ActivityLevel;
    goal: NutritionGoal;
    dietaryPreference: 'all' | 'vegetarian' | 'eggetarian';
  }) => Promise<{ mealPlan: GeneratedMealPlan }>;
}

export function NutritionView({ profile, onGenerateMealPlan }: NutritionViewProps) {
  const [age, setAge] = useState<number>(profile.age);
  const [heightCm, setHeightCm] = useState<number>(profile.heightCm);
  const [weightKg, setWeightKg] = useState<number>(profile.weightKg);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [goal, setGoal] = useState<NutritionGoal>(
    mapFitnessGoalToNutritionGoal(profile.fitnessGoal)
  );
  const [dietaryPreference, setDietaryPreference] = useState<'all' | 'vegetarian' | 'eggetarian'>(
    'all'
  );
  const [foodFilter, setFoodFilter] = useState<'all' | 'veg'>('all');

  const [mealPlan, setMealPlan] = useState<GeneratedMealPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validation = useMemo(
    () => validateNutritionInput({ age, heightCm, weightKg, activityLevel, goal }),
    [age, heightCm, weightKg, activityLevel, goal]
  );

  const targets = useMemo(() => {
    if (!validation.ok || !validation.data) return null;
    return calculateNutritionTargets(validation.data);
  }, [validation]);

  const filteredFoods = useMemo(
    () =>
      INDIAN_FOOD_DATABASE.filter((food) =>
        foodFilter === 'veg' ? food.vegetarian : true
      ),
    [foodFilter]
  );

  const handleGenerateMealPlan = async () => {
    setError(null);
    if (!validation.ok || !validation.data) {
      setError(validation.errors.join(' '));
      return;
    }

    setLoading(true);
    try {
      const res = await onGenerateMealPlan({
        ...validation.data,
        dietaryPreference,
      });
      setMealPlan(res.mealPlan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate meal plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Estimate Disclaimer */}
      <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl px-4 py-3 flex items-start gap-3 text-xs text-zinc-300">
        <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <p>
          All calorie, macronutrient, and food portion values shown below are{' '}
          <strong className="text-zinc-100">approximate estimates</strong> for educational fitness planning, not exact laboratory measurements. Consult a registered dietitian or physician for clinical dietary needs.
        </p>
      </div>

      {/* Calculator & Targets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-[#121517] border border-zinc-800/80 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display font-semibold text-base text-zinc-100">
              Calorie &amp; Protein Estimator
            </h2>
            <p className="text-xs text-zinc-400">
              Select your body metrics, activity level, and target phase.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="nut-age" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Age
              </label>
              <input
                id="nut-age"
                type="number"
                min={13}
                max={110}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="nut-height" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Height (cm)
              </label>
              <input
                id="nut-height"
                type="number"
                min={90}
                max={260}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="nut-weight" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Weight (kg)
              </label>
              <input
                id="nut-weight"
                type="number"
                min={20}
                max={350}
                step={0.5}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="nut-activity" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Activity Level
              </label>
              <select
                id="nut-activity"
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="sedentary">Sedentary (Desk / Minimal)</option>
                <option value="light">Light (1–2 workouts/wk)</option>
                <option value="moderate">Moderate (3–4 workouts/wk)</option>
                <option value="active">Active (5–6 workouts/wk)</option>
                <option value="very_active">Very Active (Daily training)</option>
              </select>
            </div>

            <div>
              <label htmlFor="nut-diet" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Meal Plan Style
              </label>
              <select
                id="nut-diet"
                value={dietaryPreference}
                onChange={(e) =>
                  setDietaryPreference(e.target.value as 'all' | 'vegetarian' | 'eggetarian')
                }
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="all">Standard (Eggs, Chicken, Fish, Veg)</option>
                <option value="eggetarian">Eggetarian (Eggs + Vegetarian)</option>
                <option value="vegetarian">Strictly Vegetarian</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-2">Nutrition Goal</span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'muscle_gain', label: 'Muscle Gain' },
                { id: 'fat_loss', label: 'Fat Loss' },
                { id: 'maintenance', label: 'Maintenance' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setGoal(item.id as NutritionGoal)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    goal === item.id
                      ? 'bg-emerald-500 text-zinc-950 border-emerald-500'
                      : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {!validation.ok && (
            <div className="p-3 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-200">
              {validation.errors.join(' ')}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-200 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerateMealPlan}
            disabled={loading || !validation.ok}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{loading ? 'Creating Indian Meal Plan...' : 'Generate Daily Indian Meal Plan'}</span>
          </button>
        </section>

        {/* Estimated Targets & Visual Anchor */}
        <section className="lg:col-span-7 bg-[#121517] border border-zinc-800/80 rounded-xl p-6 flex flex-col justify-between gap-6">
          <div className="grid sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-7 space-y-4">
              <div>
                <div className="text-xs text-emerald-400 font-medium">
                  Estimated Daily Requirements ({targets?.goalLabel ?? '—'})
                </div>
                <div className="text-3xl font-bold font-mono tabular-nums text-zinc-100 mt-1">
                  ~{targets?.targetCalories ?? '—'} kcal / day
                </div>
                <p className="text-xs text-zinc-400 font-mono tabular-nums mt-1">
                  Est. BMR: {targets?.bmr ?? '—'} kcal · Est. Maintenance: {targets?.tdee ?? '—'} kcal
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-zinc-800/80">
                <div>
                  <div className="text-xs text-zinc-400">Est. Protein</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-emerald-400">
                    ~{targets?.proteinGrams ?? '—'} g
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-400">Est. Carbs</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-zinc-100">
                    ~{targets?.carbsGrams ?? '—'} g
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-400">Est. Fats</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-zinc-100">
                    ~{targets?.fatsGrams ?? '—'} g
                  </div>
                </div>
              </div>

              {targets?.safetyApplied && (
                <p className="text-xs text-amber-300 bg-amber-950/40 border border-amber-800/60 rounded-lg px-3 py-2">
                  Safety floor applied: calories were kept at a minimum of 1,400 kcal/day to prevent extreme deficits.
                </p>
              )}
            </div>

            <div className="sm:col-span-5">
              <div className="aspect-[4/3] rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900">
                <img
                  src="/src/assets/images/indian_nutrition_bowl_1796345798952.jpg"
                  alt="Balanced Indian high-protein plate with dal, paneer, rice, eggs, and banana"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {mealPlan ? (
            <div className="border-t border-zinc-800/80 pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-semibold text-base text-zinc-100">
                  AI Suggested Daily Indian Meal Plan
                </h3>
                <div className="text-xs font-mono tabular-nums text-emerald-400">
                  Est. Total: ~{mealPlan.totalApproxCalories} kcal · ~{mealPlan.totalApproxProteinG} g protein
                </div>
              </div>
              <p className="text-xs text-zinc-400">{mealPlan.summary}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {mealPlan.meals.map((slot) => (
                  <div
                    key={slot.mealType}
                    className="p-4 rounded-lg bg-zinc-900/70 border border-zinc-800/80 space-y-2"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-emerald-400">
                        {slot.mealType}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-zinc-400">
                        ~{slot.totalCalories} kcal · ~{slot.totalProteinG}g P
                      </span>
                    </div>
                    <div className="text-sm font-medium text-zinc-100">{slot.title}</div>
                    <ul className="space-y-1 text-xs text-zinc-400">
                      {slot.items.map((item, idx) => (
                        <li key={idx} className="flex justify-between gap-2">
                          <span className="truncate">
                            {item.name} ({item.portion})
                          </span>
                          <span className="font-mono tabular-nums shrink-0 text-zinc-300">
                            ~{item.approxProteinG}g P
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-zinc-500">
                {mealPlan.estimateDisclaimer} {mealPlan.safetyNote}
              </p>
            </div>
          ) : (
            <div className="border-t border-zinc-800/80 pt-5 flex items-center gap-3 text-xs text-zinc-400">
              <Utensils className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Click &ldquo;Generate Daily Indian Meal Plan&rdquo; to get a personalized full-day meal schedule built around affordable Indian staples.
              </span>
            </div>
          )}
        </section>
      </div>

      {/* Affordable Indian Food Catalog */}
      <section className="bg-[#121517] border border-zinc-800/80 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-semibold text-base text-zinc-100">
              Affordable Indian Protein &amp; Energy Staples (Approximate Values)
            </h3>
            <p className="text-xs text-zinc-400">
              Reference values vary by cooking oil, brand, and serving weight.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-zinc-900 border border-zinc-800 rounded-lg">
            <button
              type="button"
              onClick={() => setFoodFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                foodFilter === 'all' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              All Foods
            </button>
            <button
              type="button"
              onClick={() => setFoodFilter('veg')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                foodFilter === 'veg' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Vegetarian Only
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 text-xs">
                <th className="py-2.5 pr-4 font-medium">Food Item</th>
                <th className="py-2.5 px-3 font-medium">Serving</th>
                <th className="py-2.5 px-3 font-medium text-right">Est. Calories</th>
                <th className="py-2.5 px-3 font-medium text-right">Est. Protein</th>
                <th className="py-2.5 px-3 font-medium text-right">Est. Carbs</th>
                <th className="py-2.5 pl-3 font-medium">Diet &amp; Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {filteredFoods.map((food) => (
                <tr key={food.id} className="hover:bg-zinc-900/50">
                  <td className="py-3 pr-4 font-medium text-zinc-100 whitespace-nowrap">
                    {food.name}
                  </td>
                  <td className="py-3 px-3 text-zinc-400 whitespace-nowrap">{food.servingSize}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-200 whitespace-nowrap">
                    ~{food.approxCalories} kcal
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-400 whitespace-nowrap">
                    ~{food.approxProteinG} g
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                    ~{food.approxCarbsG} g
                  </td>
                  <td className="py-3 pl-3 text-xs text-zinc-400">
                    {food.vegetarian ? 'Veg' : 'Non-Veg'} · {food.costTier} · {food.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
