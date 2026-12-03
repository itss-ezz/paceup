import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Flame,
  HelpCircle,
  Lock,
  RefreshCw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { formatChapterTitle, translateSubject, UI_TEXT } from '../data/i18n';
import { calculateLevelInfo, daysBetweenISO, getEffectiveIntervals, getTodayISO } from '../lib/gamification';
import { ZoneBadge } from './ZoneControl';
import type { AppLanguage, ChapterProgress, ExamDate, StudyMode, StudyPlanTask, UserProfile } from '../types/paceup';

export type NavTab = 'overview' | 'syllabus' | 'revision' | 'planner' | 'practice' | 'exams' | 'profile';

interface OverviewDashboardProps {
  profile: UserProfile;
  language: AppLanguage;
  chapters: ChapterProgress[];
  studyTasks: StudyPlanTask[];
  exams: ExamDate[];
  effectiveMode: 'learning' | 'revision';
  onNavigate: (tab: NavTab) => void;
  onChangeMode: (mode: StudyMode) => Promise<void>;
  onToggleTask: (task: StudyPlanTask) => Promise<void>;
  onComplete234: (chapter: ChapterProgress) => Promise<void>;
}

export function OverviewDashboard({
  profile,
  language,
  chapters,
  studyTasks,
  exams,
  effectiveMode,
  onNavigate,
  onChangeMode,
  onToggleTask,
  onComplete234,
}: OverviewDashboardProps) {
  const [showGuide, setShowGuide] = useState(true);
  const t = UI_TEXT[language];
  const todayISO = getTodayISO();
  const completedCount = chapters.filter((c) => c.completed).length;
  const totalCount = chapters.length || 1;
  const completionPct = Math.round((completedCount / totalCount) * 100);

  const redChapters = chapters.filter((c) => c.zone === 'red');
  const yellowChapters = chapters.filter((c) => c.zone === 'yellow');
  const greenChapters = chapters.filter((c) => c.zone === 'green');

  const dueRevisions = chapters
    .filter((c) => c.nextRevisionDate && c.nextRevisionDate <= todayISO)
    .sort((a, b) => a.nextRevisionDate.localeCompare(b.nextRevisionDate));

  const todayTasks = studyTasks
    .filter((tk) => tk.date === todayISO || tk.planScope === 'daily')
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const plannedMinutes = todayTasks.reduce((sum, tk) => sum + tk.durationMinutes, 0);
  const goalMinutes = Math.round(profile.dailyStudyHours * 60);

  const upcomingExams = exams
    .map((ex) => ({ ...ex, daysLeft: daysBetweenISO(todayISO, ex.examDate) }))
    .filter((ex) => ex.daysLeft >= 0)
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const nearestExam = upcomingExams[0];

  const levelInfo = calculateLevelInfo(profile.xp);

  return (
    <div className="space-y-6">
      {/* Mode & Welcome Header */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
            <span className={effectiveMode === 'revision' ? 'text-emerald-700' : 'text-indigo-700'}>
              {effectiveMode === 'revision' ? t.common.revisionMode : t.common.syllabusMode}
            </span>
            <span aria-hidden="true">·</span>
            <span>CBSE Class {profile.grade}</span>
            <span aria-hidden="true">·</span>
            <span>{language === 'hi' ? `लक्ष्य ${profile.targetPercentage}%` : `Target ${profile.targetPercentage}%`}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight [text-wrap:balance]">
            {language === 'hi'
              ? `नमस्ते ${profile.displayName.split(' ')[0]} — आज की पढ़ाई की रफ़्तार बनाए रखें।`
              : `Welcome back, ${profile.displayName.split(' ')[0]} — keep your pace steady today.`}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {effectiveMode === 'revision'
              ? language === 'hi'
                ? 'आपका पाठ्यक्रम पूरा हो चुका है। अब 234 दोहराव, लाल क्षेत्र के अभ्यास और मॉक टेस्ट पर ध्यान दें।'
                : 'Your Class syllabus is complete. PaceUp has shifted your focus to 234 spaced repetition cycles, Red Zone drills, and timed practice.'
              : language === 'hi'
              ? `आपने ${totalCount} में से ${completedCount} अध्याय पूरे कर लिए हैं। सभी अध्याय पूरे करने पर दोहराव + अभ्यास मोड अपने आप खुल जाएगा।`
              : `You have completed ${completedCount} of ${totalCount} chapters. Finishing all chapters automatically unlocks Revision + Practice Mode.`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
          <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-xl">
            {(['auto', 'learning', 'revision'] as StudyMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => void onChangeMode(m)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  profile.mode === m
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m === 'auto' ? t.common.autoMode : m === 'learning' ? t.common.syllabusMode : t.common.revisionMode}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t.common.openAiPlanner}</span>
          </button>
        </div>
      </motion.section>

      {/* First-Time Student Quick Guide */}
      {showGuide ? (
        <section className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>{t.overview.quickGuideTitle}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-indigo-950/90 leading-relaxed">
                <p>{t.overview.step1}</p>
                <p>{t.overview.step2}</p>
                <p>{t.overview.step3}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Hide quick guide"
              className="p-1 text-indigo-700 hover:text-indigo-950 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </section>
      ) : null}

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{t.overview.syllabusProgress}</span>
            <BookOpen className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">{completionPct}%</span>
              <span className="text-xs text-slate-500 tabular-nums">{completedCount}/{totalCount}</span>
            </div>
            <div className="mt-3 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{t.overview.revisionsDue}</span>
            <RefreshCw className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">{dueRevisions.length}</span>
              <span className="text-xs text-slate-500">{language === 'hi' ? 'आज के लिए' : 'due today'}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('revision')}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
            >
              <span>{language === 'hi' ? '234 सूची देखें' : 'Review 234 queue'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Lv {levelInfo.level} · {levelInfo.title}</span>
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <div className="mt-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">{profile.xp} XP</span>
              <span className="text-xs font-semibold text-orange-600 tabular-nums">{profile.streakDays}d streak</span>
            </div>
            <div className="mt-3 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-orange-500 rounded-full transition-all duration-500"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{t.overview.nextExam}</span>
            <CalendarClock className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-3">
            {nearestExam ? (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">
                    {nearestExam.daysLeft}d
                  </span>
                  <span className="text-xs text-slate-500 truncate">{translateSubject(nearestExam.subject, language)}</span>
                </div>
                <p className="mt-3 text-xs text-slate-500 truncate">
                  {nearestExam.examDate} {nearestExam.isApproximate ? '· Approx.' : ''}
                </p>
              </>
            ) : (
              <>
                <span className="text-lg font-bold text-slate-900">No upcoming dates</span>
                <button
                  type="button"
                  onClick={() => onNavigate('exams')}
                  className="mt-3 block text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  Add custom exam dates →
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Main Split: Today's Plan + 234 Queue & Zones */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{t.overview.todaysQueue}</h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {todayTasks.filter((tk) => tk.completed).length}/{todayTasks.length} blocks done · {plannedMinutes} min planned / {goalMinutes} min daily goal ({profile.dailyStudyHours}h)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              {language === 'hi' ? 'योजना संपादित करें →' : 'Manage Plan →'}
            </button>
          </div>

          {todayTasks.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800">No tasks scheduled for today yet.</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Let Gemini AI generate a complete {profile.dailyStudyHours}h schedule around your Red Zone chapters and 234 revisions.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Generate Today’s Plan</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {todayTasks.map((task) => (
                <div key={task.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => void onToggleTask(task)}
                      aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        task.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 bg-white hover:border-indigo-500'
                      }`}
                    >
                      {task.completed ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
                    </button>
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold ${task.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                        <span>{translateSubject(task.subject, language)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{task.durationMinutes} min</span>
                        <span aria-hidden="true">·</span>
                        <span>{task.taskType === 'revision_234' ? '234 Revision' : task.taskType === 'practice' ? 'Practice' : 'Syllabus'}</span>
                        {task.locked ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-indigo-600 font-medium">
                              <Lock className="w-3 h-3" /> Locked
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <ZoneBadge zone={task.zone} language={language} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: 234 Due Today + Zone Summary */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">{t.overview.revisionsDue}</h2>
              <button
                type="button"
                onClick={() => onNavigate('revision')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer whitespace-nowrap"
              >
                {language === 'hi' ? 'सभी देखें →' : 'All Schedules →'}
              </button>
            </div>
            {dueRevisions.length === 0 ? (
              <div className="py-6 text-xs text-slate-500 leading-relaxed">
                {language === 'hi'
                  ? 'अभी कोई 234 दोहराव बकाया नहीं है। पाठ्यक्रम में कोई भी अध्याय पूरा करने पर 2 → 3 → 4 दिन की सूची अपने आप जुड़ जाएगी।'
                  : 'No 234 revisions due right now. Mark any chapter complete in the Syllabus Tracker to automatically trigger its 2 → 3 → 4 day cycle.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {dueRevisions.slice(0, 4).map((ch) => {
                  const intervals = getEffectiveIntervals(ch, profile.defaultRevisionIntervals);
                  return (
                    <div key={ch.id} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{formatChapterTitle(ch, language)}</p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {translateSubject(ch.subject, language)} · Stage {ch.revisionStage} · Due {ch.nextRevisionDate} · [{intervals.slice(0, 3).join('-')}]d
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void onComplete234(ch)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Revised (+45 XP)
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-rose-600" />
                <h2 className="text-lg font-bold text-slate-900">{t.overview.zoneDistribution}</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('syllabus')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer whitespace-nowrap"
              >
                {language === 'hi' ? 'ज़ोन बदलें →' : 'Edit Zones →'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 py-4 text-center">
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                <p className="text-2xl font-extrabold text-rose-700 font-mono tabular-nums">{redChapters.length}</p>
                <p className="text-xs font-semibold text-rose-800 mt-0.5">{t.common.redZone}</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-2xl font-extrabold text-amber-700 font-mono tabular-nums">{yellowChapters.length}</p>
                <p className="text-xs font-semibold text-amber-800 mt-0.5">{t.common.yellowZone}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-2xl font-extrabold text-emerald-700 font-mono tabular-nums">{greenChapters.length}</p>
                <p className="text-xs font-semibold text-emerald-800 mt-0.5">{t.common.greenZone}</p>
              </div>
            </div>

            {redChapters.length > 0 ? (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-500">
                  {language === 'hi' ? 'प्रमुख लाल क्षेत्र अध्याय' : 'Focus Red Zone Chapters'}
                </p>
                {redChapters.slice(0, 3).map((ch) => (
                  <div key={ch.id} className="flex items-center justify-between gap-3 text-xs py-1">
                    <span className="font-semibold text-slate-800 truncate">{formatChapterTitle(ch, language)}</span>
                    <span className="text-slate-500 shrink-0 tabular-nums">{translateSubject(ch.subject, language)} · {ch.weightage}m</span>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Award className="w-4 h-4 text-amber-500" />
                {profile.unlockedBadges.length} {language === 'hi' ? 'बैज अनलॉक' : 'badges unlocked'}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                {language === 'hi' ? 'ट्राफी कक्ष →' : 'View Trophy Room →'}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
