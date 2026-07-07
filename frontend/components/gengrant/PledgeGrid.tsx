"use client";

import { useState } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { usePledgesList } from "@/lib/hooks/useGenGrant";
import type { PledgeView } from "@/lib/hooks/useGenGrant";
import {
  pledgeStatusColor,
  PLEDGE_STATUS_LABELS,
  projectedRelease,
  weiToGen,
} from "@/lib/contracts/gengrant-utils";
import { cn } from "@/lib/utils";
import { PledgeDetailDialog } from "./PledgeDetailDialog";

export function PledgeGrid({ compact, hideHeader }: { compact?: boolean; hideHeader?: boolean }) {
  const { pledges, isLoading } = usePledgesList();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const list = [...pledges].reverse();
  const selected = list.find((p) => p.id === selectedId) ?? null;

  const openDetail = (pledge: PledgeView) => setSelectedId(pledge.id);

  return (
    <section className="space-y-6 w-full">
      {!hideHeader && (
        <div>
          <h2 className="font-display text-2xl md:text-3xl">
            {compact ? "Active pledges" : "Browse matching pledges"}
          </h2>
          {!compact && (
            <p className="text-sm text-muted-foreground mt-1">
              Click a pledge to view details, contribute, or release match
            </p>
          )}
          {compact && list.length > 0 && (
            <p className="text-sm text-muted-foreground mt-1">
              Click a card to view full details and contribute
            </p>
          )}
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground py-8 text-center">Loading…</p>
      ) : list.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-border py-14 px-8 text-center">
          <p className="font-display text-xl text-muted-foreground">No pledges yet</p>
          <p className="text-sm text-muted-foreground mt-2">Create the first matching pledge.</p>
        </div>
      ) : (
        <div className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))]">
          {list.map((pledge) => {
            const proj = projectedRelease(pledge);

            return (
              <button
                key={pledge.id}
                type="button"
                onClick={() => openDetail(pledge)}
                className="grant-card-light rounded-xl overflow-hidden flex flex-col text-left transition-all hover:shadow-md hover:border-primary/30 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="p-5 flex-1 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-xl leading-snug">{pledge.name}</h3>
                    <span
                      className={cn(
                        "shrink-0 text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded border",
                        pledgeStatusColor(pledge.status)
                      )}
                    >
                      {PLEDGE_STATUS_LABELS[pledge.status] ?? pledge.status}
                    </span>
                  </div>

                  <p className="text-sm text-muted-foreground line-clamp-2">{pledge.purpose}</p>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-muted/60 px-3 py-2">
                      <p className="text-muted-foreground">Match left</p>
                      <p className="font-display text-lg">{weiToGen(pledge.pledge_remaining)}</p>
                    </div>
                    <div className="rounded-lg bg-muted/60 px-3 py-2">
                      <p className="text-muted-foreground">Community pool</p>
                      <p className="font-display text-lg">{weiToGen(pledge.community_pool)}</p>
                    </div>
                  </div>

                  {pledge.community_pool > 0 && (
                    <p className="text-xs text-primary font-medium">
                      ~{weiToGen(proj.total)} GEN ready to release
                    </p>
                  )}

                  {pledge.ai_summary && (
                    <p className="text-[10px] text-muted-foreground border-l-2 border-primary pl-2 line-clamp-2 italic">
                      {pledge.ai_summary}
                    </p>
                  )}
                </div>

                <div className="px-5 py-4 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 text-primary font-medium">
                    View details
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                  <span
                    className="inline-flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <a
                      href={pledge.campaign_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-primary inline-flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      Campaign
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <PledgeDetailDialog
        pledge={selected}
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      />
    </section>
  );
}
