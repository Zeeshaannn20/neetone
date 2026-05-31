import type { QuestionRow } from "@/lib/neet";

// Load every JSON file dropped into the project-root `neet-questions/` folder.
// Each file must be a JSON array of question objects (see neet-questions/README.md).
const modules = import.meta.glob("../../neet-questions/*.json", {
  eager: true,
  import: "default",
});

type RawQuestion = Omit<QuestionRow, "id">;

// cyrb128: fast deterministic 128-bit hash -> stable, valid UUID per question
// so the same question always maps to the same id (used by saved attempts).
function cyrb128(str: string): [number, number, number, number] {
  let h1 = 1779033703,
    h2 = 3144134277,
    h3 = 1013904242,
    h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

function deterministicUuid(seed: string): string {
  const parts = cyrb128(seed).map((n) => n.toString(16).padStart(8, "0"));
  const h = parts.join("").split("");
  h[12] = "5"; // version nibble
  h[16] = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16); // variant nibble
  const u = h.join("");
  return `${u.slice(0, 8)}-${u.slice(8, 12)}-${u.slice(12, 16)}-${u.slice(16, 20)}-${u.slice(20, 32)}`;
}

function normalize(raw: RawQuestion): QuestionRow {
  return {
    id: deterministicUuid(`${raw.subject}|${raw.chapter ?? ""}|${raw.question}`),
    subject: String(raw.subject ?? ""),
    chapter: String(raw.chapter ?? ""),
    topic: String(raw.topic ?? ""),
    question: String(raw.question ?? ""),
    options: (raw.options ?? {}) as Record<string, string>,
    answer: String(raw.answer ?? ""),
    solution: String(raw.solution ?? ""),
    is_premium: Boolean(raw.is_premium ?? false),
  };
}

export const LOCAL_QUESTIONS: QuestionRow[] = Object.values(modules)
  .flatMap((mod) => (Array.isArray(mod) ? (mod as RawQuestion[]) : [mod as RawQuestion]))
  .map(normalize)
  .filter((q) => q.subject && q.question && q.answer);

// id -> question metadata, used to enrich saved attempts with subject/chapter/topic.
export const QUESTION_BY_ID = new Map(LOCAL_QUESTIONS.map((q) => [q.id, q]));
