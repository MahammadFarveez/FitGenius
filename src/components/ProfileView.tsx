import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Cloud, Save } from 'lucide-react';
import type {
  ExperienceLevel,
  FitnessGoal,
  UserProfile,
  WorkoutLocation,
} from '../types/fitness';
import { validateProfileInput } from '../utils/validation';
import { useFirebase } from '../firebase/FirebaseProvider';

interface ProfileViewProps {
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => Promise<void>;
}

const EQUIPMENT_CHOICES = [
  'Bodyweight',
  'Dumbbells',
  'Resistance Bands',
  'Pull-up Bar',
  'Barbell',
  'Kettlebell',
  'Bench',
  'Cables / Gym Machine',
];

export function ProfileView({ profile, onSaveProfile }: ProfileViewProps) {
  const { user, cloudError, signInWithGoogle, signOutGoogle } = useFirebase();

  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age);
  const [heightCm, setHeightCm] = useState(profile.heightCm);
  const [weightKg, setWeightKg] = useState(profile.weightKg);
  const [targetWeightKg, setTargetWeightKg] = useState(profile.targetWeightKg);
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>(profile.fitnessGoal);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(profile.experienceLevel);
  const [workoutLocation, setWorkoutLocation] = useState<WorkoutLocation>(profile.workoutLocation);
  const [availableEquipment, setAvailableEquipment] = useState<string[]>(
    profile.availableEquipment
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setName(profile.name);
    setAge(profile.age);
    setHeightCm(profile.heightCm);
    setWeightKg(profile.weightKg);
    setTargetWeightKg(profile.targetWeightKg);
    setFitnessGoal(profile.fitnessGoal);
    setExperienceLevel(profile.experienceLevel);
    setWorkoutLocation(profile.workoutLocation);
    setAvailableEquipment(profile.availableEquipment);
  }, [profile]);

  const toggleEquipment = (item: string) => {
    setAvailableEquipment((prev) =>
      prev.includes(item) ? prev.filter((e) => e !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);

    const check = validateProfileInput({
      name,
      age,
      heightCm,
      weightKg,
      targetWeightKg,
      fitnessGoal,
      experienceLevel,
      workoutLocation,
      availableEquipment,
    });

    if (!check.ok || !check.data) {
      setError(check.errors.join(' '));
      return;
    }

    setSaving(true);
    try {
      await onSaveProfile(check.data);
      setSavedNotice('Profile saved. All AI coaching recommendations will now use these details.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Main Profile Form */}
      <section className="lg:col-span-8 bg-[#121517] border border-zinc-800/80 rounded-xl p-6 space-y-6">
        <div>
          <h2 className="font-display font-semibold text-lg text-zinc-100">
            Personal Fitness Profile
          </h2>
          <p className="text-xs text-zinc-400">
            FitGenius AI uses your profile to tailor chatbot replies, workouts, and nutrition targets.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Name or Nickname
              </label>
              <input
                id="prof-name"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-age" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Age (years)
              </label>
              <input
                id="prof-age"
                type="number"
                min={13}
                max={110}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prof-height" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Height (cm)
              </label>
              <input
                id="prof-height"
                type="number"
                min={90}
                max={260}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-weight" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Current Weight (kg)
              </label>
              <input
                id="prof-weight"
                type="number"
                step="0.1"
                min={20}
                max={350}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-target" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Target Weight (kg)
              </label>
              <input
                id="prof-target"
                type="number"
                step="0.1"
                min={20}
                max={350}
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prof-goal" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Fitness Goal
              </label>
              <select
                id="prof-goal"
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

            <div>
              <label htmlFor="prof-exp" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Experience Level
              </label>
              <select
                id="prof-exp"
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
              <label htmlFor="prof-loc" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Workout Location
              </label>
              <select
                id="prof-loc"
                value={workoutLocation}
                onChange={(e) => setWorkoutLocation(e.target.value as WorkoutLocation)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="home">Home</option>
                <option value="gym">Gym</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-2">
              Available Equipment
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {EQUIPMENT_CHOICES.map((item) => {
                const selected = availableEquipment.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleEquipment(item)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer truncate ${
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

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-200 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {savedNotice && (
            <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-700/60 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{savedNotice}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Profile...' : 'Save Profile'}</span>
          </button>
        </form>
      </section>

      {/* Firebase Cloud Sync Panel */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-emerald-400">
            <Cloud className="w-5 h-5" />
            <h3 className="font-display font-semibold text-base text-zinc-100">
              Firebase Cloud Sync
            </h3>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Your workspace persists automatically on the local server database. Sign in with Google to also sync your profile, workout plans, progress logs, and chat history to Firebase Firestore across devices.
          </p>

          {user ? (
            <div className="space-y-3 pt-2 border-t border-zinc-800/80">
              <div className="text-xs text-zinc-300">
                Signed in as <span className="font-semibold text-zinc-100">{user.email}</span>
              </div>
              <button
                type="button"
                onClick={() => void signOutGoogle()}
                className="w-full px-4 py-2 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
              >
                Disconnect Google Account
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full px-4 py-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Sign in with Google for Cloud Sync
            </button>
          )}

          {cloudError && (
            <div className="p-3 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-200">
              {cloudError}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
