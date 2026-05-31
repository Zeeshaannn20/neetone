import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { AttemptRow, QuestionRow } from "@/lib/neet";
import { LOCAL_QUESTIONS, QUESTION_BY_ID } from "@/lib/questions-data";

export function useAttempts(userId: string | undefined) {
  return useQuery({
    queryKey: ["attempts", userId],
    enabled: !!userId,
    queryFn: async (): Promise<AttemptRow[]> => {
      const { data, error } = await supabase
        .from("attempts")
        .select("id, question_id, selected_answer, is_correct, time_taken, created_at")
        .order("created_at", { ascending: true });
      if (error) throw error;
      // Questions live in local JSON files now, so enrich each attempt with its
      // subject/chapter/topic from the local question bank for stats.
      return (data ?? []).map((a) => {
        const q = QUESTION_BY_ID.get(a.question_id);
        return {
          ...a,
          questions: q ? { subject: q.subject, chapter: q.chapter, topic: q.topic } : null,
        };
      }) as unknown as AttemptRow[];
    },
  });
}

export function useQuestions(subject?: string) {
  return useQuery({
    queryKey: ["questions", subject ?? "all"],
    queryFn: async (): Promise<QuestionRow[]> => {
      const all = LOCAL_QUESTIONS;
      return subject ? all.filter((q) => q.subject === subject) : all;
    },
  });
}
