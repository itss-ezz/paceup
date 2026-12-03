import { useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, CheckCircle2, Play, Sparkles, XCircle } from 'lucide-react';
import { formatChapterTitle, translateSubject, UI_TEXT } from '../data/i18n';
import { ZoneBadge } from './ZoneControl';
import type { AppLanguage, ChapterProgress, GradeLevel, PracticeQuestion, PracticeSession, ZoneType } from '../types/paceup';

interface PracticeAnalyticsViewProps {
  grade: GradeLevel;
  language: AppLanguage;
  chapters: ChapterProgress[];
  sessions: PracticeSession[];
  onRecordPractice: (chapter: ChapterProgress, total: number, correct: number) => Promise<void>;
  onChangeZone: (chapterId: string, zone: ZoneType) => Promise<void>;
}

export function PracticeAnalyticsView({
  grade,
  language,
  chapters,
  sessions,
  onRecordPractice,
  onChangeZone,
}: PracticeAnalyticsViewProps) {
  const t = UI_TEXT[language];
  const defaultChapter = useMemo(
    () => chapters.find((c) => c.zone === 'red') || chapters[0],
    [chapters]
  );

  const [selectedChapterId, setSelectedChapterId] = useState<string>(defaultChapter?.id || '');
  const [difficulty, setDifficulty] = useState<'foundation' | 'mixed' | 'board_level'>('mixed');
  const [count, setCount] = useState<number>(5);

  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const activeChapter = chapters.find((c) => c.id === (selectedChapterId || defaultChapter?.id));

  const weakChapters = useMemo(() => {
    return chapters
      .filter((c) => {
        const acc = c.quizAttempts > 0 ? c.quizCorrect / c.quizAttempts : null;
        return c.zone === 'red' || c.confidence <= 2 || (acc !== null && acc < 0.65);
      })
      .sort((a, b) => a.priority - b.priority || a.confidence - b.confidence);
  }, [chapters]);

  const subjectAnalytics = useMemo(() => {
    const map = new Map<string, { total: number; completed: number; red: number; yellow: number; green: number; attempts: number; correct: number }>();
    for (const ch of chapters) {
      const cur = map.get(ch.subject) || { total: 0, completed: 0, red: 0, yellow: 0, green: 0, attempts: 0, correct: 0 };
      cur.total += 1;
      if (ch.completed) cur.completed += 1;
      cur[ch.zone] += 1;
      cur.attempts += ch.quizAttempts;
      cur.correct += ch.quizCorrect;
      map.set(ch.subject, cur);
    }
    return Array.from(map.entries()).map(([subject, stat]) => ({
      subject,
      completionPct: stat.total ? Math.round((stat.completed / stat.total) * 100) : 0,
      accuracyPct: stat.attempts ? Math.round((stat.correct / stat.attempts) * 100) : null,
      ...stat,
    }));
  }, [chapters]);

  const startAiQuiz = async (targetChapter?: ChapterProgress) => {
    const ch = targetChapter || activeChapter;
    if (!ch) return;
    if (targetChapter) setSelectedChapterId(targetChapter.id);

    setLoadingQuiz(true);
    setQuizError(null);
    setQuestions([]);
    setAnswers({});
    setSubmitted(false);

    try {
      const res = await fetch('/api/ai/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade,
          subject: ch.subject,
          chapterTitle: ch.title,
          topics: ch.topics.map((tItem) => tItem.title),
          difficulty,
          count,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate practice quiz');
      }
      setQuestions(data.questions || []);
    } catch (err: unknown) {
      setQuizError(err instanceof Error ? err.message : 'Unable to generate practice questions.');
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeChapter || questions.length === 0 || submitted) return;
    let correct = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) correct++;
    });
    setSubmitted(true);
    await onRecordPractice(activeChapter, questions.length, correct);
  };

  const score = questions.reduce((acc, q, idx) => acc + (answers[idx] === q.correctIndex ? 1 : 0), 0);

  return (
    <div className="space-y-6">
      {/* Practice Quiz Arena */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{t.nav.practice}</h1>
            <p className="text-sm text-slate-500 mt-1">
              {language === 'hi'
                ? `CBSE कक्षा ${grade} NCERT आधारित AI अभ्यास प्रश्न और विषयवार प्रगति विश्लेषण।`
                : `Generate NCERT-aligned CBSE Class ${grade} practice drills with AI and track transparent mastery data.`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'hi' ? 'अभ्यास के लिए अध्याय' : 'Chapter to Practice'}
            </label>
            <select
              value={activeChapter?.id || ''}
              onChange={(e) => setSelectedChapterId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
            >
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.zone.toUpperCase()}] {translateSubject(c.subject, language)}: {formatChapterTitle(c, language)}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'hi' ? 'कठिनाई स्तर' : 'Difficulty'}
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'foundation' | 'mixed' | 'board_level')}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
            >
              <option value="foundation">{language === 'hi' ? 'आधारभूत अवधारणाएँ' : 'Foundation Concepts'}</option>
              <option value="mixed">{language === 'hi' ? 'मिश्रित CBSE मानक' : 'Mixed CBSE Standard'}</option>
              <option value="board_level">{language === 'hi' ? 'बोर्ड परीक्षा स्तर' : 'High-Yield Board Level'}</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1">{language === 'hi' ? 'प्रश्न' : 'Qs'}</label>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg tabular-nums"
            >
              <option value={3}>3</option>
              <option value={5}>5</option>
              <option value={8}>8</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <button
              type="button"
              disabled={loadingQuiz || !activeChapter}
              onClick={() => void startAiQuiz()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {loadingQuiz
                  ? language === 'hi'
                    ? 'प्रश्न तैयार हो रहे हैं...'
                    : 'Generating Quiz...'
                  : language === 'hi'
                    ? 'अभ्यास क्विज़ शुरू करें'
                    : 'Generate Practice Quiz'}
              </span>
            </button>
          </div>
        </div>

        {quizError ? (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">{quizError}</div>
        ) : null}

        {/* Active Quiz Runner */}
        {questions.length > 0 ? (
          <div className="space-y-5 pt-2">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {activeChapter ? formatChapterTitle(activeChapter, language) : ''}
                </h2>
                <p className="text-xs text-slate-500">
                  {activeChapter ? translateSubject(activeChapter.subject, language) : ''} · {questions.length}{' '}
                  {language === 'hi' ? 'प्रश्न' : 'Questions'}
                </p>
              </div>
              {submitted ? (
                <div className="text-sm font-extrabold text-emerald-700 font-mono tabular-nums">
                  {language === 'hi' ? 'अंक' : 'Score'}: {score}/{questions.length} ({Math.round((score / questions.length) * 100)}%)
                </div>
              ) : null}
            </div>

            <div className="space-y-5">
              {questions.map((q, qIdx) => {
                const chosen = answers[qIdx];
                return (
                  <div key={qIdx} className="p-4 border border-slate-200 rounded-xl space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900">
                        <span className="font-mono text-indigo-600 mr-2">Q{qIdx + 1}.</span>
                        {q.question}
                      </p>
                      <span className="text-xs text-slate-500 shrink-0">{q.topicTag}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, oIdx) => {
                        const isPicked = chosen === oIdx;
                        const isRight = q.correctIndex === oIdx;
                        let style = 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300';
                        if (submitted) {
                          if (isRight) style = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                          else if (isPicked) style = 'border-rose-400 bg-rose-50 text-rose-900';
                        } else if (isPicked) {
                          style = 'border-indigo-600 bg-indigo-50 text-indigo-950 font-semibold';
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={submitted}
                            onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                            className={`p-3 text-left text-xs rounded-xl border transition-colors flex items-center justify-between gap-2 cursor-pointer ${style}`}
                          >
                            <span>{opt}</span>
                            {submitted && isRight ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : null}
                            {submitted && isPicked && !isRight ? <XCircle className="w-4 h-4 text-rose-600 shrink-0" /> : null}
                          </button>
                        );
                      })}
                    </div>

                    {submitted ? (
                      <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <strong>Explanation:</strong> {q.explanation}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {!submitted ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={Object.keys(answers).length < questions.length}
                  onClick={() => void handleSubmitQuiz()}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  Submit Answers &amp; Claim XP
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Weak Area Detection + Subject Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Weak Areas */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <h2 className="text-lg font-bold text-slate-900">
              {language === 'hi' ? 'कमजोर अध्याय रडार (Weak-Area Radar)' : 'Transparent Weak-Area Radar'}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-2 mb-4">
            {language === 'hi'
              ? 'लाल ज़ोन, आत्मविश्वास ≤ 2/5, या क्विज़ सटीकता < 65% होने पर यहाँ दिखता है।'
              : 'Flagged whenever Zone = Red, Confidence ≤ 2/5, or Quiz Accuracy < 65%.'}
          </p>

          {weakChapters.length === 0 ? (
            <p className="py-6 text-xs text-emerald-700 font-semibold">
              {language === 'hi'
                ? 'अभी कोई कमजोर अध्याय नहीं है। 234 चक्र के साथ दोहराव जारी रखें!'
                : 'No weak chapters detected right now. Keep revising with 234 cycles!'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {weakChapters.slice(0, 7).map((ch) => {
                const acc = ch.quizAttempts > 0 ? Math.round((ch.quizCorrect / ch.quizAttempts) * 100) : null;
                return (
                  <div key={ch.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{formatChapterTitle(ch, language)}</p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {translateSubject(ch.subject, language)} · {language === 'hi' ? 'आत्मविश्वास' : 'Conf'} {ch.confidence}/5 ·{' '}
                        {acc !== null
                          ? `${language === 'hi' ? 'क्विज़' : 'Quiz'} ${acc}%`
                          : language === 'hi'
                            ? 'अभी क्विज़ नहीं'
                            : 'Not quizzed yet'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <ZoneBadge zone={ch.zone} overridden={ch.zoneOverridden} language={language} />
                      <button
                        type="button"
                        onClick={() => void startAiQuiz(ch)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3 h-3" />
                        <span>{language === 'hi' ? 'अभ्यास' : 'Drill'}</span>
                      </button>
                      {ch.zone !== 'green' ? (
                        <button
                          type="button"
                          onClick={() => void onChangeZone(ch.id, 'yellow')}
                          className="px-2 py-1.5 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          {language === 'hi' ? 'सुधारें' : 'Promote'}
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Subject Mastery Bars + Practice History */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <h2 className="text-lg font-bold text-slate-900">
                {language === 'hi' ? 'विषयवार महारत और क्विज़ सटीकता' : 'Subject Mastery & Quiz Accuracy'}
              </h2>
            </div>

            <div className="mt-4 space-y-4">
              {subjectAnalytics.map((row) => (
                <div key={row.subject} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold gap-2">
                    <span className="text-slate-900">{translateSubject(row.subject, language)}</span>
                    <span className="text-slate-600 tabular-nums font-mono">
                      {row.completionPct}% {language === 'hi' ? 'पाठ्यक्रम' : 'syllabus'} ·{' '}
                      {row.accuracyPct !== null
                        ? `${row.accuracyPct}% ${language === 'hi' ? 'सटीकता' : 'quiz acc'}`
                        : language === 'hi'
                          ? 'कोई क्विज़ नहीं'
                          : 'no quizzes'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                    <div
                      className="h-full bg-indigo-600 transition-all duration-500"
                      style={{ width: `${row.completionPct}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 tabular-nums">
                    <span className="text-rose-700">{row.red} {t.common.redZone}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-700">{row.yellow} {t.common.yellowZone}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700">{row.green} {t.common.greenZone}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
              {language === 'hi' ? 'हाल के अभ्यास सत्र' : 'Recent Practice Sessions'}
            </h2>
            {sessions.length === 0 ? (
              <p className="py-6 text-xs text-slate-500">
                {language === 'hi'
                  ? 'अभ्यास इतिहास देखने के लिए ऊपर अपना पहला क्विज़ पूरा करें।'
                  : 'Complete your first quiz above to populate practice history.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {sessions.slice(0, 5).map((s) => (
                  <div key={s.id} className="py-3 flex items-center justify-between text-xs gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{s.chapterTitle}</p>
                      <p className="text-slate-500">
                        {translateSubject(s.subject, language)} · {s.completedAt.slice(0, 10)}
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="font-bold text-slate-900">{s.correctCount}/{s.totalQuestions}</p>
                      <p className="text-emerald-700">+{s.xpEarned} XP</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
