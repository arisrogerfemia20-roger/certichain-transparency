import { Link } from "@tanstack/react-router";
import { Link2 } from "lucide-react";

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <Link2 className="h-4 w-4" />
      </span>
      <span className={`font-display text-lg font-bold group-data-[collapsible=icon]:hidden ${dark ? "text-sidebar-accent-foreground" : "text-foreground"}`}>
        CertiChain
      </span>
    </Link>
  );
}
