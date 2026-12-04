import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { ChatbotView } from './components/ChatbotView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExerciseLibraryView } from './components/ExerciseLibraryView';
import { LayoutShell } from './components/LayoutShell';
import { NutritionView } from './components/NutritionView';
import { ProfileView } from './components/ProfileView';
import { ProgressTrackerView } from './components/ProgressTrackerView';
import { WorkoutGeneratorView } from './components/WorkoutGeneratorView';
import { FirebaseProvider, useFirebase } from './firebase/FirebaseProvider';
import { apiFetchJson } from './utils/api';
import type {
  AIAlternativeSuggestion,
  ActivityLevel,
  AppSection,
  ChatMessage,
  ExperienceLevel,
  FitnessGoal,
  GeneratedMealPlan,
  NutritionGoal,
  ProgressEntry,
  UserProfile,
  WorkoutLocation,
  WorkoutPlan,
} from './types/fitness';

const DEFAULT_PROFILE: UserProfile = {
  name: 'Athlete',
  age: 22,
  heightCm: 175,
  weightKg: 70,
  targetWeightKg: 74,
  fitnessGoal: 'muscle_gain',
  experienceLevel: 'beginner',
  workoutLocation: 'home',
  availableEquipment: ['Dumbbells', 'Bodyweight'],
};

function FitGeniusWorkspace() {
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [localProfile, setLocalProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [localPlans, setLocalPlans] = useState<WorkoutPlan[]>([]);
  const [localLogs, setLocalLogs] = useState<ProgressEntry[]>([]);
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([]);

  const {
    user,
    cloudProfile,
    cloudPlans,
    cloudLogs,
    cloudMessages,
    saveCloudProfile,
    saveCloudPlan,
    toggleCloudPlanExercise,
    deleteCloudPlan,
    addCloudProgressLog,
    deleteCloudProgressLog,
    addCloudChatMessage,
    clearCloudChat,
  } = useFirebase();

  const fetchWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiFetchJson<{
        profile?: UserProfile;
        workoutPlans?: WorkoutPlan[];
        progressLogs?: ProgressEntry[];
        chatMessages?: ChatMessage[];
      }>('/api/workspace');
      setLocalProfile(data.profile ?? DEFAULT_PROFILE);
      setLocalPlans(Array.isArray(data.workoutPlans) ? data.workoutPlans : []);
      setLocalLogs(Array.isArray(data.progressLogs) ? data.progressLogs : []);
      setLocalMessages(Array.isArray(data.chatMessages) ? data.chatMessages : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to FitGenius server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWorkspace();
  }, [fetchWorkspace]);

  // Active data merges Firestore cloud data when Google-signed-in, otherwise local persistent DB
  const activeProfile = user && cloudProfile ? cloudProfile : localProfile;
  const activePlans = user && cloudPlans.length > 0 ? cloudPlans : localPlans;
  const activeLogs = user && cloudLogs.length > 0 ? cloudLogs : localLogs;
  const activeMessages = user && cloudMessages.length > 0 ? cloudMessages : localMessages;

  const handleSaveProfile = async (updated: UserProfile) => {
    const data = await apiFetchJson<{ profile: UserProfile }>('/api/workspace/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    setLocalProfile(data.profile);
    if (user) {
      await saveCloudProfile(data.profile);
    }
  };

  const handleSendMessage = async (text: string) => {
    const data = await apiFetchJson<{
      reply: string;
      userMessage: ChatMessage;
      assistantMessage: ChatMessage;
    }>('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        history: activeMessages,
        profile: activeProfile,
        persist: !user,
      }),
    });

    if (user) {
      await addCloudChatMessage(data.userMessage);
      await addCloudChatMessage(data.assistantMessage);
    } else {
      setLocalMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
    }
  };

  const handleClearChat = async () => {
    if (user) {
      await clearCloudChat(cloudMessages);
      return;
    }
    const data = await apiFetchJson<{ chatMessages: ChatMessage[] }>('/api/workspace/chat', {
      method: 'DELETE',
    });
    setLocalMessages(data.chatMessages);
  };

  const handleGenerateWorkout = async (config: {
    fitnessGoal: FitnessGoal;
    experienceLevel: ExperienceLevel;
    workoutLocation: WorkoutLocation;
    availableEquipment: string[];
    daysPerWeek: number;
    durationMinutes: number;
  }): Promise<WorkoutPlan> => {
    const data = await apiFetchJson<{ plan: WorkoutPlan }>('/api/ai/workout-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...config, profile: activeProfile }),
    });
    return data.plan;
  };

  const handleSaveWorkoutPlan = async (plan: WorkoutPlan) => {
    const data = await apiFetchJson<{ plan: WorkoutPlan; workoutPlans: WorkoutPlan[] }>(
      '/api/workspace/workout-plans',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(plan),
      }
    );
    setLocalPlans(data.workoutPlans);
    if (user) {
      await saveCloudPlan(data.plan);
    }
  };

  const handleToggleExercise = async (plan: WorkoutPlan, exerciseId: string) => {
    if (user && cloudPlans.some((p) => p.id === plan.id)) {
      await toggleCloudPlanExercise(plan, exerciseId);
      return;
    }
    const data = await apiFetchJson<{ plan: WorkoutPlan }>(
      `/api/workspace/workout-plans/${plan.id}/toggle`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exerciseId }),
      }
    );
    setLocalPlans((prev) => prev.map((p) => (p.id === plan.id ? data.plan : p)));
  };

  const handleDeleteWorkoutPlan = async (planId: string) => {
    if (user && cloudPlans.some((p) => p.id === planId)) {
      await deleteCloudPlan(planId);
      return;
    }
    const data = await apiFetchJson<{ workoutPlans: WorkoutPlan[] }>(
      `/api/workspace/workout-plans/${planId}`,
      { method: 'DELETE' }
    );
    setLocalPlans(data.workoutPlans);
  };

  const handleGenerateMealPlan = async (payload: {
    age: number;
    heightCm: number;
    weightKg: number;
    activityLevel: ActivityLevel;
    goal: NutritionGoal;
    dietaryPreference: 'all' | 'vegetarian' | 'eggetarian';
  }): Promise<{ mealPlan: GeneratedMealPlan }> => {
    const data = await apiFetchJson<{ mealPlan: GeneratedMealPlan }>('/api/ai/meal-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return { mealPlan: data.mealPlan };
  };

  const handleAddProgressLog = async (entry: Omit<ProgressEntry, 'id' | 'createdAt'>) => {
    const data = await apiFetchJson<{
      entry: ProgressEntry;
      progressLogs: ProgressEntry[];
      profile: UserProfile;
    }>('/api/workspace/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    setLocalLogs(data.progressLogs);
    setLocalProfile(data.profile);
    if (user) {
      await addCloudProgressLog(data.entry);
      await saveCloudProfile(data.profile);
    }
  };

  const handleDeleteProgressLog = async (logId: string) => {
    if (user && cloudLogs.some((l) => l.id === logId)) {
      await deleteCloudProgressLog(logId);
      return;
    }
    const data = await apiFetchJson<{ progressLogs: ProgressEntry[] }>(
      `/api/workspace/progress/${logId}`,
      { method: 'DELETE' }
    );
    setLocalLogs(data.progressLogs);
  };

  const handleAskExerciseAlternatives = async (payload: {
    exerciseName: string;
    targetMuscles: string[];
    availableEquipment: string[];
    experienceLevel: ExperienceLevel;
    reason?: string;
  }): Promise<AIAlternativeSuggestion[]> => {
    const data = await apiFetchJson<{ alternatives: AIAlternativeSuggestion[] }>(
      '/api/ai/exercise-alternatives',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    return data.alternatives;
  };

  return (
    <LayoutShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      profile={activeProfile}
    >
      {loadError && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl bg-red-950/50 border border-red-800/70 text-sm text-red-200 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchWorkspace()}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-medium text-zinc-100 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="h-44 rounded-xl bg-zinc-900/60 border border-zinc-800/80 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 rounded-xl bg-zinc-900/60 border border-zinc-800/80 animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : (
        <>
          {activeSection === 'dashboard' && (
            <DashboardView
              profile={activeProfile}
              workoutPlans={activePlans}
              progressLogs={activeLogs}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'chat' && (
            <ChatbotView
              profile={activeProfile}
              messages={activeMessages}
              onSendMessage={handleSendMessage}
              onClearChat={handleClearChat}
            />
          )}

          {activeSection === 'workouts' && (
            <WorkoutGeneratorView
              profile={activeProfile}
              savedPlans={activePlans}
              onGeneratePlan={handleGenerateWorkout}
              onSavePlan={handleSaveWorkoutPlan}
              onToggleExercise={handleToggleExercise}
              onDeletePlan={handleDeleteWorkoutPlan}
            />
          )}

          {activeSection === 'nutrition' && (
            <NutritionView
              profile={activeProfile}
              onGenerateMealPlan={handleGenerateMealPlan}
            />
          )}

          {activeSection === 'progress' && (
            <ProgressTrackerView
              profile={activeProfile}
              logs={activeLogs}
              workoutPlans={activePlans}
              onAddLog={handleAddProgressLog}
              onDeleteLog={handleDeleteProgressLog}
            />
          )}

          {activeSection === 'library' && (
            <ExerciseLibraryView
              profile={activeProfile}
              onAskAlternatives={handleAskExerciseAlternatives}
            />
          )}

          {activeSection === 'profile' && (
            <ProfileView profile={activeProfile} onSaveProfile={handleSaveProfile} />
          )}
        </>
      )}
    </LayoutShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <FitGeniusWorkspace />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
