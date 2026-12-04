import React, { useState } from 'react';
import {
  Activity,
  Bot,
  Dumbbell,
  LayoutDashboard,
  Library,
  Menu,
  MessageSquare,
  User,
  Utensils,
  X,
} from 'lucide-react';
import type { AppSection, UserProfile } from '../types/fitness';
import { useFirebase } from '../firebase/FirebaseProvider';

interface LayoutShellProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  profile: UserProfile;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'chat', label: 'AI Fitness Chat', icon: MessageSquare },
  { id: 'workouts', label: 'Workout Generator', icon: Dumbbell },
  { id: 'nutrition', label: 'Nutrition Assistant', icon: Utensils },
  { id: 'progress', label: 'Progress Tracker', icon: Activity },
  { id: 'library', label: 'Exercise Library', icon: Library },
  { id: 'profile', label: 'My Profile', icon: User },
];

const SECTION_TITLES: Record<AppSection, string> = {
  dashboard: 'Dashboard',
  chat: 'AI Fitness Chat',
  workouts: 'Workout Generator',
  nutrition: 'Nutrition Assistant',
  progress: 'Progress Tracker',
  library: 'Exercise Library',
  profile: 'My Profile',
};

export function LayoutShell({
  activeSection,
  onSelectSection,
  profile,
  children,
}: LayoutShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, signInWithGoogle, signOutGoogle } = useFirebase();
  const [authBusy, setAuthBusy] = useState(false);

  const handleNavClick = (section: AppSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  const handleCloudAuth = async () => {
    setAuthBusy(true);
    try {
      if (user) {
        await signOutGoogle();
      } else {
        await signInWithGoogle();
      }
    } catch {
      // Handled inside FirebaseProvider state
    } finally {
      setAuthBusy(false);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F1113] border-r border-zinc-800/80">
      <div className="px-5 py-5 border-b border-zinc-800/80">
        <div className="flex items-center gap-3">
          <img
            src="/src/assets/images/coach_emblem_1796345798406.jpg"
            alt="FitGenius AI emblem"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-lg object-cover border border-zinc-700/80 shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display text-base font-bold tracking-tight text-zinc-100 whitespace-nowrap">
              FitGenius AI
            </div>
            <p className="text-xs text-zinc-400 truncate">Personal Fitness Coach</p>
          </div>
        </div>
      </div>

      <nav aria-label="Main navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                isActive
                  ? 'bg-emerald-500/12 text-emerald-400 border border-emerald-500/25'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-zinc-800/80 space-y-3">
        <div className="text-xs text-zinc-400 space-y-0.5">
          <div className="font-medium text-zinc-200 truncate">{profile.name}</div>
          <div className="truncate">
            {profile.weightKg} kg · {profile.workoutLocation === 'gym' ? 'Gym' : 'Home'}
          </div>
        </div>
        <button
          type="button"
          onClick={handleCloudAuth}
          disabled={authBusy}
          className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          {authBusy
            ? 'Connecting...'
            : user
              ? 'Disconnect Google Sync'
              : 'Connect Google Cloud Sync'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B0D0E] text-zinc-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-3 p-2 text-zinc-400 hover:text-zinc-100 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#0B0D0E]/90 backdrop-blur-md border-b border-zinc-800/80 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-zinc-300 hover:text-white rounded-lg hover:bg-zinc-800/70 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-zinc-500 hidden sm:inline whitespace-nowrap">FitGenius AI</span>
              <span className="text-zinc-600 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-display font-semibold text-base sm:text-lg text-zinc-100 truncate">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeSection !== 'chat' && (
              <button
                type="button"
                onClick={() => onSelectSection('chat')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Bot className="w-4 h-4 shrink-0" />
                <span>Ask AI Coach</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
