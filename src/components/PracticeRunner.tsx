import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PartyPopper, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { QuestionCard } from "@/components/QuestionCard";
import { Button } from "@/components/ui/button";
import { buildQuestionStats, pickWeighted, revisionQueue, type AttemptRow, type QuestionRow } from "@/lib/neet";

export function PracticeRunner({
  questions,
  attempts,
  mode,
}: {
  questions: QuestionRow[];
  attempts: AttemptRow[];
  mode: "adaptive" | "revision";
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const stats = useMemo(() => buildQuestionStats(attempts), [attempts]);

  const pool = useMemo(() => {
    if (mode === "revision") return revisionQueue(questions, stats);
    return questions;
  }, [questions, stats, mode]);

  const [current, setCurrent] = useState<QuestionRow | null>(null);
  const [index, setIndex] = useState(0);
  const [session, setSession] = useState({ answered: 0, correct: 0 });
  const [done, setDone] = useState(false);

  const nextQuestion = useCallback(() => {
    if (pool.length === 0) {
      setCurrent(null);
      return;
    }
    if (mode === "revision") {
      if (index >= pool.length) {
        setDone(true);
        setCurrent(null);
        return;
      }
      setCurrent(pool[index]);
      setIndex((i) => i + 1);
    } else {
      // adaptive: weighted pick, avoid repeating the same question twice in a row
      let pick = pickWeighted(pool, stats);
      if (pick && current && pool.length > 1 && pick.id === current.id) {
        pick = pickWeighted(pool.filter((q) => q.id !== current.id), stats);
      }
      setCurrent(pick);
    }
  }, [pool, stats, mode, index, current]);

  // initialise first question
  useEffect(() => {
    if (!current && !done && pool.length > 0) nextQuestion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool]);

  const handleSubmit = async (selected: string, isCorrect: boolean, timeTaken: number) => {
    setSession((s) => ({ answered: s.answered + 1, correct: s.correct + (isCorrect ? 1 : 0) }));
    if (user && current) {
      await supabase.from("attempts").insert({
        user_id: user.id,
        question_id: current.id,
        selected_answer: selected,
        is_correct: isCorrect,
        time_taken: timeTaken,
      });
      queryClient.invalidateQueries({ queryKey: ["attempts"] });
    }
  };

  if (pool.length === 0) {
    return (
      <div className="rounded-2xl border bg-card p-10 text-center shadow-soft">
        <PartyPopper className="mx-auto h-10 w-10 text-accent" />
        <h2 className="mt-3 font-display text-xl font-semibold">
          {mode === "revision" ? "Nothing to revise yet!" : "No questions available"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "revision"
            ? "Answer some practice questions first — your weak ones will show up here."
            : "No questions yet. Add JSON files to the neet-questions/ folder."}
        </p>
      </div>
    );
  }

  if (done) {
    return (
      <div className="rounded-2xl border bg-card p-10 text-center shadow-soft">
        <PartyPopper className="mx-auto h-10 w-10 text-accent" />
        <h2 className="mt-3 font-display text-xl font-semibold">Revision complete!</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          You revised {session.answered} questions · {session.correct} correct.
        </p>
      </div>
    );
  }

  if (!current) {
    return <div className="grid place-items-center py-24"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-xl border bg-card px-4 py-3 text-sm shadow-soft">
        <span className="font-medium">Session: {session.answered} answered</span>
        <span className="text-muted-foreground">
          {session.answered > 0 ? `${Math.round((session.correct / session.answered) * 100)}% accuracy` : "Let's go!"}
        </span>
      </div>
      <QuestionCard question={current} onSubmit={handleSubmit} onNext={nextQuestion} />
      {mode === "adaptive" && (
        <div className="text-center">
          <Button variant="ghost" size="sm" onClick={nextQuestion}>Skip</Button>
        </div>
      )}
    </div>
  );
}
