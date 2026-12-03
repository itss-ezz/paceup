import { useState } from 'react';
import { AlertCircle, CalendarClock, Edit3, Plus, Trash2 } from 'lucide-react';
import { translateSubject, UI_TEXT } from '../data/i18n';
import { daysBetweenISO, getTodayISO } from '../lib/gamification';
import type { AppLanguage, ChapterProgress, ExamDate, GradeLevel } from '../types/paceup';

interface ExamDatesheetViewProps {
  grade: GradeLevel;
  language: AppLanguage;
  exams: ExamDate[];
  chapters: ChapterProgress[];
  onSaveExam: (input: {
    id?: string;
    subject: string;
    examTitle: string;
    examDate: string;
    targetMarks: number;
    notes: string;
    isApproximate?: boolean;
  }) => Promise<void>;
  onDeleteExam: (examId: string) => Promise<void>;
}

export function ExamDatesheetView({
  grade,
  language,
  exams,
  chapters,
  onSaveExam,
  onDeleteExam,
}: ExamDatesheetViewProps) {
  const t = UI_TEXT[language];
  const todayISO = getTodayISO();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [subject, setSubject] = useState('Mathematics');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(todayISO);
  const [targetMarks, setTargetMarks] = useState(95);
  const [notes, setNotes] = useState('');

  const openNew = () => {
    setEditingId(null);
    setSubject('Mathematics');
    setExamTitle(`CBSE Class ${grade} Mathematics Exam`);
    setExamDate(todayISO);
    setTargetMarks(95);
    setNotes('');
    setShowForm(true);
  };

  const openEdit = (ex: ExamDate) => {
    setEditingId(ex.id);
    setSubject(ex.subject);
    setExamTitle(ex.examTitle);
    setExamDate(ex.examDate);
    setTargetMarks(ex.targetMarks);
    setNotes(ex.notes);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveExam({
      id: editingId || undefined,
      subject,
      examTitle: examTitle.trim() || `${subject} Exam`,
      examDate,
      targetMarks,
      notes,
      isApproximate: false,
    });
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t.exams.title}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {language === 'hi'
              ? 'विषयवार बोर्ड या स्कूल परीक्षा तिथियाँ ट्रैक करें। किसी भी तिथि को कभी भी बदलें या नया जोड़ें।'
              : 'Track subject-wise board or school exam dates. Add, edit, or customize any exam date anytime.'}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{language === 'hi' ? 'परीक्षा तिथि जोड़ें' : 'Add Exam Date'}</span>
        </button>
      </div>

      {/* Prominent Approximate CBSE Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-950 leading-relaxed">{t.exams.approxNotice}</p>
      </div>

      {showForm ? (
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'hi' ? 'विषय' : 'Subject'}
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'hi' ? 'परीक्षा शीर्षक' : 'Exam Title'}
            </label>
            <input
              type="text"
              required
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'hi' ? 'परीक्षा तिथि' : 'Exam Date'}
            </label>
            <input
              type="date"
              required
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl font-mono"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'hi' ? 'लक्ष्य अंक' : 'Target Marks'}
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={targetMarks}
              onChange={(e) => setTargetMarks(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
            />
          </div>
          <div className="md:col-span-9">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'hi' ? 'तैयारी नोट्स' : 'Preparation Notes'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                language === 'hi'
                  ? 'सैंपल पेपर, मैप वर्क, सूत्र दोहराव...'
                  : 'Sample paper schedule, map work, formulas...'
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="md:col-span-3 flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-4 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 cursor-pointer"
            >
              {editingId
                ? language === 'hi'
                  ? 'तिथि अपडेट करें'
                  : 'Update Exam'
                : language === 'hi'
                  ? 'सेव करें'
                  : 'Save Exam'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="py-2 px-3 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200 cursor-pointer"
            >
              {language === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>
          </div>
        </form>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {exams.length === 0 ? (
          <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
            {language === 'hi'
              ? 'अभी कोई परीक्षा तिथि नहीं है। ऊपर "परीक्षा तिथि जोड़ें" पर क्लिक करें।'
              : 'No exam dates configured yet. Click "Add Exam Date" above to create your datesheet.'}
          </div>
        ) : (
          exams.map((ex) => {
            const daysLeft = daysBetweenISO(todayISO, ex.examDate);
            const subjChapters = chapters.filter((c) => c.subject.toLowerCase() === ex.subject.toLowerCase());
            const doneCount = subjChapters.filter((c) => c.completed).length;
            const readinessPct = subjChapters.length ? Math.round((doneCount / subjChapters.length) * 100) : 0;

            return (
              <div key={ex.id} className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-indigo-600">{translateSubject(ex.subject, language)}</p>
                    <h2 className="text-lg font-bold text-slate-900">{ex.examTitle}</h2>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      {language === 'hi' ? 'तिथि' : 'Date'}: {ex.examDate} · {language === 'hi' ? 'लक्ष्य' : 'Target'}{' '}
                      {ex.targetMarks}/100
                    </p>
                    {ex.isApproximate ? (
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 pt-0.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.exams.approxBadge}</span>
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="inline-flex items-center gap-1.5 text-2xl font-extrabold font-mono tabular-nums text-slate-900">
                      <CalendarClock className="w-5 h-5 text-rose-600" />
                      <span>{daysLeft >= 0 ? `${daysLeft}d` : language === 'hi' ? 'पूर्ण' : 'Done'}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {daysLeft >= 0
                        ? language === 'hi'
                          ? 'दिन शेष'
                          : 'remaining'
                        : language === 'hi'
                          ? 'परीक्षा संपन्न'
                          : 'exam passed'}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                    <span>{language === 'hi' ? 'पाठ्यक्रम तैयारी' : 'Syllabus Readiness'}</span>
                    <span className="font-semibold">{readinessPct}% ({doneCount}/{subjChapters.length})</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${readinessPct}%` }} />
                  </div>
                </div>

                {ex.notes ? <p className="text-xs text-slate-600">{ex.notes}</p> : null}

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(ex)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{language === 'hi' ? 'बदलें' : 'Edit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteExam(ex.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{language === 'hi' ? 'हटाएँ' : 'Remove'}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
