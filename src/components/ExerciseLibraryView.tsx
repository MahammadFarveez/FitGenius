import React, { useMemo, useState } from 'react';
import { AlertCircle, Search, Sparkles } from 'lucide-react';
import { EXERCISE_LIBRARY } from '../data/exercises';
import type {
  AIAlternativeSuggestion,
  ExerciseLibraryItem,
  ExperienceLevel,
  MuscleGroup,
  UserProfile,
} from '../types/fitness';

interface ExerciseLibraryViewProps {
  profile: UserProfile;
  onAskAlternatives: (payload: {
    exerciseName: string;
    targetMuscles: string[];
    availableEquipment: string[];
    experienceLevel: ExperienceLevel;
    reason?: string;
  }) => Promise<AIAlternativeSuggestion[]>;
}

const MUSCLE_GROUPS: Array<'All' | MuscleGroup> = [
  'All',
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Abs & Core',
];

const EQUIPMENT_FILTERS = [
  'All',
  'Bodyweight',
  'Dumbbells',
  'Barbell',
  'Pull-up Bar',
  'Resistance Bands',
  'Cables / Gym Machine',
];

export function ExerciseLibraryView({
  profile,
  onAskAlternatives,
}: ExerciseLibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<'All' | MuscleGroup>('All');
  const [equipmentFilter, setEquipmentFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | ExperienceLevel>('All');

  const [selectedExercise, setSelectedExercise] = useState<ExerciseLibraryItem>(
    EXERCISE_LIBRARY[0]
  );
  const [customEquipment, setCustomEquipment] = useState<string>(
    profile.availableEquipment.join(', ') || 'Dumbbells, Bodyweight'
  );
  const [swapReason, setSwapReason] = useState('');
  const [aiAlternatives, setAiAlternatives] = useState<AIAlternativeSuggestion[]>([]);
  const [loadingAlt, setLoadingAlt] = useState(false);
  const [altError, setAltError] = useState<string | null>(null);

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EXERCISE_LIBRARY.filter((ex) => {
      if (muscleFilter !== 'All' && ex.muscleGroup !== muscleFilter) return false;
      if (equipmentFilter !== 'All' && ex.equipment !== equipmentFilter) return false;
      if (difficultyFilter !== 'All' && ex.difficulty !== difficultyFilter) return false;
      if (q) {
        const hay = `${ex.name} ${ex.muscleGroup} ${ex.targetedMuscles.join(' ')} ${ex.equipment}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, muscleFilter, equipmentFilter, difficultyFilter]);

  const handleSelectExercise = (ex: ExerciseLibraryItem) => {
    setSelectedExercise(ex);
    setAiAlternatives([]);
    setAltError(null);
  };

  const handleFindAlternatives = async () => {
    setAltError(null);
    setLoadingAlt(true);
    try {
      const equipList = customEquipment
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const suggestions = await onAskAlternatives({
        exerciseName: selectedExercise.name,
        targetMuscles: selectedExercise.targetedMuscles,
        availableEquipment: equipList.length > 0 ? equipList : ['Bodyweight'],
        experienceLevel: profile.experienceLevel,
        reason: swapReason.trim() || undefined,
      });
      setAiAlternatives(suggestions);
    } catch (err) {
      setAltError(err instanceof Error ? err.message : 'Unable to fetch AI alternatives.');
    } finally {
      setLoadingAlt(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Toolbar */}
      <section className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <label htmlFor="ex-search" className="sr-only">
              Search exercises
            </label>
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="ex-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exercises, muscles, or equipment..."
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="ex-equip-filter" className="sr-only">
              Filter by equipment
            </label>
            <select
              id="ex-equip-filter"
              value={equipmentFilter}
              onChange={(e) => setEquipmentFilter(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              {EQUIPMENT_FILTERS.map((eq) => (
                <option key={eq} value={eq}>
                  {eq === 'All' ? 'All Equipment' : eq}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="ex-diff-filter" className="sr-only">
              Filter by difficulty
            </label>
            <select
              id="ex-diff-filter"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as 'All' | ExperienceLevel)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="All">All Difficulty Levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>

        {/* Muscle Group Filter Buttons */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by muscle group">
          {MUSCLE_GROUPS.map((group) => {
            const active = muscleFilter === group;
            return (
              <button
                key={group}
                type="button"
                onClick={() => setMuscleFilter(group)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500 text-zinc-950 font-semibold'
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white'
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>
      </section>

      {/* Split Master-Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Exercise List */}
        <section className="lg:col-span-5 space-y-2.5 max-h-[72vh] overflow-y-auto pr-1">
          <div className="text-xs text-zinc-400 px-1">
            Showing {filteredExercises.length} of {EXERCISE_LIBRARY.length} exercises
          </div>
          {filteredExercises.length === 0 ? (
            <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-6 text-center text-xs text-zinc-400">
              No exercises match your filters. Try clearing the search query or selecting All Equipment.
            </div>
          ) : (
            filteredExercises.map((ex) => {
              const selected = selectedExercise.id === ex.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => handleSelectExercise(ex)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                    selected
                      ? 'bg-emerald-500/10 border-emerald-500/45'
                      : 'bg-[#121517] border-zinc-800/80 hover:border-zinc-700'
                  }`}
                >
                  <div className="font-semibold text-sm text-zinc-100">{ex.name}</div>
                  <div className="text-xs text-zinc-400">
                    {ex.muscleGroup} · {ex.equipment} · {ex.difficulty}
                  </div>
                </button>
              );
            })
          )}
        </section>

        {/* Exercise Detail & AI Alternative Finder */}
        <section className="lg:col-span-7 bg-[#121517] border border-zinc-800/80 rounded-xl p-6 space-y-6">
          <div className="border-b border-zinc-800/80 pb-4 space-y-1.5">
            <div className="text-xs font-medium text-emerald-400">
              {selectedExercise.muscleGroup} · {selectedExercise.equipment} ·{' '}
              {selectedExercise.difficulty}
            </div>
            <h2 className="font-display text-2xl font-bold text-zinc-100">
              {selectedExercise.name}
            </h2>
            <p className="text-xs text-zinc-400">
              Targeted Muscles: {selectedExercise.targetedMuscles.join(', ')}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-display font-semibold text-sm text-zinc-100">
              Step-by-Step Instructions
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 text-sm text-zinc-300 leading-relaxed">
              {selectedExercise.instructions.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="space-y-2">
            <h3 className="font-display font-semibold text-sm text-zinc-100">
              Common Mistakes to Avoid
            </h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-zinc-400">
              {selectedExercise.commonMistakes.map((mistake, i) => (
                <li key={i}>{mistake}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-display font-semibold text-sm text-zinc-100">
              Standard Alternatives
            </h3>
            <p className="text-sm text-zinc-300">
              {selectedExercise.alternatives.join(' · ')}
            </p>
          </div>

          {/* AI Alternative Finder */}
          <div className="border-t border-zinc-800/80 pt-5 space-y-4">
            <div>
              <h3 className="font-display font-semibold text-base text-zinc-100">
                Ask AI for Equipment-Based Alternatives
              </h3>
              <p className="text-xs text-zinc-400">
                Tell FitGenius AI what equipment you have or any movement limitation.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="alt-equip" className="block text-xs font-medium text-zinc-300 mb-1">
                  Your Available Equipment
                </label>
                <input
                  id="alt-equip"
                  type="text"
                  value={customEquipment}
                  onChange={(e) => setCustomEquipment(e.target.value)}
                  placeholder="e.g., Dumbbells, Resistance Bands"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="alt-reason" className="block text-xs font-medium text-zinc-300 mb-1">
                  Reason or Constraint (optional)
                </label>
                <input
                  id="alt-reason"
                  type="text"
                  value={swapReason}
                  onChange={(e) => setSwapReason(e.target.value)}
                  placeholder="e.g., No bench or wrist discomfort"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {altError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-200 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                <span>{altError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleFindAlternatives}
              disabled={loadingAlt}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{loadingAlt ? 'Finding Alternatives...' : 'Find Alternatives with AI'}</span>
            </button>

            {aiAlternatives.length > 0 && (
              <div className="space-y-3 pt-2">
                {aiAlternatives.map((alt, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-lg bg-zinc-900/70 border border-zinc-800 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-sm text-zinc-100">{alt.name}</span>
                      <span className="text-xs text-emerald-400">
                        {alt.equipment} · {alt.targetMuscles}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300">{alt.whyItFits}</p>
                    <p className="text-xs text-zinc-400">Form cue: {alt.formCue}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
