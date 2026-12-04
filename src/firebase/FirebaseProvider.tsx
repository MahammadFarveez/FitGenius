import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type { ChatMessage, ProgressEntry, UserProfile, WorkoutPlan } from '../types/fitness';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  cloudError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  cloudProfile: UserProfile | null;
  cloudPlans: WorkoutPlan[];
  cloudLogs: ProgressEntry[];
  cloudMessages: ChatMessage[];
  saveCloudProfile: (profile: UserProfile) => Promise<void>;
  saveCloudPlan: (plan: WorkoutPlan) => Promise<void>;
  toggleCloudPlanExercise: (plan: WorkoutPlan, exerciseId: string) => Promise<void>;
  deleteCloudPlan: (planId: string) => Promise<void>;
  addCloudProgressLog: (entry: ProgressEntry) => Promise<void>;
  deleteCloudProgressLog: (logId: string) => Promise<void>;
  addCloudChatMessage: (msg: ChatMessage) => Promise<void>;
  clearCloudChat: (messages: ChatMessage[]) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudPlans, setCloudPlans] = useState<WorkoutPlan[]>([]);
  const [cloudLogs, setCloudLogs] = useState<ProgressEntry[]>([]);
  const [cloudMessages, setCloudMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setCloudProfile(null);
        setCloudPlans([]);
        setCloudLogs([]);
        setCloudMessages([]);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;

    const uid = user.uid;
    const profileRef = doc(db, 'users', uid, 'profile', 'main');
    const plansRef = query(collection(db, 'users', uid, 'workoutPlans'), orderBy('updatedAt', 'desc'));
    const logsRef = query(collection(db, 'users', uid, 'progressLogs'), orderBy('date', 'asc'));
    const chatRef = query(collection(db, 'users', uid, 'chatMessages'), orderBy('createdAt', 'asc'));

    const unsubProfile = onSnapshot(
      profileRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setCloudProfile({
            uid: data.uid,
            name: data.name,
            age: data.age,
            heightCm: data.heightCm,
            weightKg: data.weightKg,
            targetWeightKg: data.targetWeightKg,
            fitnessGoal: data.fitnessGoal,
            experienceLevel: data.experienceLevel,
            workoutLocation: data.workoutLocation,
            availableEquipment: data.availableEquipment || [],
          });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}/profile/main`)
    );

    const unsubPlans = onSnapshot(
      plansRef,
      (snap) => {
        setCloudPlans(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id,
              title: data.title,
              fitnessGoal: data.fitnessGoal,
              experienceLevel: data.experienceLevel,
              workoutLocation: data.workoutLocation,
              daysPerWeek: data.daysPerWeek,
              durationMinutes: data.durationMinutes,
              days: data.days || [],
              completedExerciseIds: data.completedExerciseIds || [],
              createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/workoutPlans`)
    );

    const unsubLogs = onSnapshot(
      logsRef,
      (snap) => {
        setCloudLogs(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id,
              date: data.date,
              weightKg: data.weightKg,
              heightCm: data.heightCm,
              waterLiters: data.waterLiters,
              workoutsCompleted: data.workoutsCompleted,
              weeklyActivityMinutes: data.weeklyActivityMinutes,
              notes: data.notes,
              createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/progressLogs`)
    );

    const unsubChat = onSnapshot(
      chatRef,
      (snap) => {
        setCloudMessages(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id,
              role: data.role,
              content: data.content,
              createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/chatMessages`)
    );

    return () => {
      unsubProfile();
      unsubPlans();
      unsubLogs();
      unsubChat();
    };
  }, [authReady, user]);

  const signInWithGoogle = async () => {
    setCloudError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setCloudError(msg);
      throw err;
    }
  };

  const signOutGoogle = async () => {
    await signOut(auth);
  };

  const saveCloudProfile = async (profile: UserProfile) => {
    if (!user) return;
    const path = `users/${user.uid}/profile/main`;
    try {
      const ref = doc(db, 'users', user.uid, 'profile', 'main');
      if (cloudProfile) {
        await updateDoc(ref, {
          name: profile.name.slice(0, 80),
          age: profile.age,
          heightCm: profile.heightCm,
          weightKg: profile.weightKg,
          targetWeightKg: profile.targetWeightKg,
          fitnessGoal: profile.fitnessGoal,
          experienceLevel: profile.experienceLevel,
          workoutLocation: profile.workoutLocation,
          availableEquipment: profile.availableEquipment.slice(0, 15),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          uid: user.uid,
          name: profile.name.slice(0, 80),
          age: profile.age,
          heightCm: profile.heightCm,
          weightKg: profile.weightKg,
          targetWeightKg: profile.targetWeightKg,
          fitnessGoal: profile.fitnessGoal,
          experienceLevel: profile.experienceLevel,
          workoutLocation: profile.workoutLocation,
          availableEquipment: profile.availableEquipment.slice(0, 15),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const saveCloudPlan = async (plan: WorkoutPlan) => {
    if (!user) return;
    const path = `users/${user.uid}/workoutPlans/${plan.id}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'workoutPlans', plan.id), {
        id: plan.id,
        uid: user.uid,
        title: plan.title.slice(0, 120),
        fitnessGoal: plan.fitnessGoal,
        experienceLevel: plan.experienceLevel,
        workoutLocation: plan.workoutLocation,
        daysPerWeek: plan.daysPerWeek,
        durationMinutes: plan.durationMinutes,
        days: plan.days.slice(0, 7),
        completedExerciseIds: plan.completedExerciseIds.slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const toggleCloudPlanExercise = async (plan: WorkoutPlan, exerciseId: string) => {
    if (!user) return;
    const path = `users/${user.uid}/workoutPlans/${plan.id}`;
    const nextCompleted = plan.completedExerciseIds.includes(exerciseId)
      ? plan.completedExerciseIds.filter((id) => id !== exerciseId)
      : [...plan.completedExerciseIds, exerciseId].slice(0, 100);
    try {
      await updateDoc(doc(db, 'users', user.uid, 'workoutPlans', plan.id), {
        completedExerciseIds: nextCompleted,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteCloudPlan = async (planId: string) => {
    if (!user) return;
    const path = `users/${user.uid}/workoutPlans/${planId}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'workoutPlans', planId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const addCloudProgressLog = async (entry: ProgressEntry) => {
    if (!user) return;
    const path = `users/${user.uid}/progressLogs/${entry.id}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'progressLogs', entry.id), {
        id: entry.id,
        uid: user.uid,
        date: entry.date,
        weightKg: entry.weightKg,
        heightCm: entry.heightCm,
        waterLiters: entry.waterLiters,
        workoutsCompleted: entry.workoutsCompleted,
        weeklyActivityMinutes: entry.weeklyActivityMinutes,
        ...(entry.notes ? { notes: entry.notes.slice(0, 300) } : {}),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const deleteCloudProgressLog = async (logId: string) => {
    if (!user) return;
    const path = `users/${user.uid}/progressLogs/${logId}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'progressLogs', logId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const addCloudChatMessage = async (msg: ChatMessage) => {
    if (!user) return;
    const path = `users/${user.uid}/chatMessages/${msg.id}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'chatMessages', msg.id), {
        id: msg.id,
        uid: user.uid,
        role: msg.role,
        content: msg.content.slice(0, 8000),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const clearCloudChat = async (messages: ChatMessage[]) => {
    if (!user) return;
    try {
      await Promise.all(
        messages.map((m) => deleteDoc(doc(db, 'users', user.uid, 'chatMessages', m.id)))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/chatMessages`);
    }
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        cloudError,
        signInWithGoogle,
        signOutGoogle,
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
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
