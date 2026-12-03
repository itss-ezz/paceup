import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  HelpCircle,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import { translateSubject, UI_TEXT } from '../data/i18n';
import { getTodayISO } from '../lib/gamification';
import { ZoneBadge } from './ZoneControl';
import type { AppLanguage, ChapterProgress, ExamDate, PlanScope, StudyPlanTask, UserProfile, ZoneType } from '../types/paceup';

interface AiPlannerViewProps {
  profile: UserProfile;
  language: AppLanguage;
  chapters: ChapterProgress[];
  studyTasks: StudyPlanTask[];
  exams: ExamDate[];
  effectiveMode: 'learning' | 'revision';
  onSaveAiPlan: (
    scope: PlanScope,
    tasks: Array<{
      date: string;
      dayLabel: string;
      subject: string;
      chapterId: string;
      chapterTitle: string;
      taskType: StudyPlanTask['taskType'];
      title: string;
      durationMinutes: number;
      zone: ZoneType;
      aiReason: string;
    }>
  ) => Promise<void>;
  onAddTask: (input: {
    planScope: PlanScope;
    date: string;
    dayLabel: string;
    subject: string;
    chapterId: string;
    chapterTitle: string;
    taskType: StudyPlanTask['taskType'];
    title: string;
    durationMinutes: number;
    zone: ZoneType;
  }) => Promise<void>;
  onUpdateTask: (taskId: string, patch: Partial<StudyPlanTask>) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onToggleTaskComplete: (task: StudyPlanTask) => Promise<void>;
  onReorderTasks: (a: StudyPlanTask, b: StudyPlanTask) => Promise<void>;
}

export function AiPlannerView({
  profile,
  language,
  chapters,
  studyTasks,
  exams,
  effectiveMode,
  onSaveAiPlan,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onToggleTaskComplete,
  onReorderTasks,
}: AiPlannerViewProps) {
  const t = UI_TEXT[language];
  const todayISO = getTodayISO();
  const [scope, setScope] = useState<PlanScope>('daily');
  const [generating, setGenerating] = useState(false);
  const [strategySummary, setStrategySummary] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Manual Task Form
  const [showAdd, setShowAdd] = useState(false);
  const [taskDate, setTaskDate] = useState(todayISO);
  const [taskSubject, setTaskSubject] = useState('Mathematics');
  const [taskChapterId, setTaskChapterId] = useState('');
  const [taskType, setTaskType] = useState<StudyPlanTask['taskType']>('custom');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDuration, setTaskDuration] = useState(45);
  const [taskZone, setTaskZone] = useState<ZoneType>('yellow');

  // Inline Editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDuration, setEditDuration] = useState(45);

  const scopedTasks = useMemo(
    () =>
      studyTasks
        .filter((tk) => tk.planScope === scope)
        .sort((a, b) => a.date.localeCompare(b.date) || a.orderIndex - b.orderIndex),
    [studyTasks, scope]
  );

  const lockedTasks = scopedTasks.filter((tk) => tk.locked || tk.isManualOverride);
  const totalMinutes = scopedTasks.reduce((sum, tk) => sum + tk.durationMinutes, 0);

  const handleGenerate = async () => {
    setGenerating(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope,
          language,
          todayISO,
          profile: {
            displayName: profile.displayName,
            grade: profile.grade,
            targetPercentage: profile.targetPercentage,
            dailyStudyHours: profile.dailyStudyHours,
            effectiveMode,
            defaultRevisionIntervals: profile.defaultRevisionIntervals,
          },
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
          lockedTasks: lockedTasks.map((tk) => ({
            date: tk.date,
            dayLabel: tk.dayLabel,
            subject: tk.subject,
            title: tk.title,
            durationMinutes: tk.durationMinutes,
            taskType: tk.taskType,
          })),
          exams: exams.map((e) => ({
            subject: e.subject,
            examTitle: e.examTitle,
            examDate: e.examDate,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gemini AI Planner failed');
      }
      const generatedTasks = Array.isArray(data.tasks) ? data.tasks : [];
      if (generatedTasks.length === 0) {
        throw new Error('AI returned a strategy without study blocks. Please click Generate Plan again.');
      }
      await onSaveAiPlan(scope, generatedTasks);
      setStrategySummary(data.strategySummary || null);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate AI study plan.');
    } finally {
      setGenerating(false);
    }
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const linked = chapters.find((c) => c.id === taskChapterId);
    const dayName =
      taskDate === todayISO
        ? language === 'hi' ? 'आज' : 'Today'
        : new Date(`${taskDate}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' });

    await onAddTask({
      planScope: scope,
      date: taskDate,
      dayLabel: dayName,
      subject: linked?.subject || taskSubject,
      chapterId: linked?.id || '',
      chapterTitle: linked?.title || '',
      taskType,
      title: taskTitle,
      durationMinutes: taskDuration,
      zone: linked?.zone || taskZone,
    });
    setTaskTitle('');
    setShowAdd(false);
  };

  const startEdit = (tk: StudyPlanTask) => {
    setEditingId(tk.id);
    setEditTitle(tk.title);
    setEditDuration(tk.durationMinutes);
  };

  const saveEdit = async (tk: StudyPlanTask) => {
    await onUpdateTask(tk.id, {
      title: editTitle.trim() || tk.title,
      durationMinutes: Math.max(10, Math.min(360, editDuration)),
      isManualOverride: true,
      locked: true,
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{t.planner.title}</h1>
            <p className="text-sm text-slate-500 mt-1 tabular-nums">
              {scopedTasks.length} blocks ({Math.round(totalMinutes / 60 * 10) / 10}h total) · Target {profile.dailyStudyHours}h/day
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
              {(['daily', 'weekly'] as PlanScope[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScope(s)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    scope === s ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s === 'daily' ? t.common.dailyPlan : t.common.weeklyPlan}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'hi' ? 'कस्टम ब्लॉक जोड़ें' : 'Add Custom Block'}</span>
            </button>

            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerate()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {generating
                  ? 'Generating...'
                  : scopedTasks.length > 0
                  ? `${language === 'hi' ? 'अनलॉक किए गए फिर से बनाएँ' : 'Regenerate Unlocked'} (${lockedTasks.length} locked)`
                  : t.common.generatePlan}
              </span>
            </button>
          </div>
        </div>

        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
          <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <span>{t.planner.guide}</span>
        </div>

        {strategySummary ? (
          <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl text-xs text-indigo-950 leading-relaxed">
            <strong>AI Strategy:</strong> {strategySummary}
          </div>
        ) : null}

        {aiError ? (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">{aiError}</div>
        ) : null}

        {showAdd ? (
          <form onSubmit={handleAddManual} className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Link Chapter (Optional)</label>
              <select
                value={taskChapterId}
                onChange={(e) => {
                  const cid = e.target.value;
                  setTaskChapterId(cid);
                  const found = chapters.find((c) => c.id === cid);
                  if (found) {
                    setTaskSubject(found.subject);
                    setTaskZone(found.zone);
                  }
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              >
                <option value="">General / Custom Subject</option>
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.subject}: {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title</label>
              <input
                type="text"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Solve 20 Trigonometry PYQs"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div className="md:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mins</label>
              <input
                type="number"
                min={10}
                max={360}
                value={taskDuration}
                onChange={(e) => setTaskDuration(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
              <select
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as StudyPlanTask['taskType'])}
                className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              >
                <option value="custom">Custom</option>
                <option value="syllabus">Syllabus</option>
                <option value="revision_234">234 Revision</option>
                <option value="practice">Practice</option>
              </select>
            </div>
            <div className="md:col-span-12 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
              >
                Add Locked Block
              </button>
            </div>
          </form>
        ) : null}
      </div>

      {/* Task List */}
      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {scopedTasks.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-800">
              No {scope} tasks generated yet.
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Click <strong>{t.common.generatePlan}</strong> above to build a smart Gemini AI schedule across all 5 subjects tailored to your {profile.dailyStudyHours}h/day budget.
            </p>
          </div>
        ) : (
          scopedTasks.map((task, idx) => (
            <div key={task.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => void onToggleTaskComplete(task)}
                  aria-label="Toggle task complete"
                  className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                    task.completed
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 bg-white hover:border-indigo-500'
                  }`}
                >
                  {task.completed ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
                </button>

                <div className="min-w-0 flex-1">
                  {editingId === task.id ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="flex-1 min-w-48 px-3 py-1.5 text-sm border border-indigo-300 rounded-lg"
                      />
                      <input
                        type="number"
                        min={10}
                        max={360}
                        value={editDuration}
                        onChange={(e) => setEditDuration(Number(e.target.value))}
                        className="w-20 px-2.5 py-1.5 text-xs border border-indigo-300 rounded-lg tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => void saveEdit(task)}
                        className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className={`text-sm font-bold ${task.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1 tabular-nums">
                        <span className="font-medium text-slate-700">{task.dayLabel} ({task.date})</span>
                        <span aria-hidden="true">·</span>
                        <span>{translateSubject(task.subject, language)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{task.durationMinutes} min</span>
                        <span aria-hidden="true">·</span>
                        <span>{task.taskType === 'revision_234' ? '234 Revision' : task.taskType}</span>
                      </div>
                      {task.aiReason ? <p className="text-xs text-slate-500 mt-1">{task.aiReason}</p> : null}
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <ZoneBadge zone={task.zone} language={language} />
                <button
                  type="button"
                  onClick={() => void onUpdateTask(task.id, { locked: !task.locked, isManualOverride: !task.locked || task.isManualOverride })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
                    task.locked
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {task.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  <span>{task.locked ? 'Locked' : 'Lock'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(task)}
                  title="Edit block"
                  className="p-1.5 text-slate-500 hover:text-indigo-600 border border-slate-200 rounded-lg cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void onReorderTasks(task, scopedTasks[idx - 1])}
                  title="Move up"
                  className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg cursor-pointer disabled:opacity-30"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === scopedTasks.length - 1}
                  onClick={() => void onReorderTasks(task, scopedTasks[idx + 1])}
                  title="Move down"
                  className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg cursor-pointer disabled:opacity-30"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteTask(task.id)}
                  title="Delete block"
                  className="p-1.5 text-slate-500 hover:text-rose-600 border border-slate-200 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
