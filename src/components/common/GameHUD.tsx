import React from 'react';
import {
  BookOpen,
  Globe,
  MessageSquare,
  CheckCircle2,
  User
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useJourney } from '../../context/JourneyContext';
import { useUserSettings } from '../../context/UserSettingsContext';
import { sound } from '../../services/soundEngine';
import { ENABLE_SAKSHI_AI } from '../../config/features';
import { AVATAR_BADGES } from '../../types/settings';

interface GameHUDProps {
  currentView: string;
  onNavigate: (view: string) => void;
  onOpenProfile: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  currentView,
  onNavigate,
  onOpenProfile
}) => {
  const { user } = useAuth();
  const { journeyState } = useJourney();
  const { settings } = useUserSettings();

  const completedCount = journeyState?.completedCount ?? journeyState?.totalCompletedLevels ?? 0;
  const totalLevels = 75;
  const hudProgressPercent = Math.min(100, Math.round((completedCount / totalLevels) * 100));

  const activeAvatar = AVATAR_BADGES.find(b => b.id === settings.avatarBadge) || AVATAR_BADGES[0];

  const navItems = [
    { id: 'journey', label: 'Learn', icon: BookOpen },
    { id: 'transformation', label: 'TRANSFORMATION', icon: Globe },
    ...(ENABLE_SAKSHI_AI ? [{ id: 'normal-ai', label: 'Sākshi', icon: MessageSquare }] : []),
    { id: 'profile', label: 'Profile', icon: User }
  ];

  const profileInitial = (
    user?.displayName?.trim()?.slice(0, 1) ||
    user?.email?.trim()?.slice(0, 1) ||
    'P'
  ).toUpperCase();

  return (
    <>
      {/* Minimal Top Header: 'Infirien', Progress Counter, User Profile Icon [P] */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md shadow-xs transition-colors duration-200">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-3 sm:px-6">
          {/* Left: Brand & Progress Counter */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onNavigate('journey');
              }}
              className="flex items-center gap-2.5 text-left group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-indigo-800 text-white font-display font-extrabold text-xs flex items-center justify-center tracking-tight shadow-sm shadow-indigo-500/20 ring-1 ring-indigo-500/30 group-hover:scale-105 transition-transform">
                IN
              </div>
              <div>
                <div className="flex items-baseline gap-2 leading-none">
                  <span className="text-sm font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    Infirien
                  </span>
                  <span className="hidden sm:inline text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                    Pause. See Clearly. Respond.
                  </span>
                </div>
                <div className="text-[11px] font-mono text-slate-600 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-400 shrink-0" />
                  <span>
                    <strong className="text-slate-900 dark:text-zinc-200 font-bold">{completedCount}</strong> / {totalLevels} Mastered
                  </span>
                  <div className="hidden sm:inline-flex items-center gap-1.5 ml-1.5">
                    <div className="w-14 h-1.5 bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-300 shadow-xs shadow-emerald-500/50"
                        style={{ width: `${Math.max(completedCount > 0 ? 3 : 0, hudProgressPercent)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400">
                      {hudProgressPercent}%
                    </span>
                  </div>
                </div>
              </div>
            </button>
          </div>

          {/* Right: User Profile Icon [P] */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              id="user-profile-btn"
              onClick={() => {
                sound.playClick();
                onOpenProfile();
              }}
              className={`flex items-center justify-center w-8 h-8 rounded-lg ${activeAvatar.bg} ${activeAvatar.text} hover:opacity-95 font-mono font-bold text-xs shadow-xs transition-all hover:scale-105 active:scale-95 cursor-pointer ring-1 ring-black/10 dark:ring-white/20`}
              title="Learner Profile & Settings"
              aria-label="User Profile"
            >
              <span>{profileInitial}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Fixed Bottom Navigation Bar (Learn, TRANSFORMATION, Sākshi, Profile) with Safe Area Support */}
      <nav
        aria-label="Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-50 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md border-t border-slate-200/80 dark:border-zinc-800/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.4)] pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:py-2 transition-colors duration-200"
      >
        <div className="mx-auto max-w-xl flex items-center justify-around px-1.5 sm:px-4 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.id === 'journey'
                ? ['journey', 'learn', 'frameworks', 'practice', 'home'].includes(currentView)
                : item.id === 'profile'
                  ? ['profile', 'progress'].includes(currentView)
                  : currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                id={`bottom-nav-${item.id}`}
                onClick={() => {
                  sound.playClick();
                  onNavigate(item.id);
                }}
                className={`flex flex-col items-center justify-center min-w-[60px] sm:min-w-[84px] min-h-[48px] py-1.5 px-2 sm:px-3.5 rounded-xl transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50/80 dark:bg-indigo-950/40 ring-1 ring-indigo-500/20 shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100/70 dark:hover:bg-zinc-900/60 font-medium'
                }`}
              >
                <Icon
                  className={`w-5 h-5 mb-0.5 transition-transform ${
                    isActive ? 'scale-110 text-indigo-600 dark:text-indigo-400 stroke-[2.25]' : 'text-slate-500 dark:text-zinc-400 stroke-[1.75]'
                  }`}
                />
                <span className="text-[9.5px] sm:text-[10.5px] leading-tight tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

