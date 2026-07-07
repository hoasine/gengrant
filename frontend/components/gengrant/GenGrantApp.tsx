"use client";

import { useState } from "react";
import { ContractSetupBanner } from "@/components/ContractSetupBanner";
import { AppFooter } from "@/components/gengrant/AppFooter";
import { AppHeader } from "@/components/gengrant/AppHeader";
import { CreatePledgeForm } from "@/components/gengrant/CreatePledgeForm";
import { PledgeGrid } from "@/components/gengrant/PledgeGrid";
import { HomeHub } from "@/components/gengrant/HomeHub";
import { WrongNetworkBanner } from "@/components/gengrant/WrongNetworkBanner";
import type { GrantSection } from "@/components/gengrant/types";

const SECTION_META: Record<GrantSection, { title: string; subtitle: string }> = {
  overview: { title: "", subtitle: "" },
  create: {
    title: "Create a matching pledge",
    subtitle: "Lock GEN, point to a verified campaign URL, and match community contributions.",
  },
  browse: {
    title: "Browse pledges",
    subtitle: "Contribute GEN to unlock a patron's matching pool, then release to the beneficiary.",
  },
};

export function GenGrantApp() {
  const [section, setSection] = useState<GrantSection>("overview");
  const meta = SECTION_META[section];

  return (
    <div className="grant-shell min-h-screen flex flex-col">
      <AppHeader section={section} onSection={setSection} />

      <main className="flex-1 grant-grid-bg relative z-10 bg-[var(--parchment)]">
        <div className="grant-page w-full max-w-7xl mx-auto px-5 sm:px-8 pt-6 pb-8 md:pt-10 md:pb-12">
          <ContractSetupBanner />
          <WrongNetworkBanner />

          {section === "overview" && (
            <HomeHub onCreate={() => setSection("create")} onBrowse={() => setSection("browse")} />
          )}

          {section === "create" && (
            <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
              <header className="text-center md:text-left">
                <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground font-semibold">
                  GenGrant
                </p>
                <h1 className="mt-2 text-3xl md:text-4xl font-display text-foreground">
                  {meta.title}
                </h1>
                <p className="mt-3 text-muted-foreground leading-relaxed max-w-xl mx-auto md:mx-0">
                  {meta.subtitle}
                </p>
              </header>
              <CreatePledgeForm onSuccess={() => setSection("browse")} />
            </div>
          )}

          {section === "browse" && (
            <div className="space-y-8 animate-fade-in">
              <header className="max-w-3xl">
                <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground font-semibold">
                  GenGrant
                </p>
                <h1 className="mt-2 text-3xl md:text-4xl font-display text-foreground">
                  {meta.title}
                </h1>
                <p className="mt-2 text-muted-foreground leading-relaxed">{meta.subtitle}</p>
              </header>
              <PledgeGrid />
            </div>
          )}
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
