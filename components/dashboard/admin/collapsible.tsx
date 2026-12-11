"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ChevronDown, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

// --- Collapsible sections --------------------------------------------------------
// Every card (and the headline numbers) folds open/closed from its title. What's
// folded is remembered on this browser; "Collapse all" folds every section.
const COLLAPSED_KEY = "igospel-dash-collapsed";

type CollapseState = {
  closed: Set<string>;
  toggle: (id: string) => void;
  register: (id: string) => void;
  setAll: (open: boolean) => void;
  allClosed: boolean;
};
const CollapseContext = createContext<CollapseState | null>(null);

export function CollapseProvider({ children }: { children: ReactNode }) {
  const [closed, setClosed] = useState<Set<string>>(() => {
    try {
      return new Set<string>(JSON.parse(window.localStorage.getItem(COLLAPSED_KEY) ?? "[]"));
    } catch {
      return new Set<string>();
    }
  });
  const [known, setKnown] = useState<Set<string>>(() => new Set());
  const save = (next: Set<string>) => {
    setClosed(next);
    try {
      window.localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...next]));
    } catch {
      /* private mode: just don't remember */
    }
  };
  const value: CollapseState = {
    closed,
    toggle: (id) => {
      const next = new Set(closed);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      save(next);
    },
    register: (id) => setKnown((k) => (k.has(id) ? k : new Set(k).add(id))),
    setAll: (open) => save(open ? new Set() : new Set(known)),
    allClosed: known.size > 0 && [...known].every((id) => closed.has(id)),
  };
  return <CollapseContext.Provider value={value}>{children}</CollapseContext.Provider>;
}

export function useCollapsible(id: string) {
  const ctx = useContext(CollapseContext);
  const register = ctx?.register;
  useEffect(() => register?.(id), [register, id]);
  return { open: !ctx?.closed.has(id), toggle: () => ctx?.toggle(id) };
}

export function CollapseAllButton() {
  const ctx = useContext(CollapseContext);
  if (!ctx) return null;
  const Icon = ctx.allClosed ? ChevronsUpDown : ChevronsDownUp;
  return (
    <button
      type="button"
      onClick={() => ctx.setAll(ctx.allClosed)}
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-[var(--viz-ink-2)] hover:bg-black/[0.04]"
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {ctx.allClosed ? "Expand all" : "Collapse all"}
    </button>
  );
}

/** The clickable title row of a collapsible section. */
export function FoldTitle({ title, subtitle, open, toggle, panelId }: { title: string; subtitle?: string; open: boolean; toggle: () => void; panelId: string }) {
  return (
    <div className="min-w-0 flex-1">
      <h2 className="font-sans text-sm font-semibold text-[var(--viz-ink)]">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="group -ml-1 inline-flex items-center gap-1.5 rounded px-1 text-left hover:bg-black/[0.04]"
        >
          <ChevronDown
            className={cn("size-4 shrink-0 text-[var(--viz-muted)] transition-transform group-hover:text-[var(--viz-ink)]", !open && "-rotate-90")}
            aria-hidden="true"
          />
          {title}
        </button>
      </h2>
      {subtitle && <p className="mt-0.5 pl-5 text-xs text-[var(--viz-muted)]">{subtitle}</p>}
    </div>
  );
}
