import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAttempts } from "@/lib/queries";
import { computeStats, SUBJECTS, type AttemptRow } from "@/lib/neet";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_app/stats")({
  head: () => ({ meta: [{ title: "Statistics — lastattempt" }] }),
  component: StatsPage,
});

function breakdown(attempts: AttemptRow[], key: "chapter" | "topic") {
  const map = new Map<string, { total: number; correct: number }>();
  for (const a of attempts) {
    const k = a.questions?.[key];
    if (!k) continue;
    const c = map.get(k) ?? { total: 0, correct: 0 };
    c.total += 1;
    if (a.is_correct) c.correct += 1;
    map.set(k, c);
  }
  return [...map.entries()]
    .map(([name, v]) => ({ name, total: v.total, accuracy: v.correct / v.total }))
    .sort((a, b) => a.accuracy - b.accuracy);
}

function StatsPage() {
  const { user } = useAuth();
  const { data: attempts, isLoading } = useAttempts(user?.id);
  const list = attempts ?? [];
  const stats = useMemo(() => computeStats(list), [list]);
  const chapters = useMemo(() => breakdown(list, "chapter"), [list]);
  const topics = useMemo(() => breakdown(list, "topic"), [list]);

  if (isLoading) return <div className="grid place-items-center py-24"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  const pct = (n: number) => `${Math.round(n * 100)}%`;

  const kpis = [
    { label: "Total attempted", value: String(stats.totalAttempts) },
    { label: "Correct", value: String(stats.correct) },
    { label: "Wrong", value: String(stats.wrong) },
    { label: "Accuracy", value: pct(stats.accuracy) },
    { label: "Predicted score", value: `${stats.predictedScore}` },
    { label: "Current streak", value: `${stats.currentStreak}d` },
    { label: "Longest streak", value: `${stats.longestStreak}d` },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Your statistics</h1>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border bg-card p-5 shadow-soft">
            <p className="font-display text-3xl font-bold">{k.value}</p>
            <p className="text-sm text-muted-foreground">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-lg font-semibold">Subject-wise accuracy</h2>
        <div className="mt-4 space-y-4">
          {SUBJECTS.map((s) => {
            const d = stats.bySubject[s];
            return (
              <div key={s}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium">{s}</span>
                  <span className="text-muted-foreground">{pct(d.accuracy)} · {d.total} qs</span>
                </div>
                <Progress value={d.accuracy * 100} className="h-2.5" />
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
        <Tabs defaultValue="chapter">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Detailed breakdown</h2>
            <TabsList>
              <TabsTrigger value="chapter">Chapters</TabsTrigger>
              <TabsTrigger value="topic">Topics</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="chapter" className="mt-4"><BreakdownList items={chapters} /></TabsContent>
          <TabsContent value="topic" className="mt-4"><BreakdownList items={topics} /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function BreakdownList({ items }: { items: { name: string; total: number; accuracy: number }[] }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No data yet — start practicing!</p>;
  return (
    <div className="space-y-3">
      {items.map((c) => (
        <div key={c.name}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="font-medium">{c.name}</span>
            <span className="text-muted-foreground">{Math.round(c.accuracy * 100)}% · {c.total} qs</span>
          </div>
          <Progress value={c.accuracy * 100} className="h-2" />
        </div>
      ))}
    </div>
  );
}
