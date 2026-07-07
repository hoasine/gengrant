"use client";

import { ArrowUpRight, Eye, HandCoins, Link2, Shield, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PledgeGrid } from "./PledgeGrid";
import { GENLAYER_LINKS } from "@/lib/genlayer-links";

const FLOW_STEPS = [
  {
    icon: Link2,
    title: "Verify campaign",
    body: "AI checks the public URL fits your stated cause.",
  },
  {
    icon: HandCoins,
    title: "Lock matching pool",
    body: "Patron sends GEN only after verification passes.",
  },
  {
    icon: Eye,
    title: "Community contributes",
    body: "Donors add GEN — every deposit visible on-chain.",
  },
  {
    icon: Zap,
    title: "Release match",
    body: "Community pool + patron match go to beneficiary.",
  },
] as const;

const SAFEGUARDS = [
  "Match capped by locked pledge pool",
  "URL verification — not subjective stories",
  "Named beneficiary wallet on release",
  "Full audit trail on GenLayer",
] as const;

export function HomeHub({
  onCreate,
  onBrowse,
}: {
  onCreate: () => void;
  onBrowse: () => void;
}) {
  return (
    <div className="space-y-16 md:space-y-20">
      <section className="grid lg:grid-cols-[1.05fr_0.95fr] gap-6 lg:gap-10 items-stretch">
        <div className="grant-card-light rounded-2xl p-8 md:p-10 lg:p-12 flex flex-col justify-center">
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground font-semibold">
            Transparent matching pledges
          </p>
          <h1 className="mt-4 text-4xl sm:text-5xl lg:text-[3.1rem] font-display leading-[1.1]">
            <span className="block text-[#1a1d24]">Match community giving.</span>
            <span className="block text-[#c9a227]">Verified on-chain.</span>
          </h1>
          <p className="mt-6 text-base md:text-lg text-muted-foreground leading-relaxed">
            Patrons lock GEN to multiply donations toward a verified public campaign.
            Communities contribute openly; matches release to a named beneficiary — no opaque aid
            decisions.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              onClick={onCreate}
              size="lg"
              className="grant-gold-gradient text-ink font-semibold rounded-full px-6 hover:opacity-90 border-0"
            >
              <HandCoins className="w-4 h-4" />
              Create pledge
            </Button>
            <Button
              onClick={onBrowse}
              size="lg"
              variant="outline"
              className="rounded-full border-foreground/20"
            >
              <Zap className="w-4 h-4" />
              Browse pledges
            </Button>
          </div>
        </div>

        <div className="grant-card-dark rounded-2xl p-8 md:p-10 flex flex-col">
          <p className="text-[10px] uppercase tracking-[0.25em] text-white/40 font-semibold">
            The flow
          </p>
          <ol className="mt-6 space-y-0 flex-1">
            {FLOW_STEPS.map(({ icon: Icon, title, body }, index) => (
              <li key={title} className="relative flex gap-4 pb-8 last:pb-0">
                {index < FLOW_STEPS.length - 1 && (
                  <span
                    className="absolute left-[1.125rem] top-10 bottom-0 w-px bg-white/10"
                    aria-hidden
                  />
                )}
                <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" strokeWidth={1.5} />
                </span>
                <div className="pt-0.5 min-w-0">
                  <p className="font-display text-lg text-white leading-snug">{title}</p>
                  <p className="mt-1 text-sm text-white/55 leading-relaxed">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card/60 p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-primary">
              <Shield className="h-4 w-4" strokeWidth={1.5} />
              <p className="text-[10px] uppercase tracking-[0.25em] font-semibold">Safeguards</p>
            </div>
            <h2 className="mt-2 font-display text-2xl md:text-3xl">Built for transparency</h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Rule-based matching with AI screening the campaign page once — not individual aid
              requests.
            </p>
          </div>
          <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm text-muted-foreground md:max-w-md">
            {SAFEGUARDS.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="text-primary shrink-0">·</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <a
          href={GENLAYER_LINKS.docs}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 mt-6 text-sm font-medium text-primary hover:underline"
        >
          GenLayer docs
          <ArrowUpRight className="w-4 h-4" />
        </a>
      </section>

      <section className="border-t border-border pt-12 md:pt-14">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl md:text-3xl">Active pledges</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Contribute GEN or release a match to the beneficiary
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="rounded-full shrink-0 self-start sm:self-auto"
            onClick={onBrowse}
          >
            View all pledges
          </Button>
        </div>
        <PledgeGrid compact hideHeader />
      </section>
    </div>
  );
}
