import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, HelpCircle, RefreshCw, RotateCcw, Sliders } from 'lucide-react';
import { formatChapterTitle, translateSubject, UI_TEXT } from '../data/i18n';
import { addDaysISO, getEffectiveIntervals, getTodayISO } from '../lib/gamification';
import { ZoneBadge } from './ZoneControl';
import type { AppLanguage, ChapterProgress } from '../types/paceup';

interface Revision234ViewProps {
  language: AppLanguage;
  chapters: ChapterProgress[];
  defaultIntervals: number[];
  onSaveGlobalIntervals: (intervals: number[]) => Promise<void>;
  onComplete234: (chapter: ChapterProgress) => Promise<void>;
  onUpdateChapter: (chapterId: string, patch: Partial<ChapterProgress>) => Promise<void>;
}

export function Revision234View({
  language,
  chapters,
  defaultIntervals,
  onSaveGlobalIntervals,
  onComplete234,
  onUpdateChapter,
}: Revision234ViewProps) {
  const t = UI_TEXT[language];
  const todayISO = getTodayISO();
  const [intervalsInput, setIntervalsInput] = useState(defaultIntervals.join(', '));
  const [tab, setTab] = useState<'due' | 'upcoming' | 'unscheduled'>('due');

  const dueChapters = useMemo(
    () =>
      chapters
        .filter((c) => c.nextRevisionDate && c.nextRevisionDate <= todayISO)
        .sort((a, b) => a.nextRevisionDate.localeCompare(b.nextRevisionDate)),
    [chapters, todayISO]
  );

  const upcomingChapters = useMemo(
    () =>
      chapters
        .filter((c) => c.nextRevisionDate && c.nextRevisionDate > todayISO)
        .sort((a, b) => a.nextRevisionDate.localeCompare(b.nextRevisionDate)),
    [chapters, todayISO]
  );

  const unscheduledChapters = useMemo(
    () => chapters.filter((c) => !c.nextRevisionDate),
    [chapters]
  );

  const handleSaveGlobal = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = intervalsInput
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n >= 1 && n <= 180)
      .slice(0, 10);
    if (parsed.length === 0) return;
    await onSaveGlobalIntervals(parsed);
  };

  const handleEnrollChapter = async (ch: ChapterProgress) => {
    const intervals = getEffectiveIntervals(ch, defaultIntervals);
    await onUpdateChapter(ch.id, {
      revisionStage: 1,
      nextRevisionDate: addDaysISO(todayISO, intervals[0] || 2),
      lastRevisedDate: todayISO,
    });
  };

  const list = tab === 'due' ? dueChapters : tab === 'upcoming' ? upcomingChapters : unscheduledChapters;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div>
            <p className="text-xs font-semibold text-indigo-600">
              {language === 'hi' ? 'स्पेस्ड रिपीटिशन इंजन' : 'Spaced Repetition Engine'}
            </p>
            <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{t.revision.title}</h1>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              {t.revision.guide}
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
            <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <span>
              {language === 'hi'
                ? 'पाठ्यक्रम में किसी अध्याय को पूरा करते ही वह अपने आप Cycle 1 (+2 दिन) में जुड़ जाता है, या आप नीचे "Not Started" से किसी भी अध्याय को अभी शुरू कर सकते हैं।'
                : 'Chapters enter Cycle 1 (+2 days) automatically when marked complete, or you can manually enroll any chapter anytime from the Not Started tab below.'}
            </span>
          </div>

          <form onSubmit={handleSaveGlobal} className="flex flex-col sm:flex-row sm:items-end gap-3 pt-1">
            <div className="flex-1">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                <span>{language === 'hi' ? 'डिफ़ॉल्ट दोहराव अंतराल (दिन)' : 'Global Revision Intervals (days, comma separated)'}</span>
              </label>
              <input
                type="text"
                value={intervalsInput}
                onChange={(e) => setIntervalsInput(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {language === 'hi' ? 'अंतराल सेव करें' : 'Save Default Cadence'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl overflow-hidden border border-slate-200 aspect-4/3 bg-slate-50">
            <img
              src="/src/assets/images/paceup_revision_cycle_1796283682679.jpg"
              alt="234 spaced repetition study cycle diagram"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Queue Tabs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('due')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'due' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {language === 'hi' ? `आज देय (${dueChapters.length})` : `Due Now (${dueChapters.length})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('upcoming')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'upcoming' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {language === 'hi' ? `आगामी (${upcomingChapters.length})` : `Upcoming (${upcomingChapters.length})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('unscheduled')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'unscheduled' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {language === 'hi' ? `शुरू नहीं (${unscheduledChapters.length})` : `Not Started (${unscheduledChapters.length})`}
            </button>
          </div>
          <p className="text-xs text-slate-500 tabular-nums">Today: {todayISO}</p>
        </div>

        {list.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            {tab === 'due'
              ? 'All caught up! No revisions due today.'
              : tab === 'upcoming'
              ? 'No upcoming revisions scheduled yet.'
              : 'Every chapter is already inside the 234 revision loop!'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {list.map((ch) => {
              const intervals = getEffectiveIntervals(ch, defaultIntervals);
              return (
                <div key={ch.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-bold text-slate-900">{formatChapterTitle(ch, language)}</span>
                      <ZoneBadge zone={ch.zone} overridden={ch.zoneOverridden} language={language} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span>{translateSubject(ch.subject, language)}</span>
                      <span aria-hidden="true">·</span>
                      <span>Cycle Stage {ch.revisionStage}</span>
                      <span aria-hidden="true">·</span>
                      <span>Sequence: [{intervals.join(' → ')}]d</span>
                      {ch.lastRevisedDate ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Last: {ch.lastRevisedDate}</span>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {tab !== 'unscheduled' ? (
                      <>
                        <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <input
                            type="date"
                            value={ch.nextRevisionDate}
                            onChange={(e) => void onUpdateChapter(ch.id, { nextRevisionDate: e.target.value })}
                            className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg font-mono"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => void onComplete234(ch)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Complete Revision (+45 XP)</span>
                        </button>
                        <button
                          type="button"
                          title="Reset 234 cycle"
                          onClick={() =>
                            void onUpdateChapter(ch.id, { revisionStage: 0, nextRevisionDate: '', lastRevisedDate: '' })
                          }
                          className="p-2 text-slate-500 hover:text-rose-600 border border-slate-200 rounded-xl cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleEnrollChapter(ch)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Start 234 Cycle (+{intervals[0] || 2}d)</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
