import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Brain,
  TrendingUp,
  Target,
  BookOpenCheck,
  History,
  ArrowRight,
  Check,
} from "lucide-react";
import heroImg from "@/assets/hero.jpg";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { PLANS } from "@/lib/neet";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "lastattempt — Increase Your NEET Score with Adaptive Practice" },
      {
        name: "description",
        content:
          "Practice previous-year NEET questions, identify weak chapters, and track your predicted score daily.",
      },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: Brain, title: "Adaptive Learning", desc: "Our engine surfaces the questions you get wrong most — so you fix weak spots faster." },
  { icon: TrendingUp, title: "Daily Score Prediction", desc: "See your predicted NEET score (out of 720) update every single day." },
  { icon: Target, title: "Weak Topic Detection", desc: "Instantly know your weakest and strongest chapters across all subjects." },
  { icon: BookOpenCheck, title: "Detailed Solutions", desc: "Every question comes with a clear, step-by-step explanation." },
  { icon: History, title: "Previous Year Questions", desc: "Train on a curated bank of authentic NEET-style questions." },
];

function Landing() {
  const { user } = useAuth();
  const startHref = user ? "/dashboard" : "/practice";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            {user ? (
              <Button asChild size="sm"><Link to="/dashboard">Dashboard</Link></Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild size="sm"><Link to="/signup">Get started</Link></Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-hero">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground shadow-soft">
              🎯 Built for NEET aspirants
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] sm:text-5xl md:text-6xl">
              Increase your NEET score with{" "}
              <span className="text-gradient">adaptive practice</span>
            </h1>
            <p className="mt-5 max-w-md text-base text-muted-foreground sm:text-lg">
              Practice previous-year NEET questions, identify weak chapters, and track your
              predicted score daily.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-gradient-primary shadow-glow">
                <Link to={startHref}>
                  Start practicing now <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#features">See features</a>
              </Button>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              {["Adaptive Learning", "Score Prediction", "Weak Topic Detection"].map((f) => (
                <li key={f} className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-accent" /> {f}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-primary opacity-20 blur-2xl" />
            <img
              src={heroImg}
              alt="Student improving their NEET score with adaptive practice"
              width={1280}
              height={960}
              className="relative w-full rounded-3xl border shadow-soft"
            />
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">Everything you need to score higher</h2>
          <p className="mt-3 text-muted-foreground">
            A focused practice loop that learns from every answer you give.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border bg-card p-6 shadow-soft transition-shadow hover:shadow-glow">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="border-y bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">Simple, affordable plans</h2>
            <p className="mt-3 text-muted-foreground">Unlock premium previous-year questions.</p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {PLANS.map((p) => (
              <div
                key={p.id}
                className={`relative rounded-2xl border bg-card p-6 shadow-soft ${"popular" in p && p.popular ? "ring-2 ring-primary" : ""}`}
              >
                {"popular" in p && p.popular && (
                  <span className="absolute -top-3 left-6 rounded-full bg-gradient-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                    Most popular
                  </span>
                )}
                <h3 className="font-display text-xl font-bold">{p.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.blurb}</p>
                <p className="mt-4 font-display text-4xl font-extrabold">
                  ₹{p.price}
                </p>
                <Button asChild className="mt-5 w-full bg-gradient-primary">
                  <Link to={startHref}>Choose plan</Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-20 text-center">
        <h2 className="font-display text-3xl font-bold sm:text-4xl">Ready to raise your predicted score?</h2>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          Join lastattempt and turn daily practice into a higher rank.
        </p>
        <Button asChild size="lg" className="mt-7 bg-gradient-primary shadow-glow">
          <Link to={startHref}>Start practicing now <ArrowRight className="ml-1 h-4 w-4" /></Link>
        </Button>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row">
          <Logo />
          <p>© {new Date().getFullYear()} lastattempt. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
