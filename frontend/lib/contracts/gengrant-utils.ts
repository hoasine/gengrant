import type { PledgeView } from "./GenGrant";
import { isTechnicalNoise } from "./tx-error";

export const GEN_DECIMALS = 18;

export function weiToGen(wei: number | bigint): string {
  const n = typeof wei === "bigint" ? Number(wei) : wei;
  if (!n || n === 0) return "0";
  const gen = n / 10 ** GEN_DECIMALS;
  return gen >= 1 ? gen.toFixed(4).replace(/\.?0+$/, "") : gen.toFixed(6);
}

export function genToWei(gen: number): bigint {
  return BigInt(Math.floor(gen * 10 ** GEN_DECIMALS));
}

export type PledgeErrorInfo = {
  title: string;
  description: string;
  suggestion?: string;
};

const CATEGORY_MISMATCH_PATTERNS = [
  "category mismatch",
  "does not match",
  "patron purpose",
  "unrelated to the purpose",
  "wrong category",
  "clearly unrelated",
  "not a fundraising",
  "news article",
  "no donation mechanism",
];

const CAMPAIGN_INVALID_PATTERNS = [
  "not a fundraising",
  "no donation mechanism",
  "no campaign appeal",
  "news article reporting",
  "does not constitute a public fundraiser",
];

export function parsePledgeError(message: string): PledgeErrorInfo {
  const lower = message.toLowerCase();

  if (isTechnicalNoise(message)) {
    return {
      title: "Verification failed",
      description: "Could not read the on-chain error message.",
      suggestion: "Open GenLayer Studio → Transactions for the full AI rejection reason.",
    };
  }

  if (CATEGORY_MISMATCH_PATTERNS.some((p) => lower.includes(p))) {
    const detail = message.length > 40 ? message : undefined;
    return {
      title: "Category doesn't match campaign",
      description:
        detail ??
        "The campaign page topic does not match the category and purpose you selected.",
      suggestion:
        "Open the URL in your browser, check what the fundraiser is actually for, then pick the matching category (e.g. Education for school/children funds, Health for medical pages) or rewrite Purpose to match the page.",
    };
  }

  if (CAMPAIGN_INVALID_PATTERNS.some((p) => lower.includes(p))) {
    return {
      title: "Not a valid campaign page",
      description: message.length > 280 ? `${message.slice(0, 277)}…` : message,
      suggestion:
        "Use a direct fundraiser or nonprofit donation page — not a news article, press release, or announcement about a fund launch.",
    };
  }

  if (lower.includes("campaign url failed") || lower.includes("failed ai verification")) {
    return {
      title: "Campaign could not be verified",
      description: message.length > 280 ? `${message.slice(0, 277)}…` : message,
      suggestion: "Use a public fundraiser, nonprofit, or official relief page that loads in a normal browser.",
    };
  }

  if (lower.includes("webpage_load_failed") || lower.includes("404")) {
    return {
      title: "Page could not be loaded",
      description: "The campaign URL could not be crawled.",
      suggestion: "Open the link in your browser first. If it works there, try again.",
    };
  }

  if (lower.includes("no community contributions")) {
    return {
      title: "Nothing to release",
      description: "No community GEN in the pool yet.",
      suggestion: "Contribute first, then release match.",
    };
  }

  if (lower === "idle" || lower.includes("transaction status is not")) {
    return {
      title: "Still processing",
      description: "Validators are still confirming your transaction.",
      suggestion: "Wait a moment and check GenLayer Studio — do not resubmit yet.",
    };
  }

  return {
    title: "Transaction failed",
    description: message.length > 280 ? `${message.slice(0, 277)}…` : message,
  };
}

export function formatPledgeError(message: string): string {
  const info = parsePledgeError(message);
  return info.suggestion ? `${info.description} ${info.suggestion}` : info.description;
}

export const PLEDGE_STATUS_LABELS: Record<string, string> = {
  PENDING_FUND: "Awaiting funding",
  ACTIVE: "Active",
  PAUSED: "Paused",
  DEPLETED: "Fully matched",
};

export function pledgeStatusColor(status: string): string {
  switch (status) {
    case "ACTIVE":
      return "bg-emerald-500/15 text-emerald-800 border-emerald-500/30";
    case "PENDING_FUND":
      return "bg-sky-500/15 text-sky-800 border-sky-500/30";
    case "DEPLETED":
      return "bg-amber-500/15 text-amber-800 border-amber-500/30";
    default:
      return "bg-stone-500/15 text-stone-600 border-stone-400/30";
  }
}

/** How much GEN would be released if match triggered now */
export function projectedRelease(pledge: PledgeView): {
  community: number;
  match: number;
  total: number;
} {
  const community = pledge.community_pool;
  const match = Math.min(
    Math.floor((community * pledge.match_ratio_percent) / 100),
    pledge.pledge_remaining
  );
  return { community, match, total: community + match };
}

export const PURPOSE_PRESETS = [
  { value: "relief", label: "Disaster / relief campaign", hint: "Official or documented relief fundraiser" },
  { value: "education", label: "Education fundraiser", hint: "School, scholarship, library campaign" },
  { value: "health", label: "Health / hospital campaign", hint: "Public medical fundraiser page" },
  { value: "community", label: "Community project", hint: "Neighborhood improvement, mutual aid drive" },
  { value: "custom", label: "Custom", hint: "Write your own purpose" },
] as const;

export type { PledgeView };
