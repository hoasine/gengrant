"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";
import { AccountPanel } from "@/components/AccountPanel";
import { cn } from "@/lib/utils";
import type { GrantSection } from "./types";

const TABS: { id: GrantSection; label: string }[] = [
  { id: "overview", label: "Home" },
  { id: "create", label: "Create pledge" },
  { id: "browse", label: "Browse" },
];

export function AppHeader({
  section,
  onSection,
}: {
  section: GrantSection;
  onSection: (s: GrantSection) => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="grant-ink-bar relative z-50">
      <div className="grant-page w-full max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          <button
            type="button"
            onClick={() => onSection("overview")}
            className="flex items-baseline gap-2 shrink-0 text-left group"
          >
            <span className="font-display text-2xl tracking-tight text-white group-hover:grant-gold-text">
              GenGrant
            </span>
            <span className="hidden sm:inline text-[10px] uppercase tracking-[0.2em] text-white/40 font-medium">
              matching
            </span>
          </button>

          <nav className="hidden lg:flex items-center gap-1 bg-white/5 rounded-full p-1 border border-white/10">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSection(tab.id)}
                className={cn(
                  "grant-nav-pill text-xs sm:text-sm",
                  section === tab.id ? "grant-nav-pill-active" : "grant-nav-pill-idle"
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <AccountPanel />
            <button
              type="button"
              className="lg:hidden p-2 rounded-lg text-white/70 hover:bg-white/10"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="lg:hidden pb-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onSection(tab.id);
                  setMobileOpen(false);
                }}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-medium text-left",
                  section === tab.id
                    ? "grant-gold-gradient text-ink"
                    : "text-white/70 hover:bg-white/10"
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        )}
      </div>
      <div className="h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
    </header>
  );
}
