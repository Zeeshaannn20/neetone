import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PLANS } from "@/lib/neet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/pricing")({
  head: () => ({ meta: [{ title: "Plans — lastattempt" }] }),
  component: Pricing,
});

const PERKS = [
  "Unlimited adaptive practice",
  "Premium previous-year questions",
  "Daily predicted score & analytics",
  "Weak-topic revision mode",
];

function Pricing() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activating, setActivating] = useState<string | null>(null);

  const { data: active } = useQuery({
    queryKey: ["subscription", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("status", "active")
        .gt("end_date", new Date().toISOString())
        .order("end_date", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const choose = async (planId: string, days: number) => {
    if (!user) return;
    setActivating(planId);
    const end = new Date();
    end.setDate(end.getDate() + days);
    const { error } = await supabase.from("subscriptions").insert({
      user_id: user.id,
      plan: planId,
      end_date: end.toISOString(),
      status: "active",
    });
    setActivating(null);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Subscription activated! Premium unlocked.");
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Choose your plan</h1>
        <p className="mt-1 text-sm text-muted-foreground">Unlock premium questions and full analytics.</p>
      </div>

      {active && (
        <div className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-medium text-accent">
          <Sparkles className="h-4 w-4" /> Premium active until {new Date(active.end_date).toLocaleDateString()}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-3">
        {PLANS.map((p) => {
          const popular = "popular" in p && p.popular;
          return (
            <div key={p.id} className={cn("relative rounded-2xl border bg-card p-6 shadow-soft", popular && "ring-2 ring-primary")}>
              {popular && (
                <span className="absolute -top-3 left-6 rounded-full bg-gradient-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                  Most popular
                </span>
              )}
              <h3 className="font-display text-xl font-bold">{p.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{p.blurb}</p>
              <p className="mt-4 font-display text-4xl font-extrabold">₹{p.price}</p>
              <ul className="mt-4 space-y-2 text-sm">
                {PERKS.map((perk) => (
                  <li key={perk} className="flex items-center gap-2"><Check className="h-4 w-4 text-accent" />{perk}</li>
                ))}
              </ul>
              <Button
                className={cn("mt-6 w-full", popular && "bg-gradient-primary")}
                variant={popular ? "default" : "outline"}
                disabled={activating === p.id}
                onClick={() => choose(p.id, p.days)}
              >
                {activating === p.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Choose {p.name}
              </Button>
            </div>
          );
        })}
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Razorpay checkout will be connected when you add your payment keys.
      </p>
    </div>
  );
}
