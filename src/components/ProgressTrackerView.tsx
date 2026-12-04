import React, { useState } from 'react';
import { Activity, AlertCircle, Droplets, Plus, Target, Trash2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ProgressEntry, UserProfile, WorkoutPlan } from '../types/fitness';
import {
  calculateBMI,
  calculateGoalProgress,
  getBMICategory,
  summarizeProgressStats,
} from '../utils/fitnessMath';
import { validateProgressInput } from '../utils/validation';

interface ProgressTrackerViewProps {
  profile: UserProfile;
  logs: ProgressEntry[];
  workoutPlans: WorkoutPlan[];
  onAddLog: (entry: Omit<ProgressEntry, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteLog: (logId: string) => Promise<void>;
}

export function ProgressTrackerView({
  profile,
  logs,
  workoutPlans,
  onAddLog,
  onDeleteLog,
}: ProgressTrackerViewProps) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState<string>(todayStr);
  const [weightKg, setWeightKg] = useState<number>(profile.weightKg);
  const [heightCm, setHeightCm] = useState<number>(profile.heightCm);
  const [waterLiters, setWaterLiters] = useState<number>(2.8);
  const [workoutsCompleted, setWorkoutsCompleted] = useState<number>(4);
  const [weeklyActivityMinutes, setWeeklyActivityMinutes] = useState<number>(180);
  const [notes, setNotes] = useState<string>('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const goalProgress = calculateGoalProgress(logs, profile);
  const stats = summarizeProgressStats(logs, workoutPlans);
  const currentBmi = calculateBMI(goalProgress.currentWeightKg, profile.heightCm);

  const chartData = logs.map((entry) => ({
    date: entry.date.slice(5),
    weightKg: entry.weightKg,
    weeklyActivityMinutes: entry.weeklyActivityMinutes,
    workoutsCompleted: entry.workoutsCompleted,
    waterLiters: entry.waterLiters,
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const check = validateProgressInput({
      date,
      weightKg,
      heightCm,
      waterLiters,
      workoutsCompleted,
      weeklyActivityMinutes,
      notes,
    });

    if (!check.ok || !check.data) {
      setError(check.errors.join(' '));
      return;
    }

    setSubmitting(true);
    try {
      await onAddLog(check.data);
      setNotes('');
      setSuccessMsg('Progress entry saved and charts updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save progress log.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await onDeleteLog(logId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete progress entry.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Statistics Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-1">
          <div className="text-xs text-zinc-400">Latest Weight &amp; BMI</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-100">
            {goalProgress.currentWeightKg} kg
          </div>
          <div className="text-xs text-zinc-500 font-mono tabular-nums">
            BMI {currentBmi} · {getBMICategory(currentBmi)}
          </div>
        </div>

        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-1">
          <div className="text-xs text-zinc-400">Total Workouts Logged</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-400">
            {stats.totalWorkoutsLogged}
          </div>
          <div className="text-xs text-zinc-500 font-mono tabular-nums">
            Plan completion: {stats.planCompletionPercent}%
          </div>
        </div>

        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-1">
          <div className="text-xs text-zinc-400">Avg Weekly Activity</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-100">
            {stats.avgWeeklyMinutes} min
          </div>
          <div className="text-xs text-zinc-500">Across {logs.length} recorded logs</div>
        </div>

        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Droplets className="w-3.5 h-3.5 text-emerald-400" />
            <span>Latest Water Intake</span>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-100">
            {stats.latestWaterLiters} L
          </div>
          <div className="text-xs text-zinc-500">Daily hydration log</div>
        </div>
      </section>

      {/* Entry Form + Goal Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-[#121517] border border-zinc-800/80 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display font-semibold text-base text-zinc-100">
              Log Body &amp; Workout Progress
            </h2>
            <p className="text-xs text-zinc-400">
              Add a new check-in to update your trend charts and profile metrics.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pt-date" className="block text-xs font-medium text-zinc-300 mb-1">
                  Date
                </label>
                <input
                  id="pt-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="pt-weight" className="block text-xs font-medium text-zinc-300 mb-1">
                  Body Weight (kg)
                </label>
                <input
                  id="pt-weight"
                  type="number"
                  step="0.1"
                  min={20}
                  max={350}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pt-height" className="block text-xs font-medium text-zinc-300 mb-1">
                  Height (cm)
                </label>
                <input
                  id="pt-height"
                  type="number"
                  min={90}
                  max={260}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="pt-water" className="block text-xs font-medium text-zinc-300 mb-1">
                  Daily Water (Liters)
                </label>
                <input
                  id="pt-water"
                  type="number"
                  step="0.1"
                  min={0}
                  max={20}
                  value={waterLiters}
                  onChange={(e) => setWaterLiters(Number(e.target.value))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pt-workouts" className="block text-xs font-medium text-zinc-300 mb-1">
                  Workouts Completed
                </label>
                <input
                  id="pt-workouts"
                  type="number"
                  min={0}
                  max={21}
                  value={workoutsCompleted}
                  onChange={(e) => setWorkoutsCompleted(Number(e.target.value))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="pt-minutes" className="block text-xs font-medium text-zinc-300 mb-1">
                  Weekly Activity (min)
                </label>
                <input
                  id="pt-minutes"
                  type="number"
                  min={0}
                  max={2000}
                  value={weeklyActivityMinutes}
                  onChange={(e) => setWeeklyActivityMinutes(Number(e.target.value))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="pt-notes" className="block text-xs font-medium text-zinc-300 mb-1">
                Notes (optional)
              </label>
              <input
                id="pt-notes"
                type="text"
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Energy levels, personal bests, or sleep quality..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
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

            {successMsg && (
              <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-700/60 text-xs text-emerald-200">
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? 'Saving Entry...' : 'Save Progress Entry'}</span>
            </button>
          </form>
        </section>

        {/* Charts Column */}
        <section className="lg:col-span-7 space-y-6">
          {/* Weight Chart */}
          <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-semibold text-base text-zinc-100">
                  Weight Progress Over Time
                </h3>
                <p className="text-xs text-zinc-400 font-mono tabular-nums">
                  Goal progress: {goalProgress.progressPercent}% ({goalProgress.startWeightKg} kg →{' '}
                  {goalProgress.targetWeightKg} kg)
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-mono tabular-nums">
                <Target className="w-4 h-4" />
                <span>
                  {goalProgress.weightDeltaKg >= 0 ? '+' : ''}
                  {goalProgress.weightDeltaKg} kg change
                </span>
              </div>
            </div>

            {chartData.length > 0 ? (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="date" stroke="#71717a" fontSize={12} />
                    <YAxis stroke="#71717a" fontSize={12} domain={['dataMin - 2', 'dataMax + 2']} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#18181b',
                        borderColor: '#27272a',
                        borderRadius: '8px',
                        color: '#f4f4f5',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="weightKg"
                      name="Weight (kg)"
                      stroke="#10B981"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#weightAreaGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-44 flex items-center justify-center border border-dashed border-zinc-800 rounded-lg text-xs text-zinc-500">
                Log your first entry to plot your weight curve.
              </div>
            )}
          </div>

          {/* Weekly Activity Chart */}
          <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-semibold text-base text-zinc-100">
                  Weekly Activity Minutes
                </h3>
                <p className="text-xs text-zinc-400">
                  Training volume and completed sessions per log
                </p>
              </div>
              <Activity className="w-4 h-4 text-emerald-400" />
            </div>

            {chartData.length > 0 ? (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="date" stroke="#71717a" fontSize={12} />
                    <YAxis stroke="#71717a" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#18181b',
                        borderColor: '#27272a',
                        borderRadius: '8px',
                        color: '#f4f4f5',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="weeklyActivityMinutes"
                      name="Activity (min)"
                      fill="#10B981"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-40 flex items-center justify-center border border-dashed border-zinc-800 rounded-lg text-xs text-zinc-500">
                Activity bars appear once logs are added.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Historical Entries Table */}
      <section className="bg-[#121517] border border-zinc-800/80 rounded-xl p-6 space-y-4">
        <h3 className="font-display font-semibold text-base text-zinc-100">
          Historical Progress Entries ({logs.length})
        </h3>
        {logs.length === 0 ? (
          <p className="text-xs text-zinc-500">No historical entries yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 text-xs">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 px-3 font-medium text-right">Weight</th>
                  <th className="py-2.5 px-3 font-medium text-right">Water</th>
                  <th className="py-2.5 px-3 font-medium text-right">Workouts</th>
                  <th className="py-2.5 px-3 font-medium text-right">Activity</th>
                  <th className="py-2.5 px-3 font-medium">Notes</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {[...logs].reverse().map((entry) => (
                  <tr key={entry.id} className="hover:bg-zinc-900/50">
                    <td className="py-3 pr-4 font-mono tabular-nums text-zinc-200 whitespace-nowrap">
                      {entry.date}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-400 whitespace-nowrap">
                      {entry.weightKg} kg
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                      {entry.waterLiters} L
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                      {entry.workoutsCompleted}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                      {entry.weeklyActivityMinutes} min
                    </td>
                    <td className="py-3 px-3 text-xs text-zinc-400 max-w-xs truncate">
                      {entry.notes || '—'}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeleteLog(entry.id)}
                        aria-label={`Delete progress entry from ${entry.date}`}
                        className="p-1.5 text-zinc-500 hover:text-red-400 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
