import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { TransactionStatus } from "genlayer-js/types";
import {
  extractTxErrorMessage,
  isFailureResultName,
  isPendingResultName,
  isSuccessResultName,
} from "./tx-error";

export type PledgeView = {
  id: string;
  creator: string;
  name: string;
  purpose: string;
  campaign_url: string;
  beneficiary: string;
  pledge_remaining: number;
  max_match_total: number;
  community_pool: number;
  match_ratio_percent: number;
  total_matched: number;
  total_released: number;
  ai_summary: string;
  status: string;
};

/** AI txs: resolve on first terminal state (fast fail), then FINALIZED on success. */
const AI_TX_WAIT = {
  retries: 90,
  interval: 2000,
  status: TransactionStatus.ACCEPTED,
};
const FAST_TX_WAIT = {
  retries: 40,
  interval: 2000,
  status: TransactionStatus.ACCEPTED,
};

function normalizeReadValue(value: unknown): unknown {
  if (value instanceof Map) {
    const obj: Record<string, unknown> = {};
    for (const [key, entry] of value.entries()) {
      obj[String(key)] = normalizeReadValue(entry);
    }
    return obj;
  }
  if (typeof value === "bigint") {
    const n = Number(value);
    return Number.isSafeInteger(n) ? n : value.toString();
  }
  if (Array.isArray(value)) {
    return value.map(normalizeReadValue);
  }
  return value;
}

function normalizeReadResult<T>(raw: unknown): T {
  return normalizeReadValue(raw) as T;
}

export class GenGrantClient {
  private contractAddress: `0x${string}`;
  private client: ReturnType<typeof createClient>;

  constructor(contractAddress: string, account?: string | null, endpoint?: string) {
    this.contractAddress = contractAddress as `0x${string}`;
    const config: Record<string, unknown> = { chain: studionet };
    if (account) config.account = account as `0x${string}`;
    if (endpoint) config.endpoint = endpoint;
    this.client = createClient(config as Parameters<typeof createClient>[0]);
  }

  updateAccount(address: string, endpoint?: string) {
    const config: Record<string, unknown> = {
      chain: studionet,
      account: address as `0x${string}`,
    };
    if (endpoint) config.endpoint = endpoint;
    this.client = createClient(config as Parameters<typeof createClient>[0]);
  }

  private async waitForWrite(
    hash: Awaited<ReturnType<typeof this.client.writeContract>>,
    options: {
      retries: number;
      interval: number;
      status?: TransactionStatus;
      requireFinalized?: boolean;
    } = AI_TX_WAIT
  ) {
    const targetStatus = options.requireFinalized
      ? TransactionStatus.FINALIZED
      : (options.status ?? TransactionStatus.ACCEPTED);

    const receipt = await this.client.waitForTransactionReceipt({
      hash,
      status: targetStatus,
      retries: options.retries,
      interval: options.interval,
      fullTransaction: true,
    } as Parameters<typeof this.client.waitForTransactionReceipt>[0] & {
      fullTransaction?: boolean;
    });

    const statusName = String(
      (receipt as { statusName?: string }).statusName ?? ""
    ).toUpperCase();
    const resultName = (receipt as { resultName?: string }).resultName;

    if (statusName.includes("CANCEL") || statusName.includes("TIMEOUT")) {
      throw new Error(`Transaction ${statusName.toLowerCase().replace(/_/g, " ")}.`);
    }

    // ACCEPTED can still be IDLE while validators finish — not a user-facing error
    if (!isPendingResultName(resultName) && !isSuccessResultName(resultName)) {
      let errMsg = extractTxErrorMessage(receipt);

      if (!errMsg || errMsg.includes("UserWarning")) {
        try {
          const fullTx = await this.client.getTransaction({ hash });
          errMsg = extractTxErrorMessage(fullTx) ?? errMsg;
        } catch {
          // keep prior message
        }
      }

      if (errMsg) throw new Error(errMsg);
    }

    if (isFailureResultName(resultName)) {
      const errMsg = extractTxErrorMessage(receipt);
      throw new Error(
        errMsg ?? `Transaction failed (${String(resultName)}). Check GenLayer Studio for details.`
      );
    }

    return receipt;
  }

  async initPledge(
    name: string,
    purpose: string,
    campaignUrl: string,
    beneficiary: string,
    matchRatioPercent: number
  ): Promise<string> {
    const before = await this.listPledgeIds();
    const hash = await this.client.writeContract({
      address: this.contractAddress,
      functionName: "init_pledge",
      args: [name, purpose, campaignUrl, beneficiary, matchRatioPercent],
      value: 0n,
    });
    await this.waitForWrite(hash, { ...AI_TX_WAIT, requireFinalized: true });
    const ids = await this.waitForNewId(before.length, () => this.listPledgeIds());
    return ids[ids.length - 1]!;
  }

  async fundPledge(pledgeId: string, pledgeWei: bigint) {
    const hash = await this.client.writeContract({
      address: this.contractAddress,
      functionName: "fund_pledge",
      args: [pledgeId],
      value: pledgeWei,
    });
    return this.waitForWrite(hash, { ...FAST_TX_WAIT, requireFinalized: true });
  }

  async cancelPledge(pledgeId: string) {
    const hash = await this.client.writeContract({
      address: this.contractAddress,
      functionName: "cancel_pledge",
      args: [pledgeId],
      value: 0n,
    });
    return this.waitForWrite(hash, FAST_TX_WAIT);
  }

  /** @deprecated Use initPledge + fundPledge */
  async createPledge(
    name: string,
    purpose: string,
    campaignUrl: string,
    beneficiary: string,
    matchRatioPercent: number,
    pledgeWei: bigint
  ) {
    const before = await this.listPledgeIds();
    const hash = await this.client.writeContract({
      address: this.contractAddress,
      functionName: "init_pledge",
      args: [name, purpose, campaignUrl, beneficiary, matchRatioPercent],
      value: 0n,
    });
    await this.waitForWrite(hash, { ...AI_TX_WAIT, requireFinalized: true });
    const ids = await this.waitForNewId(before.length, () => this.listPledgeIds());
    const pledgeId = ids[ids.length - 1]!;
    await this.fundPledge(pledgeId, pledgeWei);
  }

  async contribute(pledgeId: string, valueWei: bigint) {
    const hash = await this.client.writeContract({
      address: this.contractAddress,
      functionName: "contribute",
      args: [pledgeId],
      value: valueWei,
    });
    return this.waitForWrite(hash, FAST_TX_WAIT);
  }

  async releaseMatch(pledgeId: string) {
    const hash = await this.client.writeContract({
      address: this.contractAddress,
      functionName: "release_match",
      args: [pledgeId],
      value: 0n,
    });
    return this.waitForWrite(hash, FAST_TX_WAIT);
  }

  private async waitForNewId(
    previousCount: number,
    fetchIds: () => Promise<string[]>,
    maxAttempts = 12
  ) {
    for (let i = 0; i < maxAttempts; i++) {
      const ids = await fetchIds();
      if (ids.length > previousCount) return ids;
      await new Promise((r) => setTimeout(r, 2000));
    }
    throw new Error(
      "Pledge created but not visible yet. Refresh Browse in a few seconds."
    );
  }

  async getPledge(pledgeId: string): Promise<PledgeView> {
    const raw = await this.client.readContract({
      address: this.contractAddress,
      functionName: "get_pledge",
      args: [pledgeId],
    });
    return normalizeReadResult<PledgeView>(raw);
  }

  async listPledgeIds(): Promise<string[]> {
    const ids = await this.client.readContract({
      address: this.contractAddress,
      functionName: "list_pledge_ids",
      args: [],
    });
    const normalized = normalizeReadValue(ids);
    return Array.isArray(normalized) ? normalized.map(String) : [];
  }

  async getConfig() {
    const raw = await this.client.readContract({
      address: this.contractAddress,
      functionName: "get_config",
      args: [],
    });
    return normalizeReadResult<{
      pledge_count: number;
      min_contribution: number;
    }>(raw);
  }
}
