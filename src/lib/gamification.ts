import type { ChapterProgress, PracticeSession, StudyPlanTask, UserProfile, ZoneType } from '../types/paceup';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const ry = dt.getFullYear();
  const rm = String(dt.getMonth() + 1).padStart(2, '0');
  const rd = String(dt.getDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

export function daysBetweenISO(fromISO: string, toISO: string): number {
  const [fy, fm, fd] = fromISO.split('-').map(Number);
  const [ty, tm, td] = toISO.split('-').map(Number);
  const from = new Date(fy, (fm || 1) - 1, fd || 1).getTime();
  const to = new Date(ty, (tm || 1) - 1, td || 1).getTime();
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export interface LevelInfo {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

const LEVEL_TITLES = [
  'Curious Scholar',
  'Focused Learner',
  'Concept Explorer',
  'Syllabus Sprinter',
  'Zone Tactician',
  'Revision Specialist',
  '234 Memory Pro',
  'Sample Paper Ace',
  'Board Contender',
  'CBSE Grandmaster',
];

export function calculateLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, xp);
  const level = Math.floor(safeXp / 250) + 1;
  const currentLevelXp = safeXp % 250;
  const nextLevelXp = 250;
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];
  return {
    level,
    title,
    currentLevelXp,
    nextLevelXp,
    progressPercent: Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100)),
  };
}

export function computeAiSuggestedZone(chapter: ChapterProgress): ZoneType {
  const totalTopics = chapter.topics.length || 1;
  const doneTopics = chapter.topics.filter((t) => t.done).length;
  const topicRatio = doneTopics / totalTopics;
  const quizAcc = chapter.quizAttempts > 0 ? chapter.quizCorrect / chapter.quizAttempts : null;

  if (chapter.completed && chapter.confidence >= 4 && (quizAcc === null || quizAcc >= 0.75)) {
    return 'green';
  }
  if ((quizAcc !== null && quizAcc < 0.55) || (chapter.confidence <= 2 && chapter.weightage >= 7)) {
    return 'red';
  }
  if (chapter.confidence <= 2 && !chapter.completed && topicRatio === 0 && chapter.weightage >= 8) {
    return 'red';
  }
  if (chapter.completed || topicRatio >= 0.5 || chapter.confidence >= 3) {
    return 'yellow';
  }
  return 'yellow';
}

export function getEffectiveIntervals(chapter: ChapterProgress, globalDefaults: number[]): number[] {
  if (chapter.customIntervals && chapter.customIntervals.length > 0) {
    return chapter.customIntervals;
  }
  return globalDefaults.length > 0 ? globalDefaults : [2, 3, 4, 7, 14, 30];
}

export function getNextIntervalDays(stageIndex: number, intervals: number[]): number {
  if (stageIndex < intervals.length) {
    return intervals[stageIndex];
  }
  return intervals[intervals.length - 1] || 30;
}

export function scheduleNextRevision(
  chapter: ChapterProgress,
  globalDefaults: number[],
  todayISO: string
): { revisionStage: number; nextRevisionDate: string; lastRevisedDate: string } {
  const intervals = getEffectiveIntervals(chapter, globalDefaults);
  const nextStage = chapter.revisionStage + 1;
  const days = getNextIntervalDays(chapter.revisionStage, intervals);
  return {
    revisionStage: nextStage,
    lastRevisedDate: todayISO,
    nextRevisionDate: addDaysISO(todayISO, days),
  };
}

export function getEffectiveStudyMode(
  profileMode: UserProfile['mode'],
  chapters: ChapterProgress[]
): 'learning' | 'revision' {
  if (profileMode === 'learning') return 'learning';
  if (profileMode === 'revision') return 'revision';
  if (chapters.length > 0 && chapters.every((c) => c.completed)) {
    return 'revision';
  }
  return 'learning';
}

export function evaluateNewlyUnlockedBadges(
  profile: UserProfile,
  chapters: ChapterProgress[],
  sessions: PracticeSession[]
): string[] {
  const owned = new Set(profile.unlockedBadges);
  const completedChapters = chapters.filter((c) => c.completed);
  const greenCount = chapters.filter((c) => c.zone === 'green').length;
  const revisedCount = chapters.filter((c) => c.revisionStage >= 3).length;
  const highAccuracyQuiz = sessions.some((s) => s.totalQuestions >= 4 && s.correctCount / s.totalQuestions >= 0.8);

  if (completedChapters.length >= 1) owned.add('first_chapter');
  if (profile.streakDays >= 3) owned.add('streak_3');
  if (profile.streakDays >= 7) owned.add('streak_7');
  if (revisedCount >= 1) owned.add('rev_234_cycle');
  if (greenCount >= 5) owned.add('green_wave');
  if (chapters.length > 0 && completedChapters.length >= Math.ceil(chapters.length / 2)) owned.add('syllabus_50');
  if (chapters.length > 0 && completedChapters.length === chapters.length) owned.add('syllabus_100');
  if (highAccuracyQuiz) owned.add('quiz_ace');
  if (profile.xp >= 1000) owned.add('xp_1000');

  return Array.from(owned);
}

/**
 * Generates a realistic 3 to 3.5 hour daily study queue (4–5 varied blocks)
 * so new students and guests immediately see a complete, actionable day plan.
 */
export function buildStarterDailyPlan(
  uid: string,
  chapters: ChapterProgress[],
  dailyHours = 3.5,
  todayISO = getTodayISO()
): StudyPlanTask[] {
  const mathRed = chapters.find((c) => c.subject === 'Mathematics' && c.zone === 'red') || chapters.find((c) => c.subject === 'Mathematics');
  const sciRed = chapters.find((c) => c.subject === 'Science' && c.zone === 'red') || chapters.find((c) => c.subject === 'Science');
  const sstYellow = chapters.find((c) => c.subject === 'Social Science' && c.zone === 'yellow') || chapters.find((c) => c.subject === 'Social Science');
  const engItem = chapters.find((c) => c.subject === 'English');
  const mathPractice = chapters.find((c) => c.subject === 'Mathematics' && c.zone === 'yellow') || mathRed;

  const targetMins = Math.round(Math.max(2, dailyHours) * 60);
  const scale = targetMins >= 200 ? 1 : 0.85;
  const m = (val: number) => Math.round((val * scale) / 5) * 5;

  const blocks: Omit<StudyPlanTask, 'id' | 'uid' | 'updatedAt'>[] = [
    {
      planScope: 'daily',
      date: todayISO,
      dayLabel: 'Today',
      subject: mathRed?.subject || 'Mathematics',
      chapterId: mathRed?.id || '',
      chapterTitle: mathRed?.title || 'Quadratic Equations',
      taskType: 'syllabus',
      title: `Concept Deep-Dive & NCERT Examples: ${mathRed?.title || 'Mathematics'}`,
      durationMinutes: m(55),
      zone: mathRed?.zone || 'red',
      completed: false,
      locked: false,
      isManualOverride: false,
      orderIndex: 1,
      aiReason: 'High-weightage Red Zone chapter tackled first while focus is peak.',
    },
    {
      planScope: 'daily',
      date: todayISO,
      dayLabel: 'Today',
      subject: sciRed?.subject || 'Science',
      chapterId: sciRed?.id || '',
      chapterTitle: sciRed?.title || 'Science Core',
      taskType: 'syllabus',
      title: `Read NCERT + Draw Key Diagrams: ${sciRed?.title || 'Science'}`,
      durationMinutes: m(50),
      zone: sciRed?.zone || 'red',
      completed: false,
      locked: false,
      isManualOverride: false,
      orderIndex: 2,
      aiReason: 'Builds visual & conceptual clarity in high-yield Science unit.',
    },
    {
      planScope: 'daily',
      date: todayISO,
      dayLabel: 'Today',
      subject: sstYellow?.subject || 'Social Science',
      chapterId: sstYellow?.id || '',
      chapterTitle: sstYellow?.title || 'Social Science',
      taskType: 'syllabus',
      title: `Timeline & Key Terms Summary: ${sstYellow?.title || 'Social Science'}`,
      durationMinutes: m(40),
      zone: sstYellow?.zone || 'yellow',
      completed: false,
      locked: false,
      isManualOverride: false,
      orderIndex: 3,
      aiReason: 'Lighter reading block to rotate subjects and prevent fatigue.',
    },
    {
      planScope: 'daily',
      date: todayISO,
      dayLabel: 'Today',
      subject: mathPractice?.subject || 'Mathematics',
      chapterId: mathPractice?.id || '',
      chapterTitle: mathPractice?.title || 'Mathematics Practice',
      taskType: 'practice',
      title: `Timed 15 Competency MCQs & Numericals: ${mathPractice?.title || 'Mathematics'}`,
      durationMinutes: m(35),
      zone: mathPractice?.zone || 'yellow',
      completed: false,
      locked: false,
      isManualOverride: false,
      orderIndex: 4,
      aiReason: 'Active recall practice locks formulas before ending the session.',
    },
    {
      planScope: 'daily',
      date: todayISO,
      dayLabel: 'Today',
      subject: engItem?.subject || 'English',
      chapterId: engItem?.id || '',
      chapterTitle: engItem?.title || 'English',
      taskType: 'revision_234',
      title: `Quick Recall & Summary Check: ${engItem?.title || 'English'}`,
      durationMinutes: m(30),
      zone: engItem?.zone || 'green',
      completed: false,
      locked: false,
      isManualOverride: false,
      orderIndex: 5,
      aiReason: 'Steady scoring language block to round out a balanced 3.5h day.',
    },
  ];

  return blocks.map((b, idx) => ({
    ...b,
    id: `starter_daily_${idx + 1}`,
    uid,
  }));
}
