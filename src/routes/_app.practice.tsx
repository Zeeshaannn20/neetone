import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Atom, FlaskConical, Leaf, Shuffle, ArrowLeft, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAttempts, useQuestions } from "@/lib/queries";
import { PracticeRunner } from "@/components/PracticeRunner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/practice")({
  head: () => ({ meta: [{ title: "Practice — lastattempt" }] }),
  component: Practice,
});

type Choice = "Physics" | "Chemistry" | "Biology" | "Mixed";

const OPTIONS: { key: Choice; icon: React.ElementType; desc: string; cls: string }[] = [
  { key: "Physics", icon: Atom, desc: "Mechanics, optics, electrostatics & more", cls: "bg-physics/10 text-physics" },
  { key: "Chemistry", icon: FlaskConical, desc: "Organic, inorganic & physical chemistry", cls: "bg-chemistry/10 text-chemistry" },
  { key: "Biology", icon: Leaf, desc: "Botany & zoology for NEET", cls: "bg-biology/10 text-biology" },
  { key: "Mixed", icon: Shuffle, desc: "A blend across all three subjects", cls: "bg-primary/10 text-primary" },
];

function Practice() {
  const { user } = useAuth();
  const [choice, setChoice] = useState<Choice | null>(null);

  if (!choice) {
    return (
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Start a practice session</h1>
        <p className="text-sm text-muted-foreground">Pick a subject — we'll adapt the questions to your weak spots.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {OPTIONS.map((o) => (
            <button
              key={o.key}
              onClick={() => setChoice(o.key)}
              className="flex items-center gap-4 rounded-2xl border bg-card p-5 text-left shadow-soft transition-all hover:border-primary/50 hover:shadow-glow"
            >
              <span className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-xl", o.cls)}>
                <o.icon className="h-6 w-6" />
              </span>
              <span>
                <span className="block font-display text-lg font-semibold">{o.key}</span>
                <span className="block text-sm text-muted-foreground">{o.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return <PracticeSession choice={choice} userId={user?.id} onBack={() => setChoice(null)} />;
}

function PracticeSession({ choice, userId, onBack }: { choice: Choice; userId?: string; onBack: () => void }) {
  const subject = choice === "Mixed" ? undefined : choice;
  const { data: questions, isLoading: qLoading } = useQuestions(subject);
  const { data: attempts, isLoading: aLoading } = useAttempts(userId);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="mr-1 h-4 w-4" /> Subjects</Button>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">{choice}</span>
      </div>
      {qLoading || aLoading ? (
        <div className="grid place-items-center py-24"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
      ) : (
        <PracticeRunner questions={questions ?? []} attempts={attempts ?? []} mode="adaptive" />
      )}
    </div>
  );
}
