import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Flame, TrendingUp, TrendingDown, Target, CheckCircle2, ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAttempts } from "@/lib/queries";
import { computeStats, SUBJECTS } from "@/lib/neet";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — lastattempt" }] }),
  component: Dashboard,
});

const subjectBar: Record<string, string> = {
  Physics: "[&>div]:bg-physics",
  Chemistry: "[&>div]:bg-chemistry",
  Biology: "[&>div]:bg-biology",
};

function Dashboard() {
  const { user } = useAuth();
  const { data: attempts, isLoading } = useAttempts(user?.id);
  const stats = useMemo(() => computeStats(attempts ?? []), [attempts]);
  const name = (user?.user_metadata?.name as string) || user?.email?.split("@")[0] || "there";

  if (isLoading) {
    return <div className="grid place-items-center py-24"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;
  }

  const pct = (n: number) => `${Math.round(n * 100)}%`;

  return (
    <div className="space-y-6">
      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
          <p className="text-sm font-medium">Log in to save your progress, streaks and predicted score across devices.</p>
          <Button asChild size="sm" variant="outline"><Link to="/login">Log in</Link></Button>
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Hi, {name} 👋</h1>
          <p className="text-sm text-muted-foreground">Here's your NEET progress today.</p>
        </div>
        <Button asChild className="bg-gradient-primary"><Link to="/practice">Start practice <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
      </div>

      {/* Predicted score hero */}
      <div className="overflow-hidden rounded-2xl border bg-gradient-primary p-6 text-primary-foreground shadow-glow sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-primary-foreground/80">Predicted NEET Score</p>
            <p className="mt-1 font-display text-6xl font-extrabold leading-none">{stats.predictedScore}<span className="text-2xl font-bold text-primary-foreground/70"> / 720</span></p>
            <div className="mt-3 flex items-center gap-2 text-sm">
              {stats.improvement >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
              <span className="font-semibold">{stats.improvement >= 0 ? "+" : ""}{stats.improvement}</span>
              <span className="text-primary-foreground/70">since yesterday (was {stats.prevPredictedScore})</span>
            </div>
          </div>
          <div className="rounded-xl bg-primary-foreground/10 px-5 py-4 text-center">
            <p className="text-xs uppercase tracking-wide text-primary-foreground/70">Overall accuracy</p>
            <p className="mt-1 font-display text-4xl font-bold">{pct(stats.accuracy)}</p>
          </div>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={CheckCircle2} label="Solved today" value={String(stats.solvedToday)} sub={`${pct(stats.accuracyToday)} accuracy today`} tone="primary" />
        <StatCard icon={Target} label="Total attempted" value={String(stats.totalAttempts)} sub={`${stats.correct} correct`} tone="accent" />
        <StatCard icon={Flame} label="Current streak" value={`${stats.currentStreak}d`} sub={`Longest ${stats.longestStreak}d`} tone="warning" />
        <StatCard icon={TrendingUp} label="Accuracy" value={pct(stats.accuracy)} sub={`${stats.wrong} to revise`} tone="primary" />
      </div>

      {/* Subject accuracy */}
      <div className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-lg font-semibold">Subject-wise accuracy</h2>
        <div className="mt-4 space-y-4">
          {SUBJECTS.map((s) => {
            const d = stats.bySubject[s];
            return (
              <div key={s}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium">{s}</span>
                  <span className="text-muted-foreground">{pct(d.accuracy)} · {d.total} qs</span>
                </div>
                <Progress value={d.accuracy * 100} className={cn("h-2.5", subjectBar[s])} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Weak / strong chapters */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChapterList title="Top weak chapters" tone="destructive" empty="Solve more questions to spot weak areas." items={stats.weakChapters} />
        <ChapterList title="Top strong chapters" tone="success" empty="Your strengths will appear here." items={stats.strongChapters} />
      </div>

      <div className="rounded-2xl border bg-card p-5 text-center shadow-soft">
        <p className="text-sm text-muted-foreground">Want to fix your weak spots fast?</p>
        <Button asChild variant="outline" className="mt-3"><Link to="/revise">Revise weak questions</Link></Button>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, tone }: { icon: React.ElementType; label: string; value: string; sub: string; tone: "primary" | "accent" | "warning" }) {
  const toneCls = { primary: "bg-primary/10 text-primary", accent: "bg-accent/15 text-accent", warning: "bg-warning/15 text-warning" }[tone];
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <span className={cn("grid h-10 w-10 place-items-center rounded-xl", toneCls)}><Icon className="h-5 w-5" /></span>
      <p className="mt-3 font-display text-3xl font-bold">{value}</p>
      <p className="text-sm font-medium">{label}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function ChapterList({ title, items, tone, empty }: { title: string; tone: "destructive" | "success"; empty: string; items: { chapter: string; accuracy: number; total: number }[] }) {
  const dot = tone === "destructive" ? "bg-destructive" : "bg-success";
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((c) => (
            <li key={c.chapter} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2 text-sm">
              <span className="flex items-center gap-2 font-medium"><span className={cn("h-2 w-2 rounded-full", dot)} />{c.chapter}</span>
              <span className="text-muted-foreground">{Math.round(c.accuracy * 100)}% · {c.total} qs</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
