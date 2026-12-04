import React, { useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  Clock,
  Dumbbell,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  ExperienceLevel,
  FitnessGoal,
  UserProfile,
  WorkoutLocation,
  WorkoutPlan,
} from '../types/fitness';
import { formatGoalLabel } from '../utils/fitnessMath';
import { validateWorkoutConfig } from '../utils/validation';

interface WorkoutGeneratorViewProps {
  profile: UserProfile;
  savedPlans: WorkoutPlan[];
  onGeneratePlan: (config: {
    fitnessGoal: FitnessGoal;
    experienceLevel: ExperienceLevel;
    workoutLocation: WorkoutLocation;
    availableEquipment: string[];
    daysPerWeek: number;
    durationMinutes: number;
  }) => Promise<WorkoutPlan>;
  onSavePlan: (plan: WorkoutPlan) => Promise<void>;
  onToggleExercise: (plan: WorkoutPlan, exerciseId: string) => Promise<void>;
  onDeletePlan: (planId: string) => Promise<void>;
}

const EQUIPMENT_OPTIONS = [
  'Bodyweight',
  'Dumbbells',
  'Resistance Bands',
  'Pull-up Bar',
  'Barbell',
  'Kettlebell',
  'Bench',
  'Cables / Gym Machine',
];

export function WorkoutGeneratorView({
  profile,
  savedPlans,
  onGeneratePlan,
  onSavePlan,
  onToggleExercise,
  onDeletePlan,
}: WorkoutGeneratorViewProps) {
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>(profile.fitnessGoal);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(profile.experienceLevel);
  const [workoutLocation, setWorkoutLocation] = useState<WorkoutLocation>(profile.workoutLocation);
  const [availableEquipment, setAvailableEquipment] = useState<string[]>(
    profile.availableEquipment.length > 0 ? profile.availableEquipment : ['Bodyweight', 'Dumbbells']
  );
  const [daysPerWeek, setDaysPerWeek] = useState<number>(4);
  const [durationMinutes, setDurationMinutes] = useState<number>(45);

  const [draftPlan, setDraftPlan] = useState<WorkoutPlan | null>(null);
  const [selectedSavedId, setSelectedSavedId] = useState<string | null>(
    savedPlans[0]?.id ?? null
  );
  const [activeDayIndex, setActiveDayIndex] = useState<number>(0);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const activePlan =
    draftPlan ?? savedPlans.find((p) => p.id === selectedSavedId) ?? savedPlans[0] ?? null;

  const isDraftUnsaved =
    Boolean(draftPlan) && !savedPlans.some((p) => p.id === draftPlan?.id);

  const toggleEquipment = (item: string) => {
    setAvailableEquipment((prev) =>
      prev.includes(item) ? prev.filter((e) => e !== item) : [...prev, item]
    );
  };

  const handleGenerate = async () => {
    setError(null);
    setSaveFeedback(null);

    const check = validateWorkoutConfig({
      fitnessGoal,
      experienceLevel,
      workoutLocation,
      availableEquipment,
      daysPerWeek,
      durationMinutes,
    });
    if (!check.ok || !check.data) {
      setError(check.errors.join(' '));
      return;
    }

    setGenerating(true);
    try {
      const plan = await onGeneratePlan(check.data);
      setDraftPlan(plan);
      setActiveDayIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate workout plan.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!activePlan || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSavePlan(activePlan);
      setSelectedSavedId(activePlan.id);
      setDraftPlan(null);
      setSaveFeedback('Workout plan saved to your workspace.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save workout plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleExerciseToggle = async (exerciseId: string) => {
    if (!activePlan) return;
    if (isDraftUnsaved && draftPlan) {
      const nextCompleted = draftPlan.completedExerciseIds.includes(exerciseId)
        ? draftPlan.completedExerciseIds.filter((id) => id !== exerciseId)
        : [...draftPlan.completedExerciseIds, exerciseId];
      setDraftPlan({ ...draftPlan, completedExerciseIds: nextCompleted });
      return;
    }
    try {
      setError(null);
      await onToggleExercise(activePlan, exerciseId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update exercise completion.');
    }
  };

  const handleDeletePlan = async (planId: string) => {
    try {
      setError(null);
      await onDeletePlan(planId);
      if (selectedSavedId === planId) {
        setSelectedSavedId(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete workout plan.');
    }
  };

  const currentDay = activePlan?.days[activeDayIndex] ?? activePlan?.days[0];
  const totalExercises = activePlan
    ? activePlan.days.reduce((sum, d) => sum + d.exercises.length, 0)
    : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Configuration Sidebar */}
      <section className="lg:col-span-4 space-y-5">
        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="font-display font-semibold text-base text-zinc-100">
              AI Workout Builder
            </h2>
            <p className="text-xs text-zinc-400">
              Configure your split and let Gemini build your weekly routine.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="wg-goal" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Fitness Goal
              </label>
              <select
                id="wg-goal"
                value={fitnessGoal}
                onChange={(e) => setFitnessGoal(e.target.value as FitnessGoal)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="muscle_gain">Muscle Gain</option>
                <option value="weight_loss">Weight Loss</option>
                <option value="strength">Strength</option>
                <option value="general_fitness">General Fitness</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="wg-exp" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Experience
                </label>
                <select
                  id="wg-exp"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label htmlFor="wg-loc" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Location
                </label>
                <select
                  id="wg-loc"
                  value={workoutLocation}
                  onChange={(e) => setWorkoutLocation(e.target.value as WorkoutLocation)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="home">Home</option>
                  <option value="gym">Gym</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="wg-days" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Days / Week
                </label>
                <input
                  id="wg-days"
                  type="number"
                  min={1}
                  max={7}
                  value={daysPerWeek}
                  onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="wg-duration" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Duration (min)
                </label>
                <input
                  id="wg-duration"
                  type="number"
                  min={15}
                  max={180}
                  step={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-zinc-300 mb-2">
                Available Equipment
              </span>
              <div className="grid grid-cols-2 gap-2">
                {EQUIPMENT_OPTIONS.map((item) => {
                  const selected = availableEquipment.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleEquipment(item)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer truncate ${
                        selected
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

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
            onClick={handleGenerate}
            disabled={generating}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
            <span>
              {generating
                ? 'Generating Plan...'
                : activePlan
                  ? 'Generate Another Plan'
                  : 'Generate Workout Plan'}
            </span>
          </button>
        </div>

        {/* Saved Plans List */}
        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-3">
          <h3 className="font-display font-semibold text-sm text-zinc-100">
            Saved Workout Plans ({savedPlans.length})
          </h3>
          {savedPlans.length === 0 ? (
            <p className="text-xs text-zinc-500">
              Generate a plan and click Save to store it here.
            </p>
          ) : (
            <div className="space-y-2">
              {savedPlans.map((plan) => {
                const isSelected = !draftPlan && activePlan?.id === plan.id;
                return (
                  <div
                    key={plan.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/35'
                        : 'bg-zinc-900 border-zinc-800/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setDraftPlan(null);
                        setSelectedSavedId(plan.id);
                        setActiveDayIndex(0);
                        setSaveFeedback(null);
                      }}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-zinc-100 truncate">
                        {plan.title}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {plan.daysPerWeek} days · {plan.durationMinutes} min ·{' '}
                        {formatGoalLabel(plan.fitnessGoal)}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${plan.title}`}
                      onClick={() => void handleDeletePlan(plan.id)}
                      className="p-1.5 text-zinc-500 hover:text-red-400 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Active Plan Viewer */}
      <section className="lg:col-span-8 space-y-5">
        {activePlan ? (
          <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800/80 pb-5">
              <div className="space-y-1">
                <div className="text-xs text-emerald-400 font-medium">
                  {formatGoalLabel(activePlan.fitnessGoal)} · {activePlan.experienceLevel} ·{' '}
                  {activePlan.workoutLocation === 'gym' ? 'Gym' : 'Home'}
                </div>
                <h2 className="font-display text-xl font-bold text-zinc-100">
                  {activePlan.title}
                </h2>
                <div className="text-xs text-zinc-400 font-mono tabular-nums">
                  {activePlan.completedExerciseIds.length} / {totalExercises} exercises completed
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isDraftUnsaved && (
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <BookmarkCheck className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save Workout Plan'}</span>
                  </button>
                )}
              </div>
            </div>

            {saveFeedback && (
              <div className="px-4 py-2.5 rounded-lg bg-emerald-950/50 border border-emerald-700/50 text-xs text-emerald-200">
                {saveFeedback}
              </div>
            )}

            {/* Day Selector Tabs */}
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Workout days">
              {activePlan.days.map((day, idx) => {
                const selected = idx === activeDayIndex;
                return (
                  <button
                    key={day.dayNumber}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveDayIndex(idx)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white'
                    }`}
                  >
                    Day {day.dayNumber}
                  </button>
                );
              })}
            </div>

            {/* Selected Day Details */}
            {currentDay && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-semibold text-zinc-100">
                    {currentDay.dayTitle}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Focus: {currentDay.focus} · Warm-up: {currentDay.warmup}
                  </p>
                </div>

                <div className="divide-y divide-zinc-800/80 border border-zinc-800/80 rounded-xl overflow-hidden bg-zinc-950/40">
                  {currentDay.exercises.map((ex) => {
                    const completed = activePlan.completedExerciseIds.includes(ex.id);
                    return (
                      <div key={ex.id} className="p-4 sm:p-5 flex items-start gap-4">
                        <button
                          type="button"
                          onClick={() => void handleExerciseToggle(ex.id)}
                          aria-label={`Mark ${ex.name} as ${completed ? 'incomplete' : 'completed'}`}
                          className="mt-0.5 text-emerald-400 hover:text-emerald-300 cursor-pointer shrink-0"
                        >
                          {completed ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : (
                            <Circle className="w-5 h-5 text-zinc-600" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h4
                              className={`font-semibold text-sm sm:text-base ${
                                completed ? 'line-through text-zinc-500' : 'text-zinc-100'
                              }`}
                            >
                              {ex.name}
                            </h4>
                            <div className="text-xs text-zinc-400 font-mono tabular-nums flex items-center gap-3">
                              <span>
                                {ex.sets} sets × {ex.reps}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-zinc-500" />
                                {ex.restSeconds}s rest
                              </span>
                            </div>
                          </div>

                          <div className="text-xs text-emerald-400/90">
                            {ex.muscleGroup} · {ex.difficulty}
                          </div>
                          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                            {ex.instructions}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-10 text-center space-y-3">
            <Dumbbell className="w-8 h-8 text-emerald-400 mx-auto" />
            <h3 className="font-display text-lg font-semibold text-zinc-100">
              No Workout Plan Selected
            </h3>
            <p className="text-sm text-zinc-400 max-w-md mx-auto">
              Choose your fitness goal, experience level, and equipment on the left, then generate a personalized weekly workout schedule.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
