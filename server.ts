import 'dotenv/config';
import express, { type Request } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

/**
 * Pluggable AI Client Resolver
 * Centralizes Gemini SDK instantiation so the server key or future per-user OAuth
 * credentials can be resolved in one place without changing route handlers.
 */
interface AiClientContext {
  client: GoogleGenAI;
  source: 'server_env' | 'user_credential';
}

function resolveGeminiClient(_req: Request): AiClientContext {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets (or .env when running locally).'
    );
  }
  return {
    source: 'server_env',
    client: new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    }),
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'AI request failed');
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string; code?: number } };
    if (parsed?.error?.message) {
      return parsed.error.message;
    }
  } catch {
    // Not JSON, return raw text
  }
  return raw;
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('500') ||
    msg.includes('INTERNAL') ||
    msg.includes('high demand') ||
    msg.includes('fetch failed')
  );
}

function extractJsonText(raw: string | undefined): string {
  const trimmed = (raw ?? '{}').trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

async function generateStructuredJson<T>(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseSchema: Schema;
  }
): Promise<T> {
  const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
  let lastErr: unknown;

  for (const model of modelsToTry) {
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config: {
            systemInstruction: params.systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        const cleanJson = extractJsonText(response.text);
        return JSON.parse(cleanJson) as T;
      } catch (err) {
        lastErr = err;
        if (!isTransientError(err)) {
          throw err;
        }
        if (attempt < maxAttempts) {
          await sleep(500 * attempt);
        }
      }
    }
  }

  throw lastErr;
}

interface PlannerChapterInput {
  id: string;
  subject: string;
  title: string;
  zone: 'red' | 'yellow' | 'green';
  completed: boolean;
  confidence: number;
  weightage: number;
  priority: number;
  revisionStage: number;
  nextRevisionDate: string;
  topicsCompleted: number;
  topicsTotal: number;
  quizAccuracy: number | null;
}

interface LockedTaskInput {
  date: string;
  dayLabel: string;
  subject: string;
  title: string;
  durationMinutes: number;
  taskType: string;
}

interface ExamInput {
  subject: string;
  examTitle: string;
  examDate: string;
}

function selectBalancedChaptersForPrompt(chapters: PlannerChapterInput[], maxCount = 45): PlannerChapterInput[] {
  if (chapters.length <= maxCount) return chapters;
  const bySubject = new Map<string, PlannerChapterInput[]>();
  for (const ch of chapters) {
    const arr = bySubject.get(ch.subject) || [];
    arr.push(ch);
    bySubject.set(ch.subject, arr);
  }
  const selected: PlannerChapterInput[] = [];
  const perSubjectQuota = Math.max(5, Math.floor(maxCount / Math.max(1, bySubject.size)));
  for (const list of bySubject.values()) {
    const sorted = [...list].sort(
      (a, b) => Number(a.completed) - Number(b.completed) || a.priority - b.priority || b.weightage - a.weightage
    );
    selected.push(...sorted.slice(0, perSubjectQuota));
  }
  return selected.slice(0, maxCount);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'paceup-api' });
  });

  app.post('/api/ai/study-plan', async (req, res) => {
    try {
      const {
        scope = 'daily',
        profile,
        chapters = [],
        lockedTasks = [],
        exams = [],
        todayISO,
      } = req.body as {
        scope: 'daily' | 'weekly';
        profile: {
          displayName: string;
          grade: '9' | '10';
          targetPercentage: number;
          dailyStudyHours: number;
          effectiveMode: 'learning' | 'revision';
          defaultRevisionIntervals: number[];
        };
        chapters: PlannerChapterInput[];
        lockedTasks: LockedTaskInput[];
        exams: ExamInput[];
        todayISO: string;
      };

      const { client: ai } = resolveGeminiClient(req);

      const dailyMinutes = Math.max(60, Math.round((profile?.dailyStudyHours || 3.5) * 60));
      const targetDailyBlocks = dailyMinutes >= 180 ? '4 to 5' : '3 to 4';

      const lockedSummary = lockedTasks.length
        ? lockedTasks
            .map(
              (t) =>
                `- [${t.date} ${t.dayLabel}] ${t.subject}: "${t.title}" (${t.durationMinutes} min, ${t.taskType}) [LOCKED MANUAL OVERRIDE - DO NOT REPLACE OR DUPLICATE]`
            )
            .join('\n')
        : 'None';

      const promptChapters = selectBalancedChaptersForPrompt(chapters, 45);
      const chapterSummary = promptChapters
        .map((c) => {
          const acc = c.quizAccuracy !== null ? `${c.quizAccuracy}% quiz acc` : 'no quiz yet';
          return `- id="${c.id}" | ${c.subject} | "${c.title}" | zone=${c.zone.toUpperCase()} | completed=${c.completed} | topics=${c.topicsCompleted}/${c.topicsTotal} | conf=${c.confidence}/5 | weight=${c.weightage}m | priority=${c.priority} | revStage=${c.revisionStage} | nextRev=${c.nextRevisionDate || 'none'} | ${acc}`;
        })
        .join('\n');

      const examSummary = exams.length
        ? exams.map((e) => `- ${e.subject} (${e.examTitle}) on ${e.examDate}`).join('\n')
        : 'No custom exam dates added yet.';

      const systemInstruction = `You are PaceUp's expert CBSE Class ${profile?.grade || '10'} academic study planner.
Generate a realistic, balanced, non-repetitive ${scope === 'weekly' ? '7-day weekly' : 'single-day daily'} study plan starting from ${todayISO} in clear English.

CRITICAL PLANNING RULES:
1. Respect ALL LOCKED MANUAL OVERRIDES listed below. Do NOT recreate, overwrite, or conflict with locked tasks; allocate the student's remaining daily budget (${dailyMinutes} min/day total minus locked minutes on that date) around them.
2. NEVER return only 1 or 2 repetitive tasks. Each study day MUST sum close to ${dailyMinutes} minutes (accounting for locked tasks) using varied subjects across all 5 CBSE subjects (Mathematics, Science, Social Science, English, Hindi) and varied activities (NCERT concept learning, numerical/diagram practice, and 234 revision).
3. Current Student Mode: ${profile?.effectiveMode === 'revision' ? 'REVISION + PRACTICE MODE (Syllabus complete — schedule 234 due revisions, Red/Yellow Zone drills, and timed sample paper practice)' : 'SYLLABUS COMPLETION + 234 REVISION MODE (Balance completing unfinished Red/Yellow chapters while honoring any 234 revisions due)'}.
4. Priority Order:
   - Any chapter with nextRev <= ${todayISO} (234 Revision due -> use taskType="revision_234").
   - Priority #1 / Red Zone high-weightage chapters first during peak energy blocks.
   - Mix Yellow Zone core chapters and English/Hindi/Social Science blocks so the student avoids burnout.
5. Always reference real chapterId and chapterTitle from the provided chapter catalog.
6. ${scope === 'daily' ? `Generate ${targetDailyBlocks} distinct, concrete study blocks ONLY for date "${todayISO}" (dayLabel "Today"). Make sure the total duration closely matches ${dailyMinutes} minutes minus any locked tasks for today.` : `Generate 3 to 4 varied study blocks per day across 7 consecutive days starting from "${todayISO}" (21-28 total tasks), rotating all 5 CBSE subjects across the week.`}`;

      const prompt = `Student: ${profile?.displayName || 'Student'}, CBSE Class ${profile?.grade || '10'}, Target: ${profile?.targetPercentage || 95}%, Daily Budget: ${dailyMinutes} mins/day, 234 Intervals: [${(profile?.defaultRevisionIntervals || [2, 3, 4]).join(', ')}] days.

LOCKED MANUAL OVERRIDES (must remain untouched, plan around them):
${lockedSummary}

UPCOMING EXAMS:
${examSummary}

CHAPTER CATALOG & PROGRESS:
${chapterSummary}`;

      let parsed = await generateStructuredJson<{
        strategySummary: string;
        tasks: Array<Record<string, unknown>>;
      }>(ai, {
        contents: prompt,
        systemInstruction,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strategySummary: {
              type: Type.STRING,
              description:
                '2 concise sentences explaining how this plan distributes the daily hours across Red/Yellow zones, subjects, 234 revisions, and locked overrides.',
            },
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.STRING, description: 'YYYY-MM-DD' },
                  dayLabel: { type: Type.STRING, description: 'Short label like Today or Mon' },
                  subject: { type: Type.STRING },
                  chapterId: { type: Type.STRING },
                  chapterTitle: { type: Type.STRING },
                  taskType: {
                    type: Type.STRING,
                    enum: ['syllabus', 'revision_234', 'practice', 'custom'],
                  },
                  title: {
                    type: Type.STRING,
                    description:
                      'Specific, actionable CBSE study task (e.g., Derive Lens Formula & Solve 10 Ray Diagram Numericals)',
                  },
                  durationMinutes: { type: Type.INTEGER },
                  zone: { type: Type.STRING, enum: ['red', 'yellow', 'green'] },
                  aiReason: { type: Type.STRING, description: 'Brief 1-sentence why this task was scheduled' },
                },
                required: [
                  'date',
                  'dayLabel',
                  'subject',
                  'chapterId',
                  'chapterTitle',
                  'taskType',
                  'title',
                  'durationMinutes',
                  'zone',
                  'aiReason',
                ],
              },
            },
          },
          required: ['strategySummary', 'tasks'],
        },
      });

      if (!Array.isArray(parsed.tasks) || parsed.tasks.length === 0) {
        throw new Error('AI generated a strategy without any study blocks. Please retry.');
      }

      res.json(parsed);
    } catch (error: unknown) {
      const message = extractErrorMessage(error);
      console.error('AI Study Plan error:', error);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/suggest-zones', async (req, res) => {
    try {
      const { chapters = [], grade = '10' } = req.body as {
        chapters: PlannerChapterInput[];
        grade: '9' | '10';
      };

      const { client: ai } = resolveGeminiClient(req);

      const chunks: PlannerChapterInput[][] = [];
      for (let i = 0; i < chapters.length; i += 45) {
        chunks.push(chapters.slice(i, i + 45));
      }

      const allSuggestions: Array<{ chapterId: string; suggestedZone: 'red' | 'yellow' | 'green'; reason: string }> = [];

      for (const chunk of chunks) {
        const chapterRows = chunk
          .map(
            (c) =>
              `- id="${c.id}" | ${c.subject} | "${c.title}" | completed=${c.completed} | topics=${c.topicsCompleted}/${c.topicsTotal} | conf=${c.confidence}/5 | weight=${c.weightage}m | quizAcc=${c.quizAccuracy ?? 'none'} | currentZone=${c.zone}`
          )
          .join('\n');

        const parsed = await generateStructuredJson<{
          suggestions: Array<{ chapterId: string; suggestedZone: 'red' | 'yellow' | 'green'; reason: string }>;
        }>(ai, {
          contents: `Evaluate these CBSE Class ${grade} chapters and suggest a balanced Red / Yellow / Green mastery zone classification.\n${chapterRows}`,
          systemInstruction:
            'Be balanced and realistic. Only classify a chapter as red if quiz accuracy < 55%, confidence <= 2 on a high-weightage chapter (>= 7m), or explicitly struggling. Standard in-progress chapters with confidence 3 should be yellow. Completed or high-confidence (>= 4) chapters should be green. Keep reasons under 12 words.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    chapterId: { type: Type.STRING },
                    suggestedZone: { type: Type.STRING, enum: ['red', 'yellow', 'green'] },
                    reason: { type: Type.STRING },
                  },
                  required: ['chapterId', 'suggestedZone', 'reason'],
                },
              },
            },
            required: ['suggestions'],
          },
        });

        if (Array.isArray(parsed.suggestions)) {
          allSuggestions.push(...parsed.suggestions);
        }
      }

      res.json({ suggestions: allSuggestions });
    } catch (error: unknown) {
      const message = extractErrorMessage(error);
      console.error('AI Zone Suggestion error:', error);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/practice', async (req, res) => {
    try {
      const {
        grade = '10',
        subject,
        chapterTitle,
        topics = [],
        difficulty = 'mixed',
        count = 5,
      } = req.body as {
        grade: '9' | '10';
        subject: string;
        chapterTitle: string;
        topics: string[];
        difficulty: 'foundation' | 'mixed' | 'board_level';
        count: number;
      };

      const { client: ai } = resolveGeminiClient(req);

      const parsed = await generateStructuredJson<{
        questions: Array<Record<string, unknown>>;
      }>(ai, {
        contents: `Create ${Math.min(Math.max(count, 3), 10)} authentic CBSE Class ${grade} ${subject} competency & NCERT-aligned MCQs for chapter "${chapterTitle}". Key sub-topics: ${topics.join(', ') || chapterTitle}. Difficulty: ${difficulty}.`,
        systemInstruction:
          'Generate syllabus-accurate CBSE Class 9/10 NCERT board-style multiple choice questions (mix of conceptual, application/numerical, and assertion-reason style) in clear English. Provide 4 distinct plausible options per question and a clear step-by-step explanation.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                  topicTag: { type: Type.STRING },
                },
                required: ['question', 'options', 'correctIndex', 'explanation', 'topicTag'],
              },
            },
          },
          required: ['questions'],
        },
      });

      res.json(parsed);
    } catch (error: unknown) {
      const message = extractErrorMessage(error);
      console.error('AI Practice error:', error);
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PaceUp server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PaceUp server:', err);
  process.exit(1);
});
