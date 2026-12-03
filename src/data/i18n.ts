import type { AppLanguage, ChapterProgress } from '../types/paceup';

export const SUBJECT_LABELS: Record<string, { en: string; hi: string }> = {
  Mathematics: { en: 'Mathematics', hi: 'गणित' },
  Science: { en: 'Science', hi: 'विज्ञान' },
  'Social Science': { en: 'Social Science', hi: 'सामाजिक विज्ञान' },
  English: { en: 'English', hi: 'अंग्रेज़ी' },
  Hindi: { en: 'Hindi', hi: 'हिंदी' },
};

export function translateSubject(subject: string, lang: AppLanguage): string {
  const entry = SUBJECT_LABELS[subject];
  if (!entry) return subject;
  return lang === 'hi' ? `${entry.hi} (${entry.en})` : entry.en;
}

export function formatChapterTitle(chapter: Pick<ChapterProgress, 'title' | 'titleHi'>, lang: AppLanguage): string {
  if (lang === 'hi' && chapter.titleHi) {
    return chapter.titleHi === chapter.title ? chapter.title : `${chapter.titleHi} · ${chapter.title}`;
  }
  return chapter.title;
}

export const UI_TEXT = {
  en: {
    nav: {
      overview: 'Overview',
      syllabus: 'Syllabus Tracker',
      revision: '234 Revision',
      planner: 'AI Study Planner',
      practice: 'Practice & Analytics',
      exams: 'Exam Datesheet',
      profile: 'Profile & Badges',
    },
    common: {
      signInToSave: 'Sign In to Save',
      signOut: 'Sign Out',
      guestBannerTitle: 'Temporary Guest Mode — Progress is saved only in this browser',
      guestBannerBody: 'Your edits survive page refreshes on this device, but will be lost if you clear browser data or switch devices. Sign in to save permanently to the cloud.',
      resetGuest: 'Reset Demo',
      syllabusMode: 'Syllabus Mode',
      revisionMode: 'Revision + Practice Mode',
      autoMode: 'Auto Mode',
      redZone: 'Red Zone',
      yellowZone: 'Yellow Zone',
      greenZone: 'Green Zone',
      dailyPlan: 'Daily Plan',
      weeklyPlan: 'Weekly Plan (7d)',
      addChapter: 'Add Chapter',
      generatePlan: 'Generate Plan',
      openAiPlanner: 'Open AI Study Planner',
    },
    overview: {
      syllabusProgress: 'Syllabus Progress',
      revisionsDue: '234 Revisions Due',
      nextExam: 'Next Exam Countdown',
      todaysQueue: 'Today’s Study Queue',
      zoneDistribution: 'Zone Distribution',
      quickGuideTitle: 'Quick Guide: How PaceUp Works',
      step1: '1. Mark chapters & topics done in Syllabus Tracker — Red = Weak/Urgent, Yellow = Learning, Green = Exam Ready.',
      step2: '2. Completing any chapter automatically schedules its 2 → 3 → 4 day spaced repetition queue.',
      step3: '3. Hit 100% syllabus completion to unlock Revision + Practice Mode, or use AI Study Planner anytime.',
    },
    syllabus: {
      titlePrefix: 'CBSE Class',
      titleSuffix: 'Syllabus Tracker',
      guideBanner: 'Zone Guide: Red = Weak or high-weightage urgent · Yellow = Standard in-progress · Green = High confidence & exam ready. Priority #1 appears first in your AI Study Plan.',
    },
    revision: {
      title: 'Customizable 234 Revision System',
      guide: 'Why 234 works: Reviewing a finished chapter after 2 days, then 3 days, then 4 days beats the forgetting curve before moving into 7/14/30-day spaced repetition.',
    },
    planner: {
      title: 'AI Study Planner',
      guide: 'Use AI Planner whenever you want a fresh daily or 7-day schedule. Lock any manual block first so Gemini builds the remaining hours around your fixed commitments.',
    },
    exams: {
      title: 'Exam Countdown & Custom Datesheet',
      approxNotice: 'Approximate CBSE Dates: Starter dates are estimates for the upcoming exam window and official CBSE dates may change. Click Edit on any subject to enter your confirmed datesheet.',
      approxBadge: 'Approximate · Update when official datesheet releases',
    },
  },
  hi: {
    nav: {
      overview: 'अवलोकन',
      syllabus: 'पाठ्यक्रम ट्रैकर',
      revision: '234 दोहराव',
      planner: 'AI अध्ययन योजना',
      practice: 'अभ्यास और विश्लेषण',
      exams: 'परीक्षा तिथिपत्र',
      profile: 'प्रोफ़ाइल और बैज',
    },
    common: {
      signInToSave: 'सेव करने के लिए साइन इन करें',
      signOut: 'साइन आउट',
      guestBannerTitle: 'अस्थायी गेस्ट मोड — प्रगति केवल इसी ब्राउज़र में सेव है',
      guestBannerBody: 'पेज रीफ़्रेश करने पर आपका डेटा बना रहेगा, लेकिन ब्राउज़र डेटा साफ़ करने या डिवाइस बदलने पर खो जाएगा। स्थायी रूप से सेव करने के लिए साइन इन करें।',
      resetGuest: 'डेमो रीसेट करें',
      syllabusMode: 'पाठ्यक्रम मोड',
      revisionMode: 'दोहराव + अभ्यास मोड',
      autoMode: 'ऑटो मोड',
      redZone: 'लाल क्षेत्र (Red)',
      yellowZone: 'पीला क्षेत्र (Yellow)',
      greenZone: 'हरा क्षेत्र (Green)',
      dailyPlan: 'दैनिक योजना',
      weeklyPlan: 'साप्ताहिक योजना (7 दिन)',
      addChapter: 'अध्याय जोड़ें',
      generatePlan: 'योजना बनाएँ',
      openAiPlanner: 'AI अध्ययन योजना खोलें',
    },
    overview: {
      syllabusProgress: 'पाठ्यक्रम प्रगति',
      revisionsDue: '234 दोहराव शेष',
      nextExam: 'अगली परीक्षा उलटी गिनती',
      todaysQueue: 'आज की अध्ययन सूची',
      zoneDistribution: 'ज़ोन वितरण',
      quickGuideTitle: 'त्वरित मार्गदर्शन: PaceUp कैसे काम करता है',
      step1: '1. पाठ्यक्रम ट्रैकर में अध्याय व विषय पूरे करें — लाल = कठिन/जरूरी, पीला = प्रगति पर, हरा = परीक्षा के लिए तैयार।',
      step2: '2. कोई भी अध्याय पूरा करने पर 2 → 3 → 4 दिन की दोहराव प्रणाली अपने आप शुरू हो जाती है।',
      step3: '3. 100% पाठ्यक्रम पूरा होते ही दोहराव + अभ्यास मोड अनलॉक हो जाता है।',
    },
    syllabus: {
      titlePrefix: 'CBSE कक्षा',
      titleSuffix: 'पाठ्यक्रम ट्रैकर',
      guideBanner: 'ज़ोन गाइड: लाल = कमजोर या अधिक अंकों वाला जरूरी अध्याय · पीला = अभ्यास जारी · हरा = आत्मविश्वास व तैयार। प्राथमिकता #1 AI योजना में सबसे पहले आता है।',
    },
    revision: {
      title: 'कस्टमाइज़ेबल 234 दोहराव प्रणाली',
      guide: '234 प्रणाली क्यों उपयोगी है: अध्याय पूरा करने के 2 दिन, फिर 3 दिन और फिर 4 दिन बाद दोहराने से भूलने की समस्या दूर होती है।',
    },
    planner: {
      title: 'AI अध्ययन योजनाकार',
      guide: 'दैनिक या साप्ताहिक समय-सारणी बनाने के लिए AI प्लानर उपयोग करें। अपने तय किए गए ब्लॉक को Lock करें ताकि AI बाकी समय उनके अनुसार सेट करे।',
    },
    exams: {
      title: 'परीक्षा उलटी गिनती और तिथिपत्र',
      approxNotice: 'अनुमानित CBSE तिथियाँ: प्रारंभिक तिथियाँ आगामी परीक्षा सत्र के अनुमान हैं और आधिकारिक CBSE तिथिपत्र आने पर बदल सकती हैं। किसी भी विषय पर Edit दबाकर अपनी पक्की तिथि दर्ज करें।',
      approxBadge: 'अनुमानित · आधिकारिक तिथिपत्र आने पर अपडेट करें',
    },
  },
} as const;
