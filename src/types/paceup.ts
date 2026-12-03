export type GradeLevel = '9' | '10';
export type AppLanguage = 'en' | 'hi';
export type ZoneType = 'red' | 'yellow' | 'green';
export type StudyMode = 'auto' | 'learning' | 'revision';
export type TaskType = 'syllabus' | 'revision_234' | 'practice' | 'custom';
export type PlanScope = 'daily' | 'weekly';

export interface TopicItem {
  id: string;
  title: string;
  done: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  grade: GradeLevel;
  language?: AppLanguage;
  targetPercentage: number;
  dailyStudyHours: number;
  studyDaysPerWeek: number;
  xp: number;
  level: number;
  streakDays: number;
  lastActiveDate: string;
  mode: StudyMode;
  defaultRevisionIntervals: number[];
  unlockedBadges: string[];
  preferredSubjects: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChapterProgress {
  id: string;
  uid: string;
  grade: GradeLevel;
  subject: string;
  title: string;
  titleHi?: string;
  orderIndex: number;
  priority: number;
  weightage: number;
  zone: ZoneType;
  aiSuggestedZone: ZoneType;
  zoneOverridden: boolean;
  completed: boolean;
  completedAt: string;
  confidence: number;
  hoursSpent: number;
  notes: string;
  topics: TopicItem[];
  revisionStage: number;
  nextRevisionDate: string;
  lastRevisedDate: string;
  customIntervals: number[];
  quizAttempts: number;
  quizCorrect: number;
  updatedAt?: unknown;
}

export interface StudyPlanTask {
  id: string;
  uid: string;
  planScope: PlanScope;
  date: string;
  dayLabel: string;
  subject: string;
  chapterId: string;
  chapterTitle: string;
  taskType: TaskType;
  title: string;
  durationMinutes: number;
  zone: ZoneType;
  completed: boolean;
  locked: boolean;
  isManualOverride: boolean;
  orderIndex: number;
  aiReason: string;
  updatedAt?: unknown;
}

export interface ExamDate {
  id: string;
  uid: string;
  grade: GradeLevel;
  subject: string;
  examTitle: string;
  examDate: string;
  targetMarks: number;
  notes: string;
  isApproximate?: boolean;
  updatedAt?: unknown;
}

export interface PracticeSession {
  id: string;
  uid: string;
  grade: GradeLevel;
  subject: string;
  chapterId: string;
  chapterTitle: string;
  totalQuestions: number;
  correctCount: number;
  xpEarned: number;
  completedAt: string;
  updatedAt?: unknown;
}

export interface PracticeQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topicTag: string;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  xpBonus: number;
  category: 'syllabus' | 'revision' | 'streak' | 'practice' | 'mastery';
}
