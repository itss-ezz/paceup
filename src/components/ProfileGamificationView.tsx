import { useEffect, useState } from 'react';
import { AlertTriangle, Award, Download, Flame, Lock, LogIn, RotateCcw, Save } from 'lucide-react';
import { BADGE_CATALOG } from '../data/cbseSyllabus';
import { UI_TEXT } from '../data/i18n';
import { calculateLevelInfo } from '../lib/gamification';
import type { AppLanguage, ChapterProgress, ExamDate, GradeLevel, StudyMode, UserProfile } from '../types/paceup';

interface ProfileGamificationViewProps {
  profile: UserProfile;
  language: AppLanguage;
  isGuest: boolean;
  chapters: ChapterProgress[];
  exams: ExamDate[];
  onSaveProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onSwitchGrade: (grade: GradeLevel) => Promise<void>;
  onOpenSignIn: () => void;
  onResetGuest: () => void;
}

export function ProfileGamificationView({
  profile,
  language,
  isGuest,
  chapters,
  exams,
  onSaveProfile,
  onSwitchGrade,
  onOpenSignIn,
  onResetGuest,
}: ProfileGamificationViewProps) {
  const t = UI_TEXT[language];
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [targetPercentage, setTargetPercentage] = useState(profile.targetPercentage);
  const [dailyStudyHours, setDailyStudyHours] = useState(profile.dailyStudyHours);
  const [studyDaysPerWeek, setStudyDaysPerWeek] = useState(profile.studyDaysPerWeek);
  const [mode, setMode] = useState<StudyMode>(profile.mode);
  const [intervalsText, setIntervalsText] = useState(profile.defaultRevisionIntervals.join(', '));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setTargetPercentage(profile.targetPercentage);
    setDailyStudyHours(profile.dailyStudyHours);
    setStudyDaysPerWeek(profile.studyDaysPerWeek);
    setMode(profile.mode);
    setIntervalsText(profile.defaultRevisionIntervals.join(', '));
  }, [profile]);

  const levelInfo = calculateLevelInfo(profile.xp);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const parsedIntervals = intervalsText
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n >= 1 && n <= 180)
      .slice(0, 10);

    await onSaveProfile({
      displayName: displayName.trim() || profile.displayName,
      targetPercentage: Math.max(35, Math.min(100, targetPercentage)),
      dailyStudyHours: Math.max(0.5, Math.min(16, dailyStudyHours)),
      studyDaysPerWeek: Math.max(1, Math.min(7, studyDaysPerWeek)),
      mode,
      language: 'en',
      defaultRevisionIntervals: parsedIntervals.length ? parsedIntervals : [2, 3, 4, 7, 14, 30],
    });
    setSaving(false);
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), profile, chapters, exams }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `paceup-class-${profile.grade}-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {isGuest ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-950">{t.common.guestBannerTitle}</p>
              <p className="text-xs text-amber-900 mt-1">{t.common.guestBannerBody}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{t.common.signInToSave}</span>
            </button>
            <button
              type="button"
              onClick={onResetGuest}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.common.resetGuest}</span>
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Editable Profile Form */}
        <form onSubmit={handleSave} className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Student Profile &amp; Preferences
              </h1>
              <p className="text-xs text-slate-500 mt-1">{profile.email}</p>
            </div>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                CBSE Class Track
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['9', '10'] as GradeLevel[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => void onSwitchGrade(g)}
                    className={`py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                      profile.grade === g
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Class {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Percentage (%)
              </label>
              <input
                type="number"
                min={35}
                max={100}
                value={targetPercentage}
                onChange={(e) => setTargetPercentage(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Daily Study Hours
              </label>
              <input
                type="number"
                min={0.5}
                max={16}
                step={0.5}
                value={dailyStudyHours}
                onChange={(e) => setDailyStudyHours(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Study Days Per Week
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={studyDaysPerWeek}
                onChange={(e) => setStudyDaysPerWeek(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Study Mode Override
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as StudyMode)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="auto">
                  Auto (Switch at 100% Syllabus)
                </option>
                <option value="learning">{t.common.syllabusMode}</option>
                <option value="revision">{t.common.revisionMode}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default 234 Revision Intervals (days, comma separated)
              </label>
              <input
                type="text"
                value={intervalsText}
                onChange={(e) => setIntervalsText(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
            </button>
          </div>
        </form>

        {/* Rank & XP Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            <img
              src="/src/assets/images/paceup_badge_master_1796283680728.jpg"
              alt="PaceUp Academic Rank Emblem"
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
            />
            <div>
              <p className="text-xs font-semibold text-indigo-600">Level {levelInfo.level}</p>
              <h2 className="text-xl font-extrabold text-slate-900">{levelInfo.title}</h2>
              <div className="flex items-center gap-3 text-xs text-slate-600 mt-1 tabular-nums">
                <span className="font-mono font-bold text-slate-900">{profile.xp} XP</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-orange-600 font-semibold">
                  <Flame className="w-3.5 h-3.5" /> {profile.streakDays} {language === 'hi' ? 'दिन स्ट्रीक' : 'day streak'}
                </span>
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-500 mb-1.5 tabular-nums">
              <span>{language === 'hi' ? `लेवल ${levelInfo.level + 1} प्रगति` : `Progress to Level ${levelInfo.level + 1}`}</span>
              <span className="font-mono">{levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP</span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
            <p><strong>{language === 'hi' ? 'XP कैसे कमाएँ:' : 'How to earn XP:'}</strong></p>
            <p className="tabular-nums">+10 XP topic check · +25 XP study block · +45 XP 234 revision · +60 XP chapter finished · +20–140 XP practice quiz</p>
          </div>
        </div>
      </div>

      {/* Badges Trophy Room */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold text-slate-900">Achievement Badges</h2>
          </div>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {profile.unlockedBadges.length} / {BADGE_CATALOG.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BADGE_CATALOG.map((badge) => {
            const unlocked = profile.unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`p-4 rounded-xl border transition-colors ${
                  unlocked
                    ? 'bg-amber-50/50 border-amber-200'
                    : 'bg-slate-50/60 border-slate-200 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{badge.title}</span>
                  {unlocked ? (
                    <Award className="w-4 h-4 text-amber-600 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-1">{badge.description}</p>
                <p className="text-[11px] font-mono text-slate-500 mt-2 tabular-nums">
                  {unlocked ? 'Unlocked' : 'Locked'} · +{badge.xpBonus} XP milestone
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
