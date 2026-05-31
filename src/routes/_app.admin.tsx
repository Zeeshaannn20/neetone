import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Trash2, Pencil, Upload, ShieldCheck, Users, FileQuestion, BadgeIndianRupee } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import type { QuestionRow } from "@/lib/neet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export const Route = createFileRoute("/_app/admin")({
  head: () => ({ meta: [{ title: "Admin — lastattempt" }] }),
  component: AdminPage,
});

const SAMPLE = `[
  {
    "subject": "Physics",
    "chapter": "Electrostatics",
    "topic": "Coulomb's Law",
    "question": "...",
    "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
    "answer": "A",
    "solution": "...",
    "is_premium": false
  }
]`;

function AdminPage() {
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [claiming, setClaiming] = useState(false);

  const claim = async () => {
    if (!user) return;
    setClaiming(true);
    const { error } = await supabase.from("user_roles").insert({ user_id: user.id, role: "admin" });
    setClaiming(false);
    if (error) toast.error(error.message);
    else {
      toast.success("You are now an admin!");
      window.location.reload();
    }
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border bg-card p-8 text-center shadow-soft">
        <ShieldCheck className="mx-auto h-10 w-10 text-primary" />
        <h1 className="mt-3 font-display text-xl font-semibold">Admin access required</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          If you're the platform owner and no admin exists yet, you can claim admin access.
        </p>
        <Button className="mt-5 bg-gradient-primary" onClick={claim} disabled={claiming}>
          {claiming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Claim admin access
        </Button>
      </div>
    );
  }

  return <AdminDashboard queryClient={queryClient} />;
}

function AdminDashboard({ queryClient }: { queryClient: ReturnType<typeof useQueryClient> }) {
  const [json, setJson] = useState("");
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<QuestionRow | null>(null);

  const { data: questions, isLoading } = useQuery({
    queryKey: ["admin-questions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("questions").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as QuestionRow[];
    },
  });

  const { data: counts } = useQuery({
    queryKey: ["admin-counts"],
    queryFn: async () => {
      const [q, u, p] = await Promise.all([
        supabase.from("questions").select("*", { count: "exact", head: true }),
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("subscriptions").select("*", { count: "exact", head: true }).eq("status", "active").gt("end_date", new Date().toISOString()),
      ]);
      return { questions: q.count ?? 0, users: u.count ?? 0, paid: p.count ?? 0 };
    },
  });

  const upload = async () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      toast.error("Invalid JSON. Please check the format.");
      return;
    }
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    const rows = arr.map((r: Record<string, unknown>) => ({
      subject: String(r.subject ?? ""),
      chapter: String(r.chapter ?? ""),
      topic: String(r.topic ?? ""),
      question: String(r.question ?? ""),
      options: (r.options ?? {}) as Record<string, string>,
      answer: String(r.answer ?? ""),
      solution: String(r.solution ?? ""),
      is_premium: Boolean(r.is_premium ?? false),
    }));
    const invalid = rows.find((r) => !r.subject || !r.question || !r.answer);
    if (invalid) {
      toast.error("Each question needs at least subject, question and answer.");
      return;
    }
    setUploading(true);
    const { error } = await supabase.from("questions").insert(rows);
    setUploading(false);
    if (error) toast.error(error.message);
    else {
      toast.success(`Uploaded ${rows.length} question${rows.length > 1 ? "s" : ""}.`);
      setJson("");
      queryClient.invalidateQueries({ queryKey: ["admin-questions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-counts"] });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
    }
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("questions").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Question deleted.");
      queryClient.invalidateQueries({ queryKey: ["admin-questions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-counts"] });
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Admin dashboard</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <CountCard icon={FileQuestion} label="Total questions" value={counts?.questions} />
        <CountCard icon={Users} label="Total users" value={counts?.users} />
        <CountCard icon={BadgeIndianRupee} label="Paid users" value={counts?.paid} />
      </div>

      <div className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Upload className="h-5 w-5" /> Upload questions (JSON)</h2>
        <p className="mt-1 text-sm text-muted-foreground">Paste a JSON array of questions matching the schema below.</p>
        <Textarea value={json} onChange={(e) => setJson(e.target.value)} placeholder={SAMPLE} rows={10} className="mt-3 font-mono text-xs" />
        <Button className="mt-3 bg-gradient-primary" onClick={upload} disabled={uploading || !json.trim()}>
          {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Upload
        </Button>
      </div>

      <div className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-lg font-semibold">Question bank</h2>
        {isLoading ? (
          <div className="grid place-items-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : (questions ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No questions yet. Upload some above.</p>
        ) : (
          <ul className="mt-4 divide-y">
            {questions!.map((q) => (
              <li key={q.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{q.question}</p>
                  <p className="text-xs text-muted-foreground">{q.subject} · {q.chapter || "—"} · answer {q.answer}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon" onClick={() => setEditing(q)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => remove(q.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <EditDialog question={editing} onClose={() => setEditing(null)} queryClient={queryClient} />
    </div>
  );
}

function CountCard({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value?: number }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
      <p className="mt-3 font-display text-3xl font-bold">{value ?? "—"}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function EditDialog({ question, onClose, queryClient }: { question: QuestionRow | null; onClose: () => void; queryClient: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState<QuestionRow | null>(question);
  const [saving, setSaving] = useState(false);

  if (question && form?.id !== question.id) setForm(question);
  if (!question || !form) return null;

  const save = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("questions")
      .update({
        subject: form.subject,
        chapter: form.chapter,
        topic: form.topic,
        question: form.question,
        options: form.options,
        answer: form.answer,
        solution: form.solution,
        is_premium: form.is_premium,
      })
      .eq("id", form.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Question updated.");
      queryClient.invalidateQueries({ queryKey: ["admin-questions"] });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
      onClose();
    }
  };

  return (
    <Dialog open={!!question} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Edit question</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <Field label="Subject" value={form.subject} onChange={(v) => setForm({ ...form, subject: v })} />
            <Field label="Chapter" value={form.chapter} onChange={(v) => setForm({ ...form, chapter: v })} />
            <Field label="Topic" value={form.topic} onChange={(v) => setForm({ ...form, topic: v })} />
          </div>
          <div className="space-y-1.5">
            <Label>Question</Label>
            <Textarea value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(["A", "B", "C", "D"] as const).map((k) => (
              <Field key={k} label={`Option ${k}`} value={form.options?.[k] ?? ""} onChange={(v) => setForm({ ...form, options: { ...form.options, [k]: v } })} />
            ))}
          </div>
          <Field label="Answer (A/B/C/D)" value={form.answer} onChange={(v) => setForm({ ...form, answer: v })} />
          <div className="space-y-1.5">
            <Label>Solution</Label>
            <Textarea value={form.solution} onChange={(e) => setForm({ ...form, solution: e.target.value })} rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="bg-gradient-primary" onClick={save} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
