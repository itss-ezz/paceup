import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { OFFICIAL_CBSE_SUBJECTS } from '../data/cbseSyllabus';
import { UI_TEXT } from '../data/i18n';
import { ZoneBadge, ZoneSwitcher } from './ZoneControl';
import type { AppLanguage, ChapterProgress, GradeLevel, TopicItem, ZoneType } from '../types/paceup';

interface SyllabusTrackerProps {
  grade: GradeLevel;
  language: AppLanguage;
  chapters: ChapterProgress[];
  defaultRevisionIntervals: number[];
  onToggleComplete: (chapter: ChapterProgress) => Promise<void>;
  onToggleTopic: (chapter: ChapterProgress, topicId: string) => Promise<void>;
  onUpdateChapter: (chapterId: string, patch: Partial<ChapterProgress>) => Promise<void>;
  onAddChapter: (input: { subject: string; title: string; weightage: number; zone: ZoneType; topics: string[] }) => Promise<void>;
  onDeleteChapter: (chapterId: string) => Promise<void>;
  onApplyAiZones: (suggestions: Array<{ chapterId: string; suggestedZone: ZoneType }>, respectOverrides: boolean) => Promise<void>;
  onSyncCbseSyllabus?: () => Promise<void>;
}

export function SyllabusTracker({
  grade,
  language,
  chapters,
  defaultRevisionIntervals,
  onToggleComplete,
  onToggleTopic,
  onUpdateChapter,
  onAddChapter,
  onDeleteChapter,
  onApplyAiZones,
  onSyncCbseSyllabus,
}: SyllabusTrackerProps) {
  const t = UI_TEXT[language];

  // Subject-wise tabs ONLY — always keep all 5 core CBSE subjects + any custom user subjects
  const subjects = useMemo(() => {
    const list: string[] = [...OFFICIAL_CBSE_SUBJECTS];
    chapters.forEach((c) => {
      if (!list.includes(c.subject)) list.push(c.subject);
    });
    return list;
  }, [chapters]);

  const [subjectFilter, setSubjectFilter] = useState<string>(subjects[0] || 'Mathematics');
  const [zoneFilter, setZoneFilter] = useState<'all' | ZoneType>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [newTopicText, setNewTopicText] = useState('');

  useEffect(() => {
    if (!subjects.includes(subjectFilter)) {
      setSubjectFilter(subjects[0] || 'Mathematics');
    }
  }, [subjects, subjectFilter]);

  // Add Chapter Form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSubject, setNewSubject] = useState('Mathematics');
  const [newTitle, setNewTitle] = useState('');
  const [newWeightage, setNewWeightage] = useState(6);
  const [newZone, setNewZone] = useState<ZoneType>('yellow');
  const [newTopicsCSV, setNewTopicsCSV] = useState('Core Concepts, NCERT Examples, Practice Exercises');

  // AI Zone Advisor & CBSE Restore
  const [aiLoading, setAiLoading] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiReasons, setAiReasons] = useState<Record<string, string>>({});
  const [respectOverrides, setRespectOverrides] = useState(true);

  const filtered = useMemo(() => {
    return chapters
      .filter((c) => c.subject === subjectFilter)
      .filter((c) => (zoneFilter === 'all' ? true : c.zone === zoneFilter))
      .filter((c) =>
        searchTerm.trim()
          ? c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (c.titleHi && c.titleHi.toLowerCase().includes(searchTerm.toLowerCase()))
          : true
      )
      .sort((a, b) => a.priority - b.priority || a.orderIndex - b.orderIndex);
  }, [chapters, subjectFilter, zoneFilter, searchTerm]);

  const handleRunAiZones = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const payload = {
        grade,
        chapters: chapters.map((c) => ({
          id: c.id,
          subject: c.subject,
          title: c.title,
          zone: c.zone,
          completed: c.completed,
          confidence: c.confidence,
          weightage: c.weightage,
          priority: c.priority,
          revisionStage: c.revisionStage,
          nextRevisionDate: c.nextRevisionDate,
          topicsCompleted: c.topics.filter((tp) => tp.done).length,
          topicsTotal: c.topics.length,
          quizAccuracy: c.quizAttempts > 0 ? Math.round((c.quizCorrect / c.quizAttempts) * 100) : null,
        })),
      };
      const res = await fetch('/api/ai/suggest-zones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze chapters');
      }
      const suggestions = (data.suggestions || []) as Array<{
        chapterId: string;
        suggestedZone: ZoneType;
        reason: string;
      }>;
      const reasonMap: Record<string, string> = {};
      suggestions.forEach((s) => {
        reasonMap[s.chapterId] = s.reason;
      });
      setAiReasons(reasonMap);
      await onApplyAiZones(suggestions, respectOverrides);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach Gemini AI Zone Advisor.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onAddChapter({
      subject: newSubject,
      title: newTitle,
      weightage: newWeightage,
      zone: newZone,
      topics: newTopicsCSV
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setSubjectFilter(newSubject);
    setNewTitle('');
    setShowAddForm(false);
  };

  const handleAddTopic = async (chapter: ChapterProgress) => {
    if (!newTopicText.trim()) return;
    const nextTopics: TopicItem[] = [
      ...chapter.topics,
      { id: `tp_${Date.now()}`, title: newTopicText.trim(), done: false },
    ];
    await onUpdateChapter(chapter.id, { topics: nextTopics });
    setNewTopicText('');
  };

  const handleDeleteTopic = async (chapter: ChapterProgress, topicId: string) => {
    const nextTopics = chapter.topics.filter((tp) => tp.id !== topicId);
    await onUpdateChapter(chapter.id, { topics: nextTopics });
  };

  const handlePriorityStep = async (chapter: ChapterProgress, delta: number) => {
    const nextPriority = Math.max(1, Math.min(99, chapter.priority + delta));
    await onUpdateChapter(chapter.id, { priority: nextPriority });
  };

  const completedTotal = chapters.filter((c) => c.completed).length;

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {t.syllabus.titlePrefix} {grade} {t.syllabus.titleSuffix}
            </h1>
            <p className="text-sm text-slate-500 mt-1 tabular-nums">
              {completedTotal} / {chapters.length} chapters completed · Select any of the 5 CBSE subject tabs below to manage chapters, sub-topics, zones, and priorities.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={respectOverrides}
                onChange={(e) => setRespectOverrides(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              <span>Preserve manual zones</span>
            </label>
            {onSyncCbseSyllabus ? (
              <button
                type="button"
                disabled={syncLoading}
                onClick={async () => {
                  setSyncLoading(true);
                  try {
                    await onSyncCbseSyllabus();
                  } finally {
                    setSyncLoading(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{syncLoading ? 'Syncing...' : 'Restore CBSE Syllabus'}</span>
              </button>
            ) : null}
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => void handleRunAiZones()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLoading ? 'Analyzing...' : 'AI Zone Advisor'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNewSubject(subjectFilter);
                setShowAddForm((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{t.common.addChapter}</span>
            </button>
          </div>
        </div>

        {/* Zone & Priority Student Guidance Strip */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
          <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <span>{t.syllabus.guideBanner}</span>
        </div>

        {aiError ? (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">{aiError}</div>
        ) : null}

        {/* Add Chapter Inline Form */}
        {showAddForm ? (
          <form onSubmit={handleCreateChapter} className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
              <input
                type="text"
                required
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Mathematics"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chapter Title</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Sample Paper Extra Practice"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Marks Weight</label>
              <input
                type="number"
                min={1}
                max={30}
                value={newWeightage}
                onChange={(e) => setNewWeightage(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Zone</label>
              <select
                value={newZone}
                onChange={(e) => setNewZone(e.target.value as ZoneType)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
              >
                <option value="red">Red Zone (Urgent)</option>
                <option value="yellow">Yellow Zone (Core)</option>
                <option value="green">Green Zone (Confident)</option>
              </select>
            </div>
            <div className="md:col-span-9">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Topics (comma separated)</label>
              <input
                type="text"
                value={newTopicsCSV}
                onChange={(e) => setNewTopicsCSV(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div className="md:col-span-3 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 py-2 px-4 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 cursor-pointer"
              >
                Save Chapter
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="py-2 px-3 bg-white border border-slate-200 text-slate-600 text-xs font-semibold rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {/* Subject-Wise Tabs Only (No "All" Tab) + Zone Filter + Search */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {subjects.map((subj) => {
              const subjList = chapters.filter((c) => c.subject === subj);
              const subjDone = subjList.filter((c) => c.completed).length;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    subjectFilter === subj ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {subj} ({subjDone}/{subjList.length})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(['all', 'red', 'yellow', 'green'] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZoneFilter(z)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    zoneFilter === z ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {z === 'all' ? 'All Zones' : z === 'red' ? 'Red' : z === 'yellow' ? 'Yellow' : 'Green'}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search chapters..."
                className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-48"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Chapter List for Selected Subject */}
      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-500">
              No chapters match your filters in {subjectFilter}.
            </p>
            {onSyncCbseSyllabus && chapters.filter((c) => c.subject === subjectFilter).length === 0 ? (
              <button
                type="button"
                onClick={() => void onSyncCbseSyllabus()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Official {subjectFilter} Chapters</span>
              </button>
            ) : null}
          </div>
        ) : (
          filtered.map((ch) => {
            const doneTopics = ch.topics.filter((tp) => tp.done).length;
            const totalTopics = ch.topics.length;
            const isExpanded = expandedId === ch.id;
            const intervalsLabel = (ch.customIntervals.length ? ch.customIntervals : defaultRevisionIntervals)
              .slice(0, 3)
              .join('-');

            return (
              <div key={ch.id} className="p-5 transition-colors hover:bg-slate-50/50">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => void onToggleComplete(ch)}
                      aria-label={`Mark ${ch.title} ${ch.completed ? 'incomplete' : 'complete'}`}
                      className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        ch.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 bg-white hover:border-indigo-500'
                      }`}
                    >
                      {ch.completed ? <CheckCircle2 className="w-4 h-4" /> : null}
                    </button>

                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : ch.id)}
                        className="inline-flex items-center gap-1.5 text-left font-bold text-slate-900 hover:text-indigo-600 transition-colors cursor-pointer"
                      >
                        {isExpanded ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
                        <span className={ch.completed ? 'line-through text-slate-500' : ''}>
                          {ch.title}
                        </span>
                      </button>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1 tabular-nums">
                        <span>{doneTopics}/{totalTopics} topics</span>
                        <span aria-hidden="true">·</span>
                        <span>{ch.weightage} marks</span>
                        <span aria-hidden="true">·</span>
                        <span>Priority #{ch.priority}</span>
                        <span aria-hidden="true">·</span>
                        <span>234: [{intervalsLabel}]d</span>
                        {ch.nextRevisionDate ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 font-medium">Next Rev: {ch.nextRevisionDate}</span>
                          </>
                        ) : null}
                      </div>
                      {aiReasons[ch.id] ? (
                        <p className="text-xs text-indigo-700 mt-1">
                          AI Note ({ch.aiSuggestedZone.toUpperCase()}): {aiReasons[ch.id]}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <ZoneSwitcher
                      value={ch.zone}
                      compact
                      language={language}
                      onChange={(zone) =>
                        void onUpdateChapter(ch.id, {
                          zone,
                          zoneOverridden: true,
                          priority: zone === 'red' ? 1 : zone === 'yellow' ? 2 : 3,
                        })
                      }
                    />
                    <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white">
                      <button
                        type="button"
                        title="Higher priority (moves earlier in AI study plan)"
                        onClick={() => void handlePriorityStep(ch, -1)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Lower priority"
                        onClick={() => void handlePriorityStep(ch, 1)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border-l border-slate-200 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : ch.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {isExpanded ? 'Hide Details' : 'Topics & Edit'}
                    </button>
                  </div>
                </div>

                {/* Expanded Chapter Editor */}
                {isExpanded ? (
                  <div className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-slate-700">
                          Topic-Wise Breakdown
                        </h3>
                        <ZoneBadge zone={ch.zone} overridden={ch.zoneOverridden} language={language} />
                      </div>
                      <div className="space-y-2">
                        {ch.topics.map((topic) => (
                          <div key={topic.id} className="flex items-center justify-between gap-2 py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-lg">
                            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer flex-1">
                              <input
                                type="checkbox"
                                checked={topic.done}
                                onChange={() => void onToggleTopic(ch, topic.id)}
                                className="rounded border-slate-300 text-indigo-600"
                              />
                              <span className={topic.done ? 'line-through text-slate-400' : ''}>{topic.title}</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => void handleDeleteTopic(ch, topic.id)}
                              className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                              aria-label="Delete topic"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={newTopicText}
                          onChange={(e) => setNewTopicText(e.target.value)}
                          placeholder="Add custom topic..."
                          className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => void handleAddTopic(ch)}
                          className="px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                        >
                          Add Topic
                        </button>
                      </div>
                    </div>

                    <div className="lg:col-span-6 space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Confidence ({ch.confidence}/5)
                          </label>
                          <input
                            type="range"
                            min={1}
                            max={5}
                            value={ch.confidence}
                            onChange={(e) => void onUpdateChapter(ch.id, { confidence: Number(e.target.value) })}
                            className="w-full accent-indigo-600"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Hours Spent</label>
                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            value={ch.hoursSpent}
                            onChange={(e) => void onUpdateChapter(ch.id, { hoursSpent: Math.max(0, Number(e.target.value)) })}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Weightage (Marks)</label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={ch.weightage}
                            onChange={(e) => void onUpdateChapter(ch.id, { weightage: Math.max(1, Number(e.target.value)) })}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg tabular-nums"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Custom 234 Intervals (days; leave empty for [{defaultRevisionIntervals.join(', ')}])
                        </label>
                        <input
                          type="text"
                          defaultValue={ch.customIntervals.join(', ')}
                          onBlur={(e) => {
                            const nums = e.target.value
                              .split(',')
                              .map((s) => parseInt(s.trim(), 10))
                              .filter((n) => !Number.isNaN(n) && n >= 1 && n <= 180)
                              .slice(0, 10);
                            void onUpdateChapter(ch.id, { customIntervals: nums });
                          }}
                          placeholder="e.g. 2, 3, 4, 7, 14"
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Chapter Notes &amp; Formula Reminders</label>
                        <textarea
                          rows={2}
                          defaultValue={ch.notes}
                          onBlur={(e) => void onUpdateChapter(ch.id, { notes: e.target.value.slice(0, 1000) })}
                          placeholder="Key NCERT theorems, tricky examples, or mistakes to avoid..."
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-slate-500">
                          AI suggested: <strong className="uppercase">{ch.aiSuggestedZone}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => void onDeleteChapter(ch.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Chapter</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
