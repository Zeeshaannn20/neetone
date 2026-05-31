import { Activity } from "lucide-react";
import { Link } from "@tanstack/react-router";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`flex items-center gap-2 ${className}`}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
        <Activity className="h-5 w-5" strokeWidth={2.5} />
      </span>
      <span className="font-display text-lg font-extrabold tracking-tight">
        last<span className="text-primary">attempt</span>
      </span>
    </Link>
  );
}
