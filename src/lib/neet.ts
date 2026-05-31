export type Subject = "Physics" | "Chemistry" | "Biology";
export const SUBJECTS: Subject[] = ["Physics", "Chemistry", "Biology"];

export interface QuestionRow {
  id: string;
  subject: string;
  chapter: string;
  topic: string;
  question: string;
  options: Record<string, string>;
  answer: string;
  solution: string;
  is_premium: boolean;
}

export interface AttemptRow {
  id: string;
  question_id: string;
  selected_answer: string;
  is_correct: boolean;
  time_taken: number;
  created_at: string;
  questions?: { subject: string; chapter: string; topic: string } | null;
}

const DAY = 1000 * 60 * 60 * 24;

function daysSince(date: string | null): number {
  if (!date) return 30; // never seen -> prioritise heavily
  return Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / DAY));
}

interface QStat {
  wrong: number;
  correct: number;
  lastSeen: string | null;
}

export function buildQuestionStats(attempts: AttemptRow[]): Map<string, QStat> {
  const map = new Map<string, QStat>();
  for (const a of attempts) {
    const s = map.get(a.question_id) ?? { wrong: 0, correct: 0, lastSeen: null };
    if (a.is_correct) s.correct += 1;
    else s.wrong += 1;
    if (!s.lastSeen || new Date(a.created_at) > new Date(s.lastSeen)) s.lastSeen = a.created_at;
    map.set(a.question_id, s);
  }
  return map;
}

// Priority = (Wrong Attempts x 5) + Days Since Last Seen
export function priorityFor(stat: QStat | undefined): number {
  if (!stat) return 30; // unseen questions get a healthy priority
  return stat.wrong * 5 + daysSince(stat.lastSeen);
}

function weightFor(stat: QStat | undefined): number {
  // mastered questions (answered correctly many times) appear less often
  const base = priorityFor(stat);
  const mastery = stat ? Math.min(stat.correct, 5) * 3 : 0;
  return Math.max(1, base - mastery);
}

export function pickWeighted(questions: QuestionRow[], stats: Map<string, QStat>): QuestionRow | null {
  if (questions.length === 0) return null;
  const weights = questions.map((q) => weightFor(stats.get(q.id)));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < questions.length; i++) {
    r -= weights[i];
    if (r <= 0) return questions[i];
  }
  return questions[questions.length - 1];
}

// Questions worth revising: previously wrong, or weak/unseen-recently
export function revisionQueue(questions: QuestionRow[], stats: Map<string, QStat>): QuestionRow[] {
  const scored = questions
    .map((q) => ({ q, p: priorityFor(stats.get(q.id)), wrong: stats.get(q.id)?.wrong ?? 0 }))
    .filter((x) => x.wrong > 0 || x.p >= 14)
    .sort((a, b) => b.p - a.p);
  return scored.map((x) => x.q);
}

export interface Stats {
  totalAttempts: number;
  correct: number;
  wrong: number;
  accuracy: number;
  bySubject: Record<Subject, { total: number; correct: number; accuracy: number }>;
  predictedScore: number;
  prevPredictedScore: number;
  improvement: number;
  solvedToday: number;
  accuracyToday: number;
  currentStreak: number;
  longestStreak: number;
  weakChapters: { chapter: string; accuracy: number; total: number }[];
  strongChapters: { chapter: string; accuracy: number; total: number }[];
}

function startOfToday(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function streaks(attempts: AttemptRow[]): { current: number; longest: number } {
  const days = new Set<string>();
  for (const a of attempts) {
    const d = new Date(a.created_at);
    days.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
  }
  if (days.size === 0) return { current: 0, longest: 0 };
  const dayKeys = [...days].map((k) => {
    const [y, m, d] = k.split("-").map(Number);
    return new Date(y, m, d).getTime();
  }).sort((a, b) => a - b);

  let longest = 1;
  let run = 1;
  for (let i = 1; i < dayKeys.length; i++) {
    if (dayKeys[i] - dayKeys[i - 1] === DAY) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
  }

  // current streak ending today or yesterday
  const today = startOfToday();
  const set = new Set(dayKeys);
  let current = 0;
  let cursor = today;
  if (!set.has(today)) cursor = today - DAY; // allow streak to count up to yesterday
  while (set.has(cursor)) {
    current += 1;
    cursor -= DAY;
  }
  return { current, longest };
}

export function computeStats(attempts: AttemptRow[]): Stats {
  const total = attempts.length;
  const correct = attempts.filter((a) => a.is_correct).length;
  const wrong = total - correct;
  const accuracy = total ? correct / total : 0;

  const bySubject = {
    Physics: { total: 0, correct: 0, accuracy: 0 },
    Chemistry: { total: 0, correct: 0, accuracy: 0 },
    Biology: { total: 0, correct: 0, accuracy: 0 },
  } as Stats["bySubject"];

  const chapterMap = new Map<string, { total: number; correct: number }>();

  const todayStart = startOfToday();
  let solvedToday = 0;
  let correctToday = 0;

  // attempts before today, to estimate yesterday's predicted score
  let prevTotal = 0;
  let prevCorrect = 0;

  for (const a of attempts) {
    const subj = a.questions?.subject as Subject | undefined;
    if (subj && bySubject[subj]) {
      bySubject[subj].total += 1;
      if (a.is_correct) bySubject[subj].correct += 1;
    }
    const ch = a.questions?.chapter;
    if (ch) {
      const c = chapterMap.get(ch) ?? { total: 0, correct: 0 };
      c.total += 1;
      if (a.is_correct) c.correct += 1;
      chapterMap.set(ch, c);
    }
    const t = new Date(a.created_at).getTime();
    if (t >= todayStart) {
      solvedToday += 1;
      if (a.is_correct) correctToday += 1;
    } else {
      prevTotal += 1;
      if (a.is_correct) prevCorrect += 1;
    }
  }

  (Object.keys(bySubject) as Subject[]).forEach((s) => {
    bySubject[s].accuracy = bySubject[s].total ? bySubject[s].correct / bySubject[s].total : 0;
  });

  const predictedScore = Math.round(accuracy * 720);
  const prevAccuracy = prevTotal ? prevCorrect / prevTotal : 0;
  const prevPredictedScore = Math.round(prevAccuracy * 720);

  const chapters = [...chapterMap.entries()]
    .map(([chapter, v]) => ({ chapter, total: v.total, accuracy: v.correct / v.total }))
    .filter((c) => c.total >= 1);

  const weakChapters = [...chapters].sort((a, b) => a.accuracy - b.accuracy).slice(0, 5);
  const strongChapters = [...chapters].sort((a, b) => b.accuracy - a.accuracy).slice(0, 5);

  const { current, longest } = streaks(attempts);

  return {
    totalAttempts: total,
    correct,
    wrong,
    accuracy,
    bySubject,
    predictedScore,
    prevPredictedScore,
    improvement: predictedScore - prevPredictedScore,
    solvedToday,
    accuracyToday: solvedToday ? correctToday / solvedToday : 0,
    currentStreak: current,
    longestStreak: longest,
    weakChapters,
    strongChapters,
  };
}

export const PLANS = [
  { id: "7days", name: "7 Days", days: 7, price: 49, blurb: "Quick exam-week sprint" },
  { id: "30days", name: "30 Days", days: 30, price: 99, blurb: "Most popular monthly plan", popular: true },
  { id: "90days", name: "90 Days", days: 90, price: 249, blurb: "Best value for full prep" },
] as const;
