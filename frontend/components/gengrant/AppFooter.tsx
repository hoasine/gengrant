"use client";

import { ExternalLink } from "lucide-react";
import { AuthorLinks } from "@/components/AuthorLinks";
import { AUTHOR } from "@/lib/site";
import { GENLAYER_LINKS } from "@/lib/genlayer-links";

const LINKS = [
  { label: "GenLayer", href: GENLAYER_LINKS.home },
  { label: "Docs", href: GENLAYER_LINKS.docs },
  { label: "Studio", href: GENLAYER_LINKS.studio },
  { label: "GitHub", href: "https://github.com/hoasine/gengrant" },
] as const;

export function AppFooter() {
  return (
    <footer className="grant-ink-bar mt-auto">
      <div className="grant-page w-full max-w-7xl mx-auto px-5 sm:px-8 py-12">
        <div className="grid md:grid-cols-3 gap-10">
          <div>
            <p className="font-display text-3xl text-white">GenGrant</p>
            <p className="mt-3 text-sm text-white/55 leading-relaxed max-w-xs">
              Transparent matching pledges on GenLayer — lock GEN, verify a campaign URL,
              match community contributions on-chain.
            </p>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-semibold mb-4">
              Resources
            </p>
            <ul className="space-y-2">
              {LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-white/65 hover:text-primary transition-colors"
                  >
                    {link.label}
                    <ExternalLink className="w-3 h-3 opacity-50" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-semibold mb-4">
              Builder
            </p>
            <p className="text-sm text-white/65">{AUTHOR.name}</p>
            <div className="mt-3">
              <AuthorLinks size="md" className="[&_a]:text-white/55 [&_a:hover]:text-primary" />
            </div>
            <p className="mt-6 text-[11px] text-white/35">
              Demo dApp — not financial or legal advice.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-white/35">
          <span>Powered by GenLayer intelligent contracts</span>
          <span>© {new Date().getFullYear()} GenGrant</span>
        </div>
      </div>
    </footer>
  );
}
