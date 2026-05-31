import { createFileRoute } from "@tanstack/react-router";
import { Loader2, RefreshCw } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAttempts, useQuestions } from "@/lib/queries";
import { PracticeRunner } from "@/components/PracticeRunner";

export const Route = createFileRoute("/_app/revise")({
  head: () => ({ meta: [{ title: "Revise weak questions — lastattempt" }] }),
  component: Revise,
});

function Revise() {
  const { user } = useAuth();
  const { data: questions, isLoading: qLoading } = useQuestions();
  const { data: attempts, isLoading: aLoading } = useAttempts(user?.id);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent/15 text-accent"><RefreshCw className="h-5 w-5" /></span>
        <div>
          <h1 className="font-display text-2xl font-bold">Revise weak questions</h1>
          <p className="text-sm text-muted-foreground">Previously incorrect questions and weak topics, prioritised for you.</p>
        </div>
      </div>
      {qLoading || aLoading ? (
        <div className="grid place-items-center py-24"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
      ) : (
        <PracticeRunner questions={questions ?? []} attempts={attempts ?? []} mode="revision" />
      )}
    </div>
  );
}
