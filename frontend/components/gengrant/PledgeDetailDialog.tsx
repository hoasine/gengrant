"use client";

import { useEffect, useState } from "react";
import { ExternalLink, HandCoins, Loader2, Plus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PledgeView } from "@/lib/hooks/useGenGrant";
import { useGenGrantActions } from "@/lib/hooks/useGenGrant";
import { useWallet } from "@/lib/genlayer/WalletProvider";
import {
  parsePledgeError,
  pledgeStatusColor,
  PLEDGE_STATUS_LABELS,
  projectedRelease,
  weiToGen,
} from "@/lib/contracts/gengrant-utils";
import { cn } from "@/lib/utils";
import { success, error as toastError } from "@/lib/utils/toast";

function shortAddr(addr: string) {
  if (addr.length < 12) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function PledgeDetailDialog({
  pledge,
  open,
  onOpenChange,
}: {
  pledge: PledgeView | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { contribute, releaseMatch, fundPledge, cancelPledge, pending, isConnected } = useGenGrantActions();
  const { address, isOnCorrectNetwork } = useWallet();
  const [amount, setAmount] = useState("5");
  const [fundAmount, setFundAmount] = useState("50");
  const [showContribute, setShowContribute] = useState(false);

  useEffect(() => {
    if (!open) {
      setShowContribute(false);
      setAmount("5");
    }
  }, [open, pledge?.id]);

  if (!pledge) return null;

  const proj = projectedRelease(pledge);
  const canRelease = pledge.status === "ACTIVE" && pledge.community_pool > 0;
  const isCreator = address?.toLowerCase() === pledge.creator.toLowerCase();
  const awaitingFund = pledge.status === "PENDING_FUND";

  const handleContribute = async () => {
    const gen = parseFloat(amount);
    if (!gen || gen <= 0) {
      toastError("Enter a valid amount");
      return;
    }
    try {
      await contribute(pledge.id, gen);
      success("Contributed!", { description: `${gen} GEN added — triggers matching on release.` });
      setShowContribute(false);
    } catch (err) {
      const info = parsePledgeError(err instanceof Error ? err.message : "Unknown error");
      toastError(info.title, {
        description: info.suggestion ? `${info.description} ${info.suggestion}` : info.description,
      });
    }
  };

  const handleFund = async () => {
    const gen = parseFloat(fundAmount);
    if (!gen || gen <= 0) {
      toastError("Enter a valid amount");
      return;
    }
    try {
      await fundPledge(pledge.id, gen);
      success("Pledge funded!", { description: `${gen} GEN locked as matching pool.` });
    } catch (err) {
      const info = parsePledgeError(err instanceof Error ? err.message : "Unknown error");
      toastError(info.title, {
        description: info.suggestion ? `${info.description} ${info.suggestion}` : info.description,
      });
    }
  };

  const handleCancel = async () => {
    try {
      await cancelPledge(pledge.id);
      success("Pledge canceled");
      onOpenChange(false);
    } catch (err) {
      toastError("Cancel failed", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    }
  };

  const handleRelease = async () => {
    try {
      await releaseMatch(pledge.id);
      success("Match released!", { description: "Community + matched GEN sent to beneficiary." });
      onOpenChange(false);
    } catch (err) {
      toastError("Release failed", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grant-card-light border-2 max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
        <div className="shrink-0 p-6 md:p-8 border-b border-border">
          <DialogHeader className="text-left space-y-3">
            <div className="flex items-start justify-between gap-3 pr-8">
              <DialogTitle className="font-display text-2xl md:text-3xl normal-case tracking-normal leading-tight">
                {pledge.name}
              </DialogTitle>
              <span
                className={cn(
                  "shrink-0 text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded border",
                  pledgeStatusColor(pledge.status)
                )}
              >
                {PLEDGE_STATUS_LABELS[pledge.status] ?? pledge.status}
              </span>
            </div>
            <DialogDescription className="text-base text-muted-foreground leading-relaxed">
              {pledge.purpose}
            </DialogDescription>
          </DialogHeader>

          <a
            href={pledge.campaign_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 mt-4 text-sm text-primary hover:underline font-medium"
          >
            View campaign page
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Match left", value: `${weiToGen(pledge.pledge_remaining)} GEN` },
              { label: "Community pool", value: `${weiToGen(pledge.community_pool)} GEN` },
              { label: "Match ratio", value: `${pledge.match_ratio_percent}%` },
              { label: "Total released", value: `${weiToGen(pledge.total_released)} GEN` },
            ].map((item) => (
              <div key={item.label} className="rounded-lg bg-muted/60 px-3 py-3">
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{item.label}</dt>
                <dd className="mt-1 font-display text-lg tabular-nums">{item.value}</dd>
              </div>
            ))}
          </dl>

          {pledge.ai_summary && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">
                AI verification
              </p>
              <p className="text-sm text-muted-foreground border-l-2 border-primary pl-3 leading-relaxed italic line-clamp-4">
                {pledge.ai_summary}
              </p>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3 text-xs text-muted-foreground">
            <div className="rounded-lg border border-border px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider">Beneficiary</span>
              <p className="mt-1 font-mono text-foreground">{shortAddr(pledge.beneficiary)}</p>
            </div>
            <div className="rounded-lg border border-border px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider">Creator</span>
              <p className="mt-1 font-mono text-foreground">{shortAddr(pledge.creator)}</p>
            </div>
          </div>
        </div>

        <div className="shrink-0 p-6 md:p-8 border-t border-border bg-muted/40">
          {awaitingFund && isCreator ? (
            <div className="rounded-xl border border-border bg-background p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Activate pledge
              </p>
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                <Input
                  id="fund-amount"
                  type="number"
                  min="0.001"
                  step="any"
                  className="flex-1"
                  placeholder="Amount (GEN)"
                  value={fundAmount}
                  onChange={(e) => setFundAmount(e.target.value)}
                />
                <Button
                  type="button"
                  disabled={!isConnected || !isOnCorrectNetwork || pending === "fund"}
                  className="grant-gold-gradient text-ink rounded-full border-0 sm:shrink-0"
                  onClick={handleFund}
                >
                  {pending === "fund" ? <Loader2 className="w-4 h-4 animate-spin" /> : <><HandCoins className="w-4 h-4" /> Lock GEN</>}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="rounded-full sm:shrink-0"
                  disabled={pending === "cancel"}
                  onClick={handleCancel}
                >
                  {pending === "cancel" ? <Loader2 className="w-4 h-4 animate-spin" /> : "Cancel"}
                </Button>
              </div>
            </div>
          ) : awaitingFund ? (
            <p className="text-sm text-muted-foreground text-center">Awaiting creator to lock GEN and activate this pledge.</p>
          ) : showContribute ? (
            <div className="rounded-xl border border-border bg-background p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Contribute GEN
              </p>
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                <Input
                  id="contrib-amount"
                  type="number"
                  min="0.001"
                  step="any"
                  className="flex-1"
                  placeholder="Amount (GEN)"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <Button
                  type="button"
                  disabled={!isConnected || !isOnCorrectNetwork || pending === "contribute"}
                  className="grant-gold-gradient text-ink rounded-full border-0 sm:shrink-0"
                  onClick={handleContribute}
                >
                  {pending === "contribute" ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send GEN"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="rounded-full sm:shrink-0"
                  onClick={() => setShowContribute(false)}
                >
                  Back
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {canRelease && (
                <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                  <p className="text-sm text-foreground flex-1">
                    <span className="font-semibold">~{weiToGen(proj.total)} GEN</span> ready to send to beneficiary
                  </p>
                  <Button
                    type="button"
                    disabled={!isConnected || !isOnCorrectNetwork || pending === "release"}
                    className="grant-gold-gradient text-ink rounded-full border-0 font-semibold sm:shrink-0"
                    onClick={handleRelease}
                  >
                    {pending === "release" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        Release match
                      </>
                    )}
                  </Button>
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                className="rounded-full w-full"
                disabled={pledge.status !== "ACTIVE"}
                onClick={() => setShowContribute(true)}
              >
                <Plus className="w-4 h-4" />
                Contribute GEN
              </Button>

              {!canRelease && pledge.status === "ACTIVE" && (
                <p className="text-xs text-muted-foreground text-center">
                  Contribute first — release unlocks after community GEN is in the pool.
                </p>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
