import { useEffect, useState } from "react";
import { Check, X, ChevronRight, Loader2 } from "lucide-react";
import type { QuestionRow } from "@/lib/neet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

const subjectColor: Record<string, string> = {
  Physics: "bg-physics/15 text-physics border-physics/30",
  Chemistry: "bg-chemistry/15 text-chemistry border-chemistry/30",
  Biology: "bg-biology/15 text-biology border-biology/30",
};

export function QuestionCard({
  question,
  onSubmit,
  onNext,
}: {
  question: QuestionRow;
  onSubmit: (selected: string, isCorrect: boolean, timeTaken: number) => Promise<void> | void;
  onNext: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [startedAt, setStartedAt] = useState(Date.now());

  useEffect(() => {
    setSelected(null);
    setRevealed(false);
    setSaving(false);
    setStartedAt(Date.now());
  }, [question.id]);

  const handleSubmit = async () => {
    if (!selected) return;
    const isCorrect = selected === question.answer;
    const timeTaken = Math.round((Date.now() - startedAt) / 1000);
    setSaving(true);
    await onSubmit(selected, isCorrect, timeTaken);
    setSaving(false);
    setRevealed(true);
  };

  const isCorrect = selected === question.answer;

  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft sm:p-7">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge variant="outline" className={cn("border", subjectColor[question.subject] ?? "")}>
          {question.subject}
        </Badge>
        {question.chapter && <Badge variant="secondary">{question.chapter}</Badge>}
        {question.is_premium && <Badge className="bg-gradient-accent text-accent-foreground">Premium</Badge>}
      </div>

      <h2 className="font-display text-lg font-semibold leading-snug sm:text-xl">{question.question}</h2>

      <div className="mt-5 grid gap-3">
        {OPTION_KEYS.map((key) => {
          const text = question.options?.[key];
          if (text == null) return null;
          const chosen = selected === key;
          const correctOption = key === question.answer;
          let state = "idle";
          if (revealed) {
            if (correctOption) state = "correct";
            else if (chosen) state = "wrong";
          } else if (chosen) state = "chosen";

          return (
            <button
              key={key}
              type="button"
              disabled={revealed}
              onClick={() => setSelected(key)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all",
                state === "idle" && "border-border bg-background hover:border-primary/50 hover:bg-accent/5",
                state === "chosen" && "border-primary bg-primary/10 ring-1 ring-primary/40",
                state === "correct" && "border-success bg-success/15",
                state === "wrong" && "border-destructive bg-destructive/10",
              )}
            >
              <span
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-lg border font-semibold",
                  state === "chosen" && "border-primary bg-primary text-primary-foreground",
                  state === "correct" && "border-success bg-success text-success-foreground",
                  state === "wrong" && "border-destructive bg-destructive text-destructive-foreground",
                  state === "idle" && "border-border bg-muted",
                )}
              >
                {state === "correct" ? <Check className="h-4 w-4" /> : state === "wrong" ? <X className="h-4 w-4" /> : key}
              </span>
              <span className="text-sm sm:text-base">{text}</span>
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="mt-5 space-y-3">
          <div
            className={cn(
              "rounded-xl border p-3 text-sm font-medium",
              isCorrect ? "border-success/40 bg-success/10 text-success" : "border-destructive/40 bg-destructive/10 text-destructive",
            )}
          >
            {isCorrect ? "✓ Correct! Well done." : `✗ Incorrect — the right answer is ${question.answer}.`}
          </div>
          {question.solution && (
            <div className="rounded-xl border bg-muted/40 p-4">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Solution</p>
              <p className="text-sm leading-relaxed">{question.solution}</p>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 flex justify-end gap-3">
        {!revealed ? (
          <Button onClick={handleSubmit} disabled={!selected || saving} size="lg">
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Submit
          </Button>
        ) : (
          <Button onClick={onNext} size="lg" className="bg-gradient-primary">
            Next question <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
