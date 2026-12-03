import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CalendarClock,
  Flame,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  Menu,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { sendEmailVerification } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthView } from './components/AuthView';
import { OverviewDashboard, type NavTab } from './components/OverviewDashboard';
import { SyllabusTracker } from './components/SyllabusTracker';
import { Revision234View } from './components/Revision234View';
import { AiPlannerView } from './components/AiPlannerView';
import { PracticeAnalyticsView } from './components/PracticeAnalyticsView';
import { ExamDatesheetView } from './components/ExamDatesheetView';
import { ProfileGamificationView } from './components/ProfileGamificationView';
import { UI_TEXT } from './data/i18n';
import { usePaceUpStore } from './hooks/usePaceUpStore';
import { calculateLevelInfo, getTodayISO } from './lib/gamification';

const NAV_CONFIG: Array<{ id: NavTab; Icon: typeof LayoutDashboard }> = [
  { id: 'overview', Icon: LayoutDashboard },
  { id: 'syllabus', Icon: BookOpen },
  { id: 'revision', Icon: RefreshCw },
  { id: 'planner', Icon: Sparkles },
  { id: 'practice', Icon: BarChart3 },
  { id: 'exams', Icon: CalendarClock },
  { id: 'profile', Icon: Award },
];

function PaceUpShell() {
  const store = usePaceUpStore();
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Close auth modal automatically once signed in & verified
  useEffect(() => {
    if (!store.isGuest && authModalOpen) {
      setAuthModalOpen(false);
    }
  }, [store.isGuest, authModalOpen]);

  if (!store.authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm font-semibold text-slate-600">Loading PaceUp workspace...</div>
      </div>
    );
  }

  // If user signed in with email/password and hasn't verified yet, show verification gate with option to sign out back to guest preview
  if (store.user && !store.user.emailVerified) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 space-y-5">
          <div className="flex items-center gap-3 text-indigo-600">
            <Mail className="w-6 h-6" />
            <h1 className="text-xl font-extrabold text-slate-900">Verify your email to save</h1>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            We sent a verification link to <strong>{store.user.email}</strong>. Click the link in your inbox, then refresh below to unlock your saved PaceUp workspace.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 cursor-pointer"
            >
              I Verified — Refresh
            </button>
            <button
              type="button"
              onClick={() => store.user && void sendEmailVerification(store.user)}
              className="px-4 py-2.5 bg-slate-100 text-slate-800 text-xs font-semibold rounded-xl hover:bg-slate-200 cursor-pointer"
            >
              Resend Link
            </button>
            <button
              type="button"
              onClick={() => void store.handleSignOut()}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Return to Guest Preview
            </button>
          </div>
        </div>
      </div>
    );
  }

  if ((!store.isGuest && store.dataLoading) || !store.profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl px-8 py-6 text-sm font-semibold text-slate-700">
          Preparing your CBSE Class syllabus and 234 schedule...
        </div>
      </div>
    );
  }

  const profile = store.profile;
  const language = store.language;
  const t = UI_TEXT[language];
  const levelInfo = calculateLevelInfo(profile.xp);
  const todayISO = getTodayISO();
  const dueRevisionsCount = store.chapters.filter((c) => c.nextRevisionDate && c.nextRevisionDate <= todayISO).length;

  const navItems = NAV_CONFIG.map((item) => ({
    ...item,
    label: t.nav[item.id],
  }));

  const navigate = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-2xl font-extrabold tracking-tight text-slate-900 font-display">PaceUp</span>
            <span className="text-xs font-bold text-indigo-700 font-mono">
              Class {profile.grade}
            </span>
          </div>
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 tabular-nums">
              <span>Lv {levelInfo.level} · {levelInfo.title}</span>
              <span className="font-mono">{profile.xp} XP</span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${levelInfo.progressPercent}%` }} />
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </span>
                {id === 'revision' && dueRevisionsCount > 0 ? (
                  <span className="text-xs font-mono font-bold text-emerald-700 tabular-nums">{dueRevisionsCount}</span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="px-3 py-2 bg-slate-50 rounded-xl text-xs text-slate-600 flex items-center justify-between tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-semibold text-orange-600">
              <Flame className="w-3.5 h-3.5" />
              {profile.streakDays} day streak
            </span>
            <span>{store.effectiveMode === 'revision' ? t.common.revisionMode : t.common.syllabusMode}</span>
          </div>

          {store.isGuest ? (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.common.signInToSave}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void store.handleSignOut()}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.common.signOut}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2">
        <span className="text-lg font-extrabold text-slate-900 font-display whitespace-nowrap">PaceUp</span>
        <div className="flex items-center gap-2">
          {store.isGuest ? (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
            >
              Sign In
            </button>
          ) : (
            <span className="text-xs font-mono font-bold text-indigo-700 tabular-nums">{profile.xp} XP</span>
          )}
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Toggle navigation"
            className="p-2 text-slate-700 border border-slate-200 rounded-lg cursor-pointer"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileNavOpen ? (
        <div className="lg:hidden bg-white border-b border-slate-200 p-4 space-y-1">
          {navItems.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold rounded-xl cursor-pointer ${
                activeTab === id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
          {store.isGuest ? (
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                setAuthModalOpen(true);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-indigo-600 rounded-xl cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{t.common.signInToSave}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void store.handleSignOut()}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-rose-600 rounded-xl cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.common.signOut}</span>
            </button>
          )}
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Desktop Top Contextual Bar */}
        <div className="hidden lg:flex items-center justify-between gap-6 px-8 py-4 bg-white border-b border-slate-200">
          <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
            <span className="text-slate-900">{navItems.find((i) => i.id === activeTab)?.label}</span>
            <span aria-hidden="true">·</span>
            <span>CBSE Class {profile.grade}</span>
            <span aria-hidden="true">·</span>
            <span className={store.effectiveMode === 'revision' ? 'text-emerald-700' : 'text-indigo-700'}>
              {store.effectiveMode === 'revision' ? t.common.revisionMode : t.common.syllabusMode}
            </span>
          </div>
          <div className="flex items-center gap-3.5 text-xs text-slate-600 shrink-0 tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-semibold text-orange-600">
              <Flame className="w-4 h-4" />
              {profile.streakDays}d
            </span>
            <span className="font-mono font-bold text-slate-900">{profile.xp} XP</span>
            {store.isGuest ? (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
              >
                {t.common.signInToSave}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('planner')}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
              >
                {t.nav.planner}
              </button>
            )}
          </div>
        </div>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Persistent Temporary Guest Mode Banner */}
          {store.isGuest ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-amber-950">{t.common.guestBannerTitle}</p>
                  <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">{t.common.guestBannerBody}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t.common.signInToSave}</span>
                </button>
                <button
                  type="button"
                  onClick={store.resetGuestDemo}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.common.resetGuest}</span>
                </button>
              </div>
            </div>
          ) : null}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {activeTab === 'overview' ? (
                <OverviewDashboard
                  profile={profile}
                  language={language}
                  chapters={store.chapters}
                  studyTasks={store.studyTasks}
                  exams={store.exams}
                  effectiveMode={store.effectiveMode}
                  onNavigate={navigate}
                  onChangeMode={(mode) => store.updateUserProfile({ mode })}
                  onToggleTask={store.toggleStudyTaskComplete}
                  onComplete234={store.complete234Revision}
                />
              ) : null}

              {activeTab === 'syllabus' ? (
                <SyllabusTracker
                  grade={profile.grade}
                  language={language}
                  chapters={store.chapters}
                  defaultRevisionIntervals={profile.defaultRevisionIntervals}
                  onToggleComplete={store.toggleChapterCompleted}
                  onToggleTopic={store.toggleChapterTopic}
                  onUpdateChapter={store.updateChapter}
                  onAddChapter={store.addChapter}
                  onDeleteChapter={store.deleteChapter}
                  onApplyAiZones={store.applyAiZoneSuggestions}
                  onSyncCbseSyllabus={store.syncCbseSyllabus}
                />
              ) : null}

              {activeTab === 'revision' ? (
                <Revision234View
                  language={language}
                  chapters={store.chapters}
                  defaultIntervals={profile.defaultRevisionIntervals}
                  onSaveGlobalIntervals={(intervals) => store.updateUserProfile({ defaultRevisionIntervals: intervals })}
                  onComplete234={store.complete234Revision}
                  onUpdateChapter={store.updateChapter}
                />
              ) : null}

              {activeTab === 'planner' ? (
                <AiPlannerView
                  profile={profile}
                  language={language}
                  chapters={store.chapters}
                  studyTasks={store.studyTasks}
                  exams={store.exams}
                  effectiveMode={store.effectiveMode}
                  onSaveAiPlan={store.saveAiGeneratedPlan}
                  onAddTask={store.addStudyTask}
                  onUpdateTask={store.updateStudyTask}
                  onDeleteTask={store.deleteStudyTask}
                  onToggleTaskComplete={store.toggleStudyTaskComplete}
                  onReorderTasks={store.reorderStudyTasks}
                />
              ) : null}

              {activeTab === 'practice' ? (
                <PracticeAnalyticsView
                  grade={profile.grade}
                  language={language}
                  chapters={store.chapters}
                  sessions={store.practiceSessions}
                  onRecordPractice={store.recordPracticeResult}
                  onChangeZone={(id, zone) => store.updateChapter(id, { zone, zoneOverridden: true })}
                />
              ) : null}

              {activeTab === 'exams' ? (
                <ExamDatesheetView
                  grade={profile.grade}
                  language={language}
                  exams={store.exams}
                  chapters={store.chapters}
                  onSaveExam={store.saveExam}
                  onDeleteExam={store.deleteExam}
                />
              ) : null}

              {activeTab === 'profile' ? (
                <ProfileGamificationView
                  profile={profile}
                  language={language}
                  isGuest={store.isGuest}
                  chapters={store.chapters}
                  exams={store.exams}
                  onSaveProfile={store.updateUserProfile}
                  onSwitchGrade={store.switchGradeAndEnsureSyllabus}
                  onOpenSignIn={() => setAuthModalOpen(true)}
                  onResetGuest={store.resetGuestDemo}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Sign-In Modal for saving progress */}
      <AnimatePresence>
        {authModalOpen ? (
          <AuthView
            defaultGrade={profile.grade}
            onGoogleSignIn={store.handleGoogleSignIn}
            onEmailSignIn={store.handleEmailSignIn}
            onClose={() => setAuthModalOpen(false)}
            authError={store.authError}
            authNotice={store.authNotice}
            isLoading={store.authLoading}
          />
        ) : null}
      </AnimatePresence>

      {/* Gamified Celebration Toasts */}
      <div className="fixed bottom-5 right-5 z-50 space-y-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {store.toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto bg-slate-900 text-white rounded-xl p-4 shadow-lg border border-slate-800 flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-xs font-bold text-emerald-400">{t.title}</p>
                <p className="text-xs text-slate-200 mt-0.5">{t.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => store.dismissToast(t.id)}
                className="text-slate-400 hover:text-white cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PaceUpShell />
    </ErrorBoundary>
  );
}
