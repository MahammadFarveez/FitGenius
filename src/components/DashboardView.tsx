import React from 'react';
import {
  Activity,
  ArrowRight,
  Dumbbell,
  Library,
  MessageSquare,
  Target,
  User,
  Utensils,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AppSection, ProgressEntry, UserProfile, WorkoutPlan } from '../types/fitness';
import {
  calculateBMI,
  calculateGoalProgress,
  formatGoalLabel,
  getBMICategory,
  summarizeProgressStats,
} from '../utils/fitnessMath';

interface DashboardViewProps {
  profile: UserProfile;
  workoutPlans: WorkoutPlan[];
  progressLogs: ProgressEntry[];
  onNavigate: (section: AppSection) => void;
}

const MOTIVATIONAL_QUOTES = [
  'Consistency beats intensity when building lifelong strength.',
  'Small progressive steps every week compound into remarkable results.',
  'Focus on clean technique today; heavier weights follow naturally.',
];

export function DashboardView({
  profile,
  workoutPlans,
  progressLogs,
  onNavigate,
}: DashboardViewProps) {
  const bmi = calculateBMI(profile.weightKg, profile.heightCm);
  const bmiCategory = getBMICategory(bmi);
  const goalProgress = calculateGoalProgress(progressLogs, profile);
  const stats = summarizeProgressStats(progressLogs, workoutPlans);
  const motivationalLine = MOTIVATIONAL_QUOTES[progressLogs.length % MOTIVATIONAL_QUOTES.length];

  const chartData = progressLogs.map((log) => ({
    date: log.date.slice(5),
    weight: log.weightKg,
    minutes: log.weeklyActivityMinutes,
  }));

  const quickActions: Array<{
    id: AppSection;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'chat',
      title: 'AI Fitness Chat',
      description: 'Ask technique, split, or recovery questions tailored to your gear.',
      icon: MessageSquare,
    },
    {
      id: 'workouts',
      title: 'Workout Generator',
      description: 'Build a personalized weekly routine and track completed sets.',
      icon: Dumbbell,
    },
    {
      id: 'nutrition',
      title: 'Nutrition Assistant',
      description: 'Estimate daily calories, protein, and affordable Indian meal plans.',
      icon: Utensils,
    },
    {
      id: 'progress',
      title: 'Progress Tracker',
      description: 'Log body weight, hydration, and weekly minutes with live charts.',
      icon: Activity,
    },
    {
      id: 'library',
      title: 'Exercise Library',
      description: 'Browse muscle-group guides, form mistakes, and AI alternatives.',
      icon: Library,
    },
    {
      id: 'profile',
      title: 'My Profile',
      description: 'Update your fitness goals, equipment, and cloud sync settings.',
      icon: User,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-xl border border-zinc-800/80 bg-[#121517]">
        <div className="grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="text-xs font-medium text-emerald-400">
                FitGenius AI · Your AI-Powered Personal Fitness Coach
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100 text-balance">
                Welcome back, {profile.name}
              </h2>
              <p className="text-sm sm:text-base text-zinc-400 max-w-xl leading-relaxed">
                {motivationalLine}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Start Coaching Chat</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('workouts')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Generate Workout Plan</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[200px] lg:min-h-full bg-zinc-900">
            <img
              src="/src/assets/images/hero_fitness_studio_1796345797899.jpg"
              alt="Minimalist dark strength training studio"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
            <div
              className="absolute inset-0 bg-gradient-to-b lg:bg-gradient-to-r from-[#121517] via-[#121517]/35 to-transparent"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section aria-label="Key fitness metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-1.5">
          <div className="text-xs text-zinc-400">Primary Goal</div>
          <div className="text-lg font-semibold text-zinc-100">
            {formatGoalLabel(profile.fitnessGoal)}
          </div>
          <div className="text-xs text-zinc-500">
            {profile.experienceLevel} · {profile.workoutLocation === 'gym' ? 'Gym' : 'Home'}
          </div>
        </div>

        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-1.5">
          <div className="text-xs text-zinc-400">Current Weight</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-100">
            {profile.weightKg} kg
          </div>
          <div className="text-xs text-zinc-500 font-mono tabular-nums">
            Target {profile.targetWeightKg} kg · BMI {bmi} ({bmiCategory})
          </div>
        </div>

        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-1.5">
          <div className="text-xs text-zinc-400">Weekly Workout Summary</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-100">
            {stats.avgWeeklyMinutes} min
          </div>
          <div className="text-xs text-zinc-500 font-mono tabular-nums">
            {stats.totalWorkoutsLogged} total sessions logged
          </div>
        </div>

        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-1.5">
          <div className="text-xs text-zinc-400">Active Plan Completion</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-400">
            {stats.planCompletionPercent}%
          </div>
          <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: `${stats.planCompletionPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Weight Trend & Goal Progress */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-[#121517] border border-zinc-800/80 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-zinc-100">
                Weight &amp; Activity Trend
              </h3>
              <p className="text-xs text-zinc-400">
                Logged entries over time from your Progress Tracker
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer whitespace-nowrap"
            >
              Log New Entry
            </button>
          </div>

          {chartData.length > 0 ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashWeightGrad" x1="0" y1="0" x2="0" y2="1">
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
                    dataKey="weight"
                    name="Weight (kg)"
                    stroke="#10B981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#dashWeightGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-52 flex flex-col items-center justify-center text-center border border-dashed border-zinc-800 rounded-lg p-6">
              <p className="text-sm text-zinc-400">No progress entries logged yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="mt-3 px-4 py-2 text-xs font-semibold bg-emerald-500 text-zinc-950 rounded-lg cursor-pointer"
              >
                Log First Entry
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-[#121517] border border-zinc-800/80 rounded-xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-zinc-200">
              <Target className="w-4 h-4 text-emerald-400" />
              <h3 className="font-display text-base font-semibold">Goal Progress</h3>
            </div>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-zinc-400">Weight Goal Completion</span>
                <span className="text-lg font-bold font-mono tabular-nums text-emerald-400">
                  {goalProgress.progressPercent}%
                </span>
              </div>
              <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${goalProgress.progressPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-zinc-500 font-mono tabular-nums pt-1">
                <span>Start: {goalProgress.startWeightKg} kg</span>
                <span>Target: {goalProgress.targetWeightKg} kg</span>
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-800/80 pt-4 space-y-2">
            <div className="text-xs text-zinc-400">Available Equipment</div>
            <p className="text-sm text-zinc-200">
              {profile.availableEquipment.join(' · ') || 'Bodyweight'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              Edit Profile &amp; Equipment
            </button>
          </div>
        </div>
      </section>

      {/* Quick Access Modules */}
      <section className="space-y-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-zinc-100">
            Training &amp; Coaching Modules
          </h3>
          <p className="text-xs text-zinc-400">
            Jump directly into any FitGenius AI tool
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="group text-left bg-[#121517] hover:bg-zinc-900/90 border border-zinc-800/80 hover:border-emerald-500/40 rounded-xl p-5 transition-colors cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Icon className="w-5 h-5 text-emerald-400" />
                    <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-emerald-400 transition-colors" />
                  </div>
                  <div className="font-display font-semibold text-base text-zinc-100">
                    {item.title}
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
