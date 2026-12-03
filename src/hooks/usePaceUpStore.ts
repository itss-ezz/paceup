import { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateAuthProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  buildInitialChaptersForGrade,
  buildStarterExamsForGrade,
  OFFICIAL_CBSE_SUBJECTS,
} from '../data/cbseSyllabus';
import {
  addDaysISO,
  buildStarterDailyPlan,
  calculateLevelInfo,
  computeAiSuggestedZone,
  evaluateNewlyUnlockedBadges,
  getEffectiveIntervals,
  getEffectiveStudyMode,
  getNextIntervalDays,
  getTodayISO,
  makeSafeId,
  scheduleNextRevision,
} from '../lib/gamification';
import type {
  AppLanguage,
  ChapterProgress,
  ExamDate,
  GradeLevel,
  PlanScope,
  PracticeSession,
  StudyPlanTask,
  TopicItem,
  UserProfile,
  ZoneType,
} from '../types/paceup';

export interface ToastBanner {
  id: string;
  title: string;
  detail: string;
  tone: 'success' | 'info' | 'warning';
}

const GUEST_STORAGE_KEY = 'paceup_guest_preview_v3';
const LEGACY_GUEST_KEYS = ['paceup_guest_preview_v2', 'paceup_guest_preview_v1'];

interface GuestSnapshot {
  profile: UserProfile;
  chapters: ChapterProgress[];
  studyTasks: StudyPlanTask[];
  exams: ExamDate[];
  practiceSessions: PracticeSession[];
}

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function hasChapterProgress(ch: ChapterProgress): boolean {
  return Boolean(
    ch.completed ||
      ch.hoursSpent > 0 ||
      ch.quizAttempts > 0 ||
      ch.zoneOverridden ||
      ch.revisionStage > 0 ||
      ch.notes.trim().length > 0 ||
      ch.topics.some((tp) => tp.done)
  );
}

function reconcileGradeChapters(
  uid: string,
  grade: GradeLevel,
  existingGradeChapters: ChapterProgress[]
): {
  merged: ChapterProgress[];
  toUpsert: ChapterProgress[];
  toDeleteIds: string[];
} {
  const seed = buildInitialChaptersForGrade(uid, grade) as ChapterProgress[];
  const seedTitleSet = new Set(seed.map((s) => normalizeTitle(s.title)));

  const kept: ChapterProgress[] = [];
  const toDeleteIds: string[] = [];
  const existingByNormTitle = new Map<string, ChapterProgress>();
  const usedIds = new Set<string>();

  for (const ch of existingGradeChapters) {
    const norm = normalizeTitle(ch.title);
    const isSeedMatch = seedTitleSet.has(norm);
    const isCustomChapter = !ch.id.startsWith(`ch_${grade}_`);

    if (isSeedMatch || hasChapterProgress(ch) || isCustomChapter) {
      const normalizedChapter: ChapterProgress = {
        ...ch,
        titleHi: ch.title,
      };
      kept.push(normalizedChapter);
      usedIds.add(ch.id);
      if (isSeedMatch && !existingByNormTitle.has(norm)) {
        existingByNormTitle.set(norm, normalizedChapter);
      }
    } else {
      toDeleteIds.push(ch.id);
    }
  }

  const toUpsert: ChapterProgress[] = [];
  for (const s of seed) {
    const norm = normalizeTitle(s.title);
    if (existingByNormTitle.has(norm)) continue;

    const candidateId = usedIds.has(s.id) ? makeSafeId(`ch_${grade}`) : s.id;
    usedIds.add(candidateId);
    const freshChapter: ChapterProgress = {
      ...s,
      id: candidateId,
      uid,
    };
    kept.push(freshChapter);
    toUpsert.push(freshChapter);
  }

  kept.sort((a, b) => a.orderIndex - b.orderIndex);
  return { merged: kept, toUpsert, toDeleteIds };
}

function createInitialGuestState(grade: GradeLevel = '10'): GuestSnapshot {
  const today = getTodayISO();
  const guestUid = 'guest_preview';
  const profile: UserProfile = {
    uid: guestUid,
    displayName: 'Guest Student',
    email: 'Temporary Browser Session',
    grade,
    language: 'en',
    targetPercentage: 95,
    dailyStudyHours: 3.5,
    studyDaysPerWeek: 6,
    xp: 50,
    level: 1,
    streakDays: 1,
    lastActiveDate: today,
    mode: 'auto',
    defaultRevisionIntervals: [2, 3, 4, 7, 14, 30],
    unlockedBadges: [],
    preferredSubjects: [...OFFICIAL_CBSE_SUBJECTS],
  };
  const chapters: ChapterProgress[] = buildInitialChaptersForGrade(guestUid, grade);
  const exams: ExamDate[] = buildStarterExamsForGrade(guestUid, grade);
  const studyTasks: StudyPlanTask[] = buildStarterDailyPlan(guestUid, chapters, profile.dailyStudyHours, today);

  return { profile, chapters, studyTasks, exams, practiceSessions: [] };
}

function loadGuestSnapshot(): GuestSnapshot {
  try {
    const raw =
      window.localStorage.getItem(GUEST_STORAGE_KEY) ||
      LEGACY_GUEST_KEYS.map((k) => window.localStorage.getItem(k)).find(Boolean);

    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GuestSnapshot>;
      if (parsed?.profile) {
        const grade: GradeLevel = parsed.profile.grade === '9' ? '9' : '10';
        const existingChapters = Array.isArray(parsed.chapters) ? parsed.chapters : [];
        const otherGradeChapters = existingChapters.filter((c) => c.grade !== grade);
        const { merged } = reconcileGradeChapters(
          'guest_preview',
          grade,
          existingChapters.filter((c) => c.grade === grade)
        );
        const allMergedChapters = [...otherGradeChapters, ...merged];
        const exams =
          Array.isArray(parsed.exams) && parsed.exams.length > 0
            ? parsed.exams
            : buildStarterExamsForGrade('guest_preview', grade);
        const studyTasks =
          Array.isArray(parsed.studyTasks) && parsed.studyTasks.length > 0
            ? parsed.studyTasks
            : buildStarterDailyPlan('guest_preview', merged, parsed.profile.dailyStudyHours || 3.5);

        return {
          profile: {
            ...parsed.profile,
            grade,
            language: 'en',
            preferredSubjects: [...OFFICIAL_CBSE_SUBJECTS],
          },
          chapters: allMergedChapters,
          studyTasks,
          exams,
          practiceSessions: Array.isArray(parsed.practiceSessions) ? parsed.practiceSessions : [],
        };
      }
    }
  } catch {
    // Ignore storage read failures
  }
  return createInitialGuestState('10');
}

export function usePaceUpStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Cloud-backed authenticated state
  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudChapters, setCloudChapters] = useState<ChapterProgress[]>([]);
  const [cloudStudyTasks, setCloudStudyTasks] = useState<StudyPlanTask[]>([]);
  const [cloudExams, setCloudExams] = useState<ExamDate[]>([]);
  const [cloudPracticeSessions, setCloudPracticeSessions] = useState<PracticeSession[]>([]);
  const [cloudChaptersReady, setCloudChaptersReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);

  // Temporary browser-persisted guest preview state (cleared on reset, not synced to cloud)
  const [guestState, setGuestState] = useState<GuestSnapshot>(() => loadGuestSnapshot());
  const [toasts, setToasts] = useState<ToastBanner[]>([]);

  const preferredGradeRef = useRef<GradeLevel>('10');
  const seedingRef = useRef(false);
  const syncingRef = useRef(false);
  const syncedGradesSessionRef = useRef<Set<string>>(new Set());

  const isAuthenticatedCloud = Boolean(user && user.emailVerified);
  const isGuest = !isAuthenticatedCloud;

  // Persist guest snapshot locally so refresh doesn't wipe mid-session work
  useEffect(() => {
    if (!isGuest) return;
    try {
      window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guestState));
    } catch {
      // Ignore storage quota errors
    }
  }, [guestState, isGuest]);

  const pushToast = (title: string, detail: string, tone: ToastBanner['tone'] = 'success') => {
    const id = makeSafeId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, title, detail, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const fireCelebration = (big = false) => {
    try {
      void confetti({
        particleCount: big ? 95 : 40,
        spread: big ? 80 : 55,
        origin: { y: 0.72 },
      });
    } catch {
      // Ignore confetti errors
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setCloudProfile(null);
        setCloudChapters([]);
        setCloudStudyTasks([]);
        setCloudExams([]);
        setCloudPracticeSessions([]);
        setCloudChaptersReady(false);
        setDataLoading(false);
        syncedGradesSessionRef.current.clear();
      }
    });
    return () => unsub();
  }, []);

  const seedWorkspaceIfNeeded = async (firebaseUser: User, grade: GradeLevel) => {
    if (seedingRef.current) return;
    seedingRef.current = true;
    try {
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const snap = await getDoc(userDocRef);
      if (!snap.exists()) {
        const today = getTodayISO();
        const batch = writeBatch(db);
        const initialProfile = {
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || 'CBSE Scholar',
          email: firebaseUser.email || '',
          grade,
          language: 'en',
          targetPercentage: 95,
          dailyStudyHours: 3.5,
          studyDaysPerWeek: 6,
          xp: 50,
          level: 1,
          streakDays: 1,
          lastActiveDate: today,
          mode: 'auto',
          defaultRevisionIntervals: [2, 3, 4, 7, 14, 30],
          unlockedBadges: [],
          preferredSubjects: [...OFFICIAL_CBSE_SUBJECTS],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        batch.set(userDocRef, initialProfile);

        const seedChapters = buildInitialChaptersForGrade(firebaseUser.uid, grade);
        for (const ch of seedChapters) {
          const chRef = doc(db, 'users', firebaseUser.uid, 'chapters', ch.id);
          batch.set(chRef, { ...ch, updatedAt: serverTimestamp() });
        }

        const seedExams = buildStarterExamsForGrade(firebaseUser.uid, grade);
        for (const ex of seedExams) {
          const exRef = doc(db, 'users', firebaseUser.uid, 'exams', ex.id);
          batch.set(exRef, { ...ex, updatedAt: serverTimestamp() });
        }

        const starterTasks = buildStarterDailyPlan(firebaseUser.uid, seedChapters as ChapterProgress[], 3.5, today);
        for (const tk of starterTasks) {
          const { id, ...tkBody } = tk;
          batch.set(doc(db, 'users', firebaseUser.uid, 'studyTasks', id), {
            ...tkBody,
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
    } finally {
      seedingRef.current = false;
    }
  };

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;

    setDataLoading(true);
    void seedWorkspaceIfNeeded(user, preferredGradeRef.current);

    const userPath = `users/${user.uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          setCloudProfile(snap.data() as UserProfile);
          setDataLoading(false);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, userPath)
    );

    const chaptersPath = `users/${user.uid}/chapters`;
    const unsubChapters = onSnapshot(
      query(collection(db, 'users', user.uid, 'chapters'), where('uid', '==', user.uid)),
      (snap) => {
        const list: ChapterProgress[] = snap.docs
          .map((d) => ({
            ...(d.data() as Omit<ChapterProgress, 'id'>),
            id: d.id,
          }))
          .sort((a, b) => a.orderIndex - b.orderIndex);
        setCloudChapters(list);
        setCloudChaptersReady(true);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, chaptersPath)
    );

    const tasksPath = `users/${user.uid}/studyTasks`;
    const unsubTasks = onSnapshot(
      query(collection(db, 'users', user.uid, 'studyTasks'), where('uid', '==', user.uid)),
      (snap) => {
        const list: StudyPlanTask[] = snap.docs
          .map((d) => ({
            ...(d.data() as Omit<StudyPlanTask, 'id'>),
            id: d.id,
          }))
          .sort((a, b) => a.orderIndex - b.orderIndex);
        setCloudStudyTasks(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, tasksPath)
    );

    const examsPath = `users/${user.uid}/exams`;
    const unsubExams = onSnapshot(
      query(collection(db, 'users', user.uid, 'exams'), where('uid', '==', user.uid)),
      (snap) => {
        const list: ExamDate[] = snap.docs
          .map((d) => ({
            ...(d.data() as Omit<ExamDate, 'id'>),
            id: d.id,
          }))
          .sort((a, b) => a.examDate.localeCompare(b.examDate));
        setCloudExams(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, examsPath)
    );

    const practicePath = `users/${user.uid}/practiceSessions`;
    const unsubPractice = onSnapshot(
      query(collection(db, 'users', user.uid, 'practiceSessions'), where('uid', '==', user.uid)),
      (snap) => {
        const list: PracticeSession[] = snap.docs
          .map((d) => ({
            ...(d.data() as Omit<PracticeSession, 'id'>),
            id: d.id,
          }))
          .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
        setCloudPracticeSessions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, practicePath)
    );

    return () => {
      unsubProfile();
      unsubChapters();
      unsubTasks();
      unsubExams();
      unsubPractice();
    };
  }, [authReady, user]);

  const profile = isAuthenticatedCloud ? cloudProfile : guestState.profile;
  const allChapters = isAuthenticatedCloud ? cloudChapters : guestState.chapters;
  const studyTasks = isAuthenticatedCloud ? cloudStudyTasks : guestState.studyTasks;
  const allExams = isAuthenticatedCloud ? cloudExams : guestState.exams;
  const practiceSessions = isAuthenticatedCloud ? cloudPracticeSessions : guestState.practiceSessions;
  const language: AppLanguage = 'en';

  const activeChapters = useMemo(() => {
    const g = profile?.grade || '10';
    return allChapters.filter((c) => c.grade === g);
  }, [allChapters, profile?.grade]);

  const activeExams = useMemo(() => {
    const g = profile?.grade || '10';
    return allExams.filter((e) => e.grade === g);
  }, [allExams, profile?.grade]);

  const effectiveMode = useMemo(() => {
    return getEffectiveStudyMode(profile?.mode || 'auto', activeChapters);
  }, [profile?.mode, activeChapters]);

  const resetGuestDemo = () => {
    const fresh = createInitialGuestState(guestState.profile.grade || '10');
    setGuestState(fresh);
    pushToast('Demo Reset', 'Guest workspace restored to default CBSE Class ' + fresh.profile.grade, 'info');
  };

  const handleGoogleSignIn = async (grade: GradeLevel) => {
    preferredGradeRef.current = grade;
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('Signed In', 'Your PaceUp progress is now synced permanently to the cloud.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailSignIn = async (
    email: string,
    password: string,
    isSignUp: boolean,
    name: string,
    grade: GradeLevel
  ) => {
    preferredGradeRef.current = grade;
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      if (isSignUp) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateAuthProfile(cred.user, { displayName: name });
        await sendEmailVerification(cred.user);
        setAuthNotice('Account created! Please click the verification link sent to your email, then refresh.');
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user);
          setAuthNotice('Please verify your email address (link sent) before saving to cloud, or use Google Sign-In.');
        } else {
          pushToast('Signed In', 'Welcome back to your cloud workspace.', 'success');
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Email authentication failed.';
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          'Email/Password sign-in is not yet enabled in Firebase Console (Authentication > Sign-in method > Email/Password). Enable it there or use Google Sign-In.'
        );
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    const fresh = createInitialGuestState('10');
    setGuestState(fresh);
    pushToast('Signed Out', 'Returned to temporary Guest Preview mode.', 'info');
  };

  const awardXpAndStreak = async (
    xpDelta: number,
    badgeCheckChapters?: ChapterProgress[],
    badgeCheckSessions?: PracticeSession[]
  ) => {
    if (!profile) return;
    const today = getTodayISO();
    const yesterday = addDaysISO(today, -1);
    let nextStreak = profile.streakDays;
    if (profile.lastActiveDate !== today) {
      nextStreak = profile.lastActiveDate === yesterday ? profile.streakDays + 1 : 1;
    }

    const nextXp = Math.max(0, profile.xp + xpDelta);
    const prevLevel = profile.level;
    const levelInfo = calculateLevelInfo(nextXp);

    const provisional: UserProfile = {
      ...profile,
      xp: nextXp,
      level: levelInfo.level,
      streakDays: nextStreak,
      lastActiveDate: today,
    };

    const nextBadges = evaluateNewlyUnlockedBadges(
      provisional,
      badgeCheckChapters ?? allChapters,
      badgeCheckSessions ?? practiceSessions
    );
    const newlyUnlocked = nextBadges.filter((b) => !profile.unlockedBadges.includes(b));

    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          xp: nextXp,
          level: levelInfo.level,
          streakDays: nextStreak,
          lastActiveDate: today,
          unlockedBadges: nextBadges,
        },
      }));
      if (levelInfo.level > prevLevel) {
        fireCelebration(true);
        pushToast(`Level ${levelInfo.level} Reached!`, `"${levelInfo.title}" (Saved temporarily — sign in to keep)`, 'warning');
      } else if (newlyUnlocked.length > 0) {
        fireCelebration(true);
        pushToast('New Badge Unlocked!', 'Saved temporarily in browser — sign in to keep permanently.', 'warning');
      }
      return;
    }

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        xp: nextXp,
        level: levelInfo.level,
        streakDays: nextStreak,
        lastActiveDate: today,
        unlockedBadges: nextBadges,
        updatedAt: serverTimestamp(),
      });
      if (levelInfo.level > prevLevel) {
        fireCelebration(true);
        pushToast(`Level ${levelInfo.level} Reached!`, `You unlocked "${levelInfo.title}"`, 'success');
      } else if (newlyUnlocked.length > 0) {
        fireCelebration(true);
        pushToast('New Badge Unlocked!', `Earned ${newlyUnlocked.length} new achievement badge`, 'success');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const updateUserProfile = async (patch: Partial<UserProfile>) => {
    if (!profile) return;
    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
      if (!patch.language) {
        pushToast('Saved Temporarily in Browser', 'Sign in to save your profile permanently across devices.', 'warning');
      }
      return;
    }
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      if (!patch.language) {
        pushToast('Profile Saved', 'Your PaceUp preferences are updated.', 'info');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const setLanguage = async (_nextLang: AppLanguage) => {
    await updateUserProfile({ language: 'en' });
  };

  const syncCbseSyllabusForGrade = async (
    targetGrade?: GradeLevel,
    options?: { force?: boolean; silent?: boolean }
  ) => {
    const gradeToSync: GradeLevel = targetGrade || profile?.grade || '10';
    const uidForSync = isAuthenticatedCloud && user ? user.uid : 'guest_preview';

    if (!isAuthenticatedCloud || !user) {
      let addedCount = 0;
      setGuestState((prev) => {
        const otherGrades = prev.chapters.filter((c) => c.grade !== gradeToSync);
        const currentGrade = prev.chapters.filter((c) => c.grade === gradeToSync);
        const { merged, toUpsert } = reconcileGradeChapters(uidForSync, gradeToSync, currentGrade);
        addedCount = toUpsert.length;
        return {
          ...prev,
          chapters: [...otherGrades, ...merged],
        };
      });
      if (!options?.silent) {
        pushToast(
          'CBSE Syllabus Restored (Temporary)',
          addedCount > 0
            ? `Restored ${addedCount} official CBSE Class ${gradeToSync} chapters across all 5 subjects.`
            : `All 5 CBSE subjects & chapters for Class ${gradeToSync} are up to date.`,
          'info'
        );
      }
      return;
    }

    if (syncingRef.current) return;
    syncingRef.current = true;
    try {
      const currentGradeChapters = cloudChapters.filter((c) => c.grade === gradeToSync);
      const { toUpsert, toDeleteIds } = reconcileGradeChapters(user.uid, gradeToSync, currentGradeChapters);

      if (toUpsert.length === 0 && toDeleteIds.length === 0) {
        try {
          window.localStorage.setItem(`paceup_cbse_sync_v3_${user.uid}_${gradeToSync}`, 'done');
        } catch {
          // Ignore storage errors
        }
        if (!options?.silent) {
          pushToast(
            'CBSE Syllabus Up to Date',
            `All 5 subjects and official Class ${gradeToSync} chapters are already in your tracker.`,
            'info'
          );
        }
        return;
      }

      const ops: Array<{ type: 'set'; chapter: ChapterProgress } | { type: 'delete'; id: string }> = [
        ...toDeleteIds.map((id) => ({ type: 'delete' as const, id })),
        ...toUpsert.map((chapter) => ({ type: 'set' as const, chapter })),
      ];

      // Commit in batches safely below Firestore's 500-op limit
      for (let i = 0; i < ops.length; i += 350) {
        const chunk = ops.slice(i, i + 350);
        const batch = writeBatch(db);
        for (const op of chunk) {
          if (op.type === 'delete') {
            batch.delete(doc(db, 'users', user.uid, 'chapters', op.id));
          } else {
            const { id: _id, ...body } = op.chapter;
            batch.set(doc(db, 'users', user.uid, 'chapters', op.chapter.id), {
              ...body,
              updatedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
      }

      if (cloudProfile?.language === 'hi') {
        await updateDoc(doc(db, 'users', user.uid), {
          language: 'en',
          preferredSubjects: [...OFFICIAL_CBSE_SUBJECTS],
          updatedAt: serverTimestamp(),
        });
      }

      try {
        window.localStorage.setItem(`paceup_cbse_sync_v3_${user.uid}_${gradeToSync}`, 'done');
      } catch {
        // Ignore storage errors
      }

      if (!options?.silent || options?.force) {
        pushToast(
          'CBSE Syllabus Synced',
          `Loaded complete Class ${gradeToSync} CBSE curriculum across all 5 subjects while keeping your progress.`,
          'success'
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/chapters`);
    } finally {
      syncingRef.current = false;
    }
  };

  // Automatically sync official 5-subject CBSE syllabus for existing cloud accounts after load
  useEffect(() => {
    if (!isAuthenticatedCloud || !user || !cloudProfile || !cloudChaptersReady) return;
    const activeGrade = cloudProfile.grade || '10';
    const sessionKey = `${user.uid}_${activeGrade}`;
    if (syncedGradesSessionRef.current.has(sessionKey)) return;

    const gradeChapters = cloudChapters.filter((c) => c.grade === activeGrade);
    const presentSubjects = new Set(gradeChapters.map((c) => c.subject));
    const missingSubject = OFFICIAL_CBSE_SUBJECTS.some((s) => !presentSubjects.has(s));

    let alreadySynced = false;
    try {
      alreadySynced = window.localStorage.getItem(`paceup_cbse_sync_v3_${user.uid}_${activeGrade}`) === 'done';
    } catch {
      alreadySynced = false;
    }

    if (!alreadySynced || missingSubject || gradeChapters.length < 40) {
      syncedGradesSessionRef.current.add(sessionKey);
      void syncCbseSyllabusForGrade(activeGrade, { silent: true });
    } else {
      syncedGradesSessionRef.current.add(sessionKey);
      if (cloudProfile.language === 'hi') {
        void updateDoc(doc(db, 'users', user.uid), {
          language: 'en',
          updatedAt: serverTimestamp(),
        });
      }
    }
  }, [isAuthenticatedCloud, user, cloudProfile, cloudChaptersReady, cloudChapters]);

  const switchGradeAndEnsureSyllabus = async (newGrade: GradeLevel) => {
    if (!profile) return;
    const currentGradeChapters = allChapters.filter((c) => c.grade === newGrade);
    const presentSubjects = new Set(currentGradeChapters.map((c) => c.subject));
    const needsChapters =
      currentGradeChapters.length === 0 || OFFICIAL_CBSE_SUBJECTS.some((s) => !presentSubjects.has(s));
    const hasGradeExams = allExams.some((e) => e.grade === newGrade);

    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => {
        const otherGrades = prev.chapters.filter((c) => c.grade !== newGrade);
        const { merged } = reconcileGradeChapters(
          'guest_preview',
          newGrade,
          prev.chapters.filter((c) => c.grade === newGrade)
        );
        const addedChapters = [...otherGrades, ...merged];
        const addedExams = hasGradeExams
          ? prev.exams
          : [...prev.exams, ...buildStarterExamsForGrade('guest_preview', newGrade)];
        const updatedTasks = buildStarterDailyPlan('guest_preview', merged, prev.profile.dailyStudyHours);
        return {
          ...prev,
          profile: { ...prev.profile, grade: newGrade },
          chapters: addedChapters,
          exams: addedExams,
          studyTasks: [
            ...prev.studyTasks.filter((t) => t.planScope !== 'daily' || t.locked),
            ...updatedTasks,
          ],
        };
      });
      pushToast(`Switched to Class ${newGrade} (Temporary)`, 'Sign in anytime to save permanently.', 'warning');
      return;
    }

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', user.uid), {
        grade: newGrade,
        language: 'en',
        updatedAt: serverTimestamp(),
      });
      if (needsChapters) {
        const { toUpsert, toDeleteIds } = reconcileGradeChapters(user.uid, newGrade, currentGradeChapters);
        for (const delId of toDeleteIds) {
          batch.delete(doc(db, 'users', user.uid, 'chapters', delId));
        }
        for (const ch of toUpsert) {
          const { id: _ignore, ...docBody } = ch;
          batch.set(doc(db, 'users', user.uid, 'chapters', ch.id), { ...docBody, updatedAt: serverTimestamp() });
        }
      }
      if (!hasGradeExams) {
        const seedExams = buildStarterExamsForGrade(user.uid, newGrade);
        for (const ex of seedExams) {
          batch.set(doc(db, 'users', user.uid, 'exams', ex.id), { ...ex, updatedAt: serverTimestamp() });
        }
      }
      await batch.commit();
      pushToast(`Switched to CBSE Class ${newGrade}`, 'Syllabus and exam datesheet updated.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  const updateChapter = async (chapterId: string, patch: Partial<ChapterProgress>) => {
    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        chapters: prev.chapters.map((c) => (c.id === chapterId ? { ...c, ...patch } : c)),
      }));
      return;
    }
    try {
      await updateDoc(doc(db, 'users', user.uid, 'chapters', chapterId), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/chapters/${chapterId}`);
    }
  };

  const toggleChapterCompleted = async (chapter: ChapterProgress) => {
    if (!profile) return;
    const today = getTodayISO();
    const nextCompleted = !chapter.completed;
    const updatedTopics = chapter.topics.map((t) => ({ ...t, done: nextCompleted ? true : t.done }));

    let revisionStage = chapter.revisionStage;
    let nextRevisionDate = chapter.nextRevisionDate;
    if (nextCompleted && revisionStage === 0) {
      const intervals = getEffectiveIntervals(chapter, profile.defaultRevisionIntervals);
      const days = getNextIntervalDays(0, intervals);
      revisionStage = 1;
      nextRevisionDate = addDaysISO(today, days);
    }

    const provisionalChapter: ChapterProgress = {
      ...chapter,
      completed: nextCompleted,
      completedAt: nextCompleted ? today : '',
      topics: updatedTopics,
      revisionStage,
      nextRevisionDate,
    };

    const suggested = computeAiSuggestedZone(provisionalChapter);
    const nextZone = chapter.zoneOverridden ? chapter.zone : suggested;

    await updateChapter(chapter.id, {
      completed: nextCompleted,
      completedAt: nextCompleted ? today : '',
      topics: updatedTopics,
      revisionStage,
      nextRevisionDate,
      aiSuggestedZone: suggested,
      zone: nextZone,
    });

    if (nextCompleted) {
      const simulated = allChapters.map((c) => (c.id === chapter.id ? { ...provisionalChapter, zone: nextZone } : c));
      const activeSim = simulated.filter((c) => c.grade === (profile.grade || '10'));
      const allDone = activeSim.length > 0 && activeSim.every((c) => c.completed);

      fireCelebration(allDone);
      await awardXpAndStreak(60, simulated);
      if (allDone) {
        pushToast(
          '100% Syllabus Finished!',
          'PaceUp automatically unlocked Revision + Practice Mode with 234 cycles.',
          'success'
        );
      } else {
        pushToast(
          'Chapter Completed (+60 XP)',
          isGuest
            ? `234 Cycle 1 set for ${nextRevisionDate}. Sign in to keep permanently.`
            : `234 Revision Cycle 1 scheduled for ${nextRevisionDate}.`,
          isGuest ? 'warning' : 'success'
        );
      }
    }
  };

  const toggleChapterTopic = async (chapter: ChapterProgress, topicId: string) => {
    const nextTopics: TopicItem[] = chapter.topics.map((t) =>
      t.id === topicId ? { ...t, done: !t.done } : t
    );
    const targetTopic = nextTopics.find((t) => t.id === topicId);
    const provisional: ChapterProgress = { ...chapter, topics: nextTopics };
    const suggested = computeAiSuggestedZone(provisional);

    await updateChapter(chapter.id, {
      topics: nextTopics,
      aiSuggestedZone: suggested,
      zone: chapter.zoneOverridden ? chapter.zone : suggested,
    });

    if (targetTopic?.done) {
      await awardXpAndStreak(10);
    }
  };

  const addChapter = async (input: {
    subject: string;
    title: string;
    weightage: number;
    zone: ZoneType;
    topics: string[];
  }) => {
    if (!profile) return;
    const id = makeSafeId(`ch_${profile.grade}`);
    const maxOrder = activeChapters.reduce((m, c) => Math.max(m, c.orderIndex), 0);
    const topicItems: TopicItem[] = (input.topics.length ? input.topics : ['Core Concepts', 'NCERT Exercises']).map(
      (t, i) => ({ id: `tp_${i + 1}`, title: t.trim(), done: false })
    );

    const payload: ChapterProgress = {
      id,
      uid: user?.uid || 'guest_preview',
      grade: profile.grade,
      subject: input.subject.trim(),
      title: input.title.trim(),
      titleHi: input.title.trim(),
      orderIndex: maxOrder + 1,
      priority: input.zone === 'red' ? 1 : input.zone === 'yellow' ? 2 : 3,
      weightage: Math.max(1, Math.min(30, input.weightage)),
      zone: input.zone,
      aiSuggestedZone: input.zone,
      zoneOverridden: true,
      completed: false,
      completedAt: '',
      confidence: 3,
      hoursSpent: 0,
      notes: '',
      topics: topicItems,
      revisionStage: 0,
      nextRevisionDate: '',
      lastRevisedDate: '',
      customIntervals: [],
      quizAttempts: 0,
      quizCorrect: 0,
    };

    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        chapters: [...prev.chapters, payload],
      }));
      pushToast('Chapter Added (Temporary)', 'Saved in browser only — sign in to keep permanently.', 'warning');
      return;
    }

    try {
      const { id: _ignore, ...docBody } = payload;
      await setDoc(doc(db, 'users', user.uid, 'chapters', id), {
        ...docBody,
        updatedAt: serverTimestamp(),
      });
      pushToast('Chapter Added', `"${input.title}" added to ${input.subject}.`, 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/chapters/${id}`);
    }
  };

  const deleteChapter = async (chapterId: string) => {
    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        chapters: prev.chapters.filter((c) => c.id !== chapterId),
      }));
      pushToast('Chapter Removed (Temporary)', 'Removed in browser session.', 'info');
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'chapters', chapterId));
      pushToast('Chapter Removed', 'Syllabus entry deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/chapters/${chapterId}`);
    }
  };

  const complete234Revision = async (chapter: ChapterProgress) => {
    if (!profile) return;
    const today = getTodayISO();
    const nextSchedule = scheduleNextRevision(chapter, profile.defaultRevisionIntervals, today);
    const nextConfidence = Math.min(5, chapter.confidence + (chapter.confidence < 4 ? 1 : 0));
    const provisional: ChapterProgress = {
      ...chapter,
      ...nextSchedule,
      confidence: nextConfidence,
    };
    const suggested = computeAiSuggestedZone(provisional);

    await updateChapter(chapter.id, {
      ...nextSchedule,
      confidence: nextConfidence,
      aiSuggestedZone: suggested,
      zone: chapter.zoneOverridden ? chapter.zone : suggested,
    });

    const simulated = allChapters.map((c) =>
      c.id === chapter.id ? { ...provisional, zone: chapter.zoneOverridden ? chapter.zone : suggested } : c
    );
    fireCelebration(false);
    await awardXpAndStreak(45, simulated);
    pushToast(
      `Revision Cycle ${nextSchedule.revisionStage} Complete (+45 XP)`,
      `Next 234 review for "${chapter.title}" on ${nextSchedule.nextRevisionDate}.`,
      isGuest ? 'warning' : 'success'
    );
  };

  const addStudyTask = async (input: {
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
  }) => {
    const id = makeSafeId('task');
    const maxOrder = studyTasks.reduce((m, t) => Math.max(m, t.orderIndex), 0);
    const item: StudyPlanTask = {
      id,
      uid: user?.uid || 'guest_preview',
      planScope: input.planScope,
      date: input.date,
      dayLabel: input.dayLabel,
      subject: input.subject,
      chapterId: input.chapterId,
      chapterTitle: input.chapterTitle,
      taskType: input.taskType,
      title: input.title.trim(),
      durationMinutes: Math.max(10, Math.min(360, input.durationMinutes)),
      zone: input.zone,
      completed: false,
      locked: true,
      isManualOverride: true,
      orderIndex: maxOrder + 1,
      aiReason: 'Added manually by student (locked override).',
    };

    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        studyTasks: [...prev.studyTasks, item],
      }));
      pushToast('Custom Block Locked (Temporary)', 'Sign in to save your study plan permanently.', 'warning');
      return;
    }

    try {
      const { id: _ignore, ...docBody } = item;
      await setDoc(doc(db, 'users', user.uid, 'studyTasks', id), {
        ...docBody,
        updatedAt: serverTimestamp(),
      });
      pushToast('Custom Task Added', 'Locked as a manual override for AI planning.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/studyTasks/${id}`);
    }
  };

  const updateStudyTask = async (taskId: string, patch: Partial<StudyPlanTask>) => {
    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        studyTasks: prev.studyTasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
      }));
      return;
    }
    try {
      await updateDoc(doc(db, 'users', user.uid, 'studyTasks', taskId), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/studyTasks/${taskId}`);
    }
  };

  const deleteStudyTask = async (taskId: string) => {
    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        studyTasks: prev.studyTasks.filter((t) => t.id !== taskId),
      }));
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'studyTasks', taskId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/studyTasks/${taskId}`);
    }
  };

  const toggleStudyTaskComplete = async (task: StudyPlanTask) => {
    const nextDone = !task.completed;
    await updateStudyTask(task.id, { completed: nextDone });
    if (nextDone) {
      fireCelebration(false);
      await awardXpAndStreak(25);
      pushToast('Study Task Done (+25 XP)', task.title, isGuest ? 'warning' : 'success');
    }
  };

  const reorderStudyTasks = async (taskA: StudyPlanTask, taskB: StudyPlanTask) => {
    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        studyTasks: prev.studyTasks.map((t) => {
          if (t.id === taskA.id) return { ...t, orderIndex: taskB.orderIndex };
          if (t.id === taskB.id) return { ...t, orderIndex: taskA.orderIndex };
          return t;
        }),
      }));
      return;
    }
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', user.uid, 'studyTasks', taskA.id), {
        orderIndex: taskB.orderIndex,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', user.uid, 'studyTasks', taskB.id), {
        orderIndex: taskA.orderIndex,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/studyTasks`);
    }
  };

  const saveAiGeneratedPlan = async (
    scope: PlanScope,
    generatedTasks: Array<{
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
  ) => {
    if (!Array.isArray(generatedTasks) || generatedTasks.length === 0) {
      throw new Error('AI did not return any study blocks. Please click Generate Plan again.');
    }

    const existingScopeTasks = studyTasks.filter((t) => t.planScope === scope);
    const lockedTasks = existingScopeTasks.filter((t) => t.locked || t.isManualOverride);
    const maxLockedOrder = lockedTasks.reduce((m, t) => Math.max(m, Math.min(450, t.orderIndex || 0)), 0);
    let orderCursor = maxLockedOrder + 1;

    const todayFallback = getTodayISO();
    const validTypes = new Set<StudyPlanTask['taskType']>(['syllabus', 'revision_234', 'practice', 'custom']);

    const newItems: StudyPlanTask[] = generatedTasks.map((item) => {
      const rawZone = String(item.zone || 'yellow').toLowerCase();
      const safeZone: ZoneType =
        rawZone === 'red' || rawZone === 'yellow' || rawZone === 'green' ? rawZone : 'yellow';
      const rawType = String(item.taskType || 'syllabus') as StudyPlanTask['taskType'];
      const safeType: StudyPlanTask['taskType'] = validTypes.has(rawType) ? rawType : 'syllabus';
      const safeDate =
        typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date.trim())
          ? item.date.trim()
          : todayFallback;

      return {
        id: makeSafeId(`ai_${scope}`),
        uid: user?.uid || 'guest_preview',
        planScope: scope,
        date: safeDate,
        dayLabel: (String(item.dayLabel || 'Today').trim() || 'Today').slice(0, 30),
        subject: (String(item.subject || 'Mathematics').trim() || 'Mathematics').slice(0, 60),
        chapterId: String(item.chapterId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128),
        chapterTitle: String(item.chapterTitle || '').trim().slice(0, 140),
        taskType: safeType,
        title: (String(item.title || 'CBSE Study Block').trim() || 'CBSE Study Block').slice(0, 180),
        durationMinutes: Math.max(5, Math.min(600, Math.round(Number(item.durationMinutes) || 45))),
        zone: safeZone,
        completed: false,
        locked: false,
        isManualOverride: false,
        orderIndex: Math.min(500, orderCursor++),
        aiReason: (String(item.aiReason || 'Scheduled by PaceUp AI').trim() || 'Scheduled by PaceUp AI').slice(0, 280),
      };
    });

    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        studyTasks: [
          ...prev.studyTasks.filter((t) => t.planScope !== scope || t.locked || t.isManualOverride),
          ...newItems,
        ],
      }));
      pushToast(
        `${scope === 'daily' ? 'Daily' : 'Weekly'} AI Plan Ready (Temporary)`,
        `Scheduled ${newItems.length} blocks (${lockedTasks.length} locked overrides kept). Sign in to keep permanently.`,
        'warning'
      );
      return;
    }

    try {
      const ops: Array<{ type: 'delete'; id: string } | { type: 'set'; item: StudyPlanTask }> = [
        ...existingScopeTasks
          .filter((t) => !t.locked && !t.isManualOverride)
          .map((t) => ({ type: 'delete' as const, id: t.id })),
        ...newItems.map((item) => ({ type: 'set' as const, item })),
      ];

      for (let i = 0; i < ops.length; i += 350) {
        const chunk = ops.slice(i, i + 350);
        const batch = writeBatch(db);
        for (const op of chunk) {
          if (op.type === 'delete') {
            batch.delete(doc(db, 'users', user.uid, 'studyTasks', op.id));
          } else {
            const { id, ...docBody } = op.item;
            batch.set(doc(db, 'users', user.uid, 'studyTasks', id), {
              ...docBody,
              updatedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
      }

      pushToast(
        `${scope === 'daily' ? 'Daily' : 'Weekly'} AI Plan Ready`,
        `Scheduled ${newItems.length} blocks while preserving ${lockedTasks.length} locked overrides.`,
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/studyTasks`);
    }
  };

  const applyAiZoneSuggestions = async (
    suggestions: Array<{ chapterId: string; suggestedZone: ZoneType }>,
    respectManualOverrides: boolean
  ) => {
    const sugMap = new Map(suggestions.map((s) => [s.chapterId, s.suggestedZone]));

    if (!isAuthenticatedCloud || !user) {
      let appliedCount = 0;
      setGuestState((prev) => ({
        ...prev,
        chapters: prev.chapters.map((ch) => {
          const suggested = sugMap.get(ch.id);
          if (!suggested) return ch;
          const shouldApply = !respectManualOverrides || !ch.zoneOverridden;
          if (shouldApply) appliedCount++;
          return {
            ...ch,
            aiSuggestedZone: suggested,
            ...(shouldApply ? { zone: suggested, zoneOverridden: false } : {}),
          };
        }),
      }));
      pushToast('AI Zone Analysis Complete (Temporary)', `Updated ${appliedCount} chapters in browser.`, 'warning');
      return;
    }

    try {
      const batch = writeBatch(db);
      let appliedCount = 0;
      for (const sug of suggestions) {
        const target = activeChapters.find((c) => c.id === sug.chapterId);
        if (!target) continue;
        const shouldApplyZone = !respectManualOverrides || !target.zoneOverridden;
        batch.update(doc(db, 'users', user.uid, 'chapters', target.id), {
          aiSuggestedZone: sug.suggestedZone,
          ...(shouldApplyZone ? { zone: sug.suggestedZone, zoneOverridden: false } : {}),
          updatedAt: serverTimestamp(),
        });
        if (shouldApplyZone) appliedCount++;
      }
      await batch.commit();
      pushToast(
        'AI Zone Analysis Complete',
        `Updated ${appliedCount} chapters (${respectManualOverrides ? 'custom overrides preserved' : 'all chapters refreshed'}).`,
        'info'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/chapters`);
    }
  };

  const saveExam = async (input: {
    id?: string;
    subject: string;
    examTitle: string;
    examDate: string;
    targetMarks: number;
    notes: string;
    isApproximate?: boolean;
  }) => {
    if (!profile) return;
    const id = input.id || makeSafeId('exam');
    const payload: ExamDate = {
      id,
      uid: user?.uid || 'guest_preview',
      grade: profile.grade,
      subject: input.subject.trim(),
      examTitle: input.examTitle.trim(),
      examDate: input.examDate,
      targetMarks: Math.max(1, Math.min(100, input.targetMarks)),
      notes: input.notes.trim(),
      isApproximate: input.isApproximate ?? false,
    };

    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        exams: input.id ? prev.exams.map((e) => (e.id === id ? payload : e)) : [...prev.exams, payload],
      }));
      pushToast('Exam Updated (Temporary)', 'Saved in browser only — sign in to keep permanently.', 'warning');
      return;
    }

    try {
      const { id: _ignore, ...docBody } = payload;
      if (input.id) {
        await updateDoc(doc(db, 'users', user.uid, 'exams', id), {
          ...docBody,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'users', user.uid, 'exams', id), {
          ...docBody,
          updatedAt: serverTimestamp(),
        });
      }
      pushToast('Exam Saved', `${input.subject} on ${input.examDate}`, 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/exams/${id}`);
    }
  };

  const deleteExam = async (examId: string) => {
    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        exams: prev.exams.filter((e) => e.id !== examId),
      }));
      pushToast('Exam Removed (Temporary)', 'Removed in browser session.', 'info');
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'exams', examId));
      pushToast('Exam Removed', 'Datesheet entry deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/exams/${examId}`);
    }
  };

  const recordPracticeResult = async (chapter: ChapterProgress, totalQuestions: number, correctCount: number) => {
    if (!profile) return;
    const id = makeSafeId('quiz');
    const xpEarned = correctCount * 15 + 20;
    const nowISO = new Date().toISOString();

    const newSession: PracticeSession = {
      id,
      uid: user?.uid || 'guest_preview',
      grade: profile.grade,
      subject: chapter.subject,
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      totalQuestions,
      correctCount,
      xpEarned,
      completedAt: nowISO,
    };

    const nextAttempts = chapter.quizAttempts + totalQuestions;
    const nextCorrect = chapter.quizCorrect + correctCount;
    const provisional: ChapterProgress = {
      ...chapter,
      quizAttempts: nextAttempts,
      quizCorrect: nextCorrect,
    };
    const suggested = computeAiSuggestedZone(provisional);

    if (!isAuthenticatedCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        practiceSessions: [newSession, ...prev.practiceSessions],
        chapters: prev.chapters.map((c) =>
          c.id === chapter.id
            ? {
                ...c,
                quizAttempts: nextAttempts,
                quizCorrect: nextCorrect,
                aiSuggestedZone: suggested,
                zone: c.zoneOverridden ? c.zone : suggested,
              }
            : c
        ),
      }));
      fireCelebration(correctCount / totalQuestions >= 0.8);
      await awardXpAndStreak(xpEarned, undefined, [newSession, ...practiceSessions]);
      pushToast(`Quiz Completed (+${xpEarned} XP)`, `Scored ${correctCount}/${totalQuestions} (Temporary)`, 'warning');
      return;
    }

    try {
      const batch = writeBatch(db);
      const { id: _ignore, ...sessionBody } = newSession;
      batch.set(doc(db, 'users', user.uid, 'practiceSessions', id), {
        ...sessionBody,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', user.uid, 'chapters', chapter.id), {
        quizAttempts: nextAttempts,
        quizCorrect: nextCorrect,
        aiSuggestedZone: suggested,
        zone: chapter.zoneOverridden ? chapter.zone : suggested,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      fireCelebration(correctCount / totalQuestions >= 0.8);
      await awardXpAndStreak(xpEarned, undefined, [newSession, ...practiceSessions]);
      pushToast(`Quiz Completed (+${xpEarned} XP)`, `Scored ${correctCount}/${totalQuestions} on ${chapter.title}`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/practiceSessions/${id}`);
    }
  };

  return {
    user,
    isGuest,
    language,
    setLanguage,
    resetGuestDemo,
    authReady,
    authLoading,
    authError,
    authNotice,
    profile,
    chapters: activeChapters,
    allChapters,
    studyTasks,
    exams: activeExams,
    practiceSessions,
    effectiveMode,
    dataLoading,
    toasts,
    dismissToast,
    handleGoogleSignIn,
    handleEmailSignIn,
    handleSignOut,
    updateUserProfile,
    switchGradeAndEnsureSyllabus,
    syncCbseSyllabus: () => syncCbseSyllabusForGrade(profile?.grade || '10', { force: true, silent: false }),
    updateChapter,
    toggleChapterCompleted,
    toggleChapterTopic,
    addChapter,
    deleteChapter,
    complete234Revision,
    addStudyTask,
    updateStudyTask,
    deleteStudyTask,
    toggleStudyTaskComplete,
    reorderStudyTasks,
    saveAiGeneratedPlan,
    applyAiZoneSuggestions,
    saveExam,
    deleteExam,
    recordPracticeResult,
  };
}
