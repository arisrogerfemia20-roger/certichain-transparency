import { cva } from "class-variance-authority";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import type { CertStatus } from "@/lib/certificates";
import { cn } from "@/lib/utils";

const badge = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
  {
    variants: {
      status: {
        Valid: "border-success/30 bg-success/10 text-success",
        Pending: "border-warning/40 bg-warning/15 text-warning-foreground",
        Rejected: "border-destructive/30 bg-destructive/10 text-destructive",
      },
    },
  },
);

const icons = { Valid: CheckCircle2, Pending: Clock, Rejected: XCircle };

export function StatusBadge({ status, className }: { status: CertStatus; className?: string }) {
  const Icon = icons[status];
  return (
    <span className={cn(badge({ status }), className)}>
      <Icon className="h-3.5 w-3.5" />
      {status}
    </span>
  );
}
