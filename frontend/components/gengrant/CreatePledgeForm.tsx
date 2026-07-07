"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, HandCoins, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useGenGrantActions } from "@/lib/hooks/useGenGrant";
import { useWallet } from "@/lib/genlayer/WalletProvider";
import { parsePledgeError, PURPOSE_PRESETS, type PledgeErrorInfo } from "@/lib/contracts/gengrant-utils";
import { success, error as toastError } from "@/lib/utils/toast";

export function CreatePledgeForm({ onSuccess }: { onSuccess?: () => void }) {
  const { initPledge, fundPledge, pending, isConnected } = useGenGrantActions();
  const { address, isOnCorrectNetwork } = useWallet();
  const [name, setName] = useState("");
  const [preset, setPreset] = useState("relief");
  const [purpose, setPurpose] = useState(
    "Match community donations to verified flood relief campaigns in our region."
  );
  const [campaignUrl, setCampaignUrl] = useState("");
  const [beneficiary, setBeneficiary] = useState("");
  const [pledgeGen, setPledgeGen] = useState("50");
  const [ratio, setRatio] = useState("100");
  const [verifiedId, setVerifiedId] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<PledgeErrorInfo | null>(null);

  const handlePreset = (value: string) => {
    setPreset(value);
    setVerifyError(null);
    const p = PURPOSE_PRESETS.find((x) => x.value === value);
    if (p && value !== "custom") {
      setPurpose(`Match 1:1 for verified ${p.label.toLowerCase()}: ${p.hint}.`);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !campaignUrl.trim()) {
      toastError("Name and campaign URL are required");
      return;
    }
    const matchRatio = parseInt(ratio, 10);
    try {
      setVerifyError(null);
      const pledgeId = await initPledge({
        name,
        purpose,
        campaignUrl: campaignUrl.trim(),
        beneficiary: beneficiary.trim() || address!,
        matchRatioPercent: matchRatio,
      });
      setVerifiedId(pledgeId);
      success("Campaign verified!", {
        description: "No GEN spent yet. Lock your matching pool in step 2.",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      const info = parsePledgeError(msg);
      setVerifyError(info);
      toastError(info.title, {
        description: info.suggestion ? `${info.description} ${info.suggestion}` : info.description,
      });
    }
  };

  const handleFund = async () => {
    const amount = parseFloat(pledgeGen);
    if (!verifiedId) return;
    if (!amount || amount <= 0) {
      toastError("Enter a valid matching pool amount");
      return;
    }
    try {
      await fundPledge(verifiedId, amount);
      success("Matching pledge is live!", {
        description: "Others can now contribute to unlock your match.",
      });
      setVerifiedId(null);
      setName("");
      setCampaignUrl("");
      onSuccess?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      const info = parsePledgeError(msg);
      toastError(info.title, {
        description: info.suggestion ? `${info.description} ${info.suggestion}` : info.description,
      });
    }
  };

  const verifying = pending === "verify";
  const funding = pending === "fund";

  return (
    <form onSubmit={handleVerify} className="grant-card-dark rounded-2xl p-6 md:p-8 lg:p-10 space-y-6 w-full">
      {verifyError && (
        <Alert className="border-destructive/50 bg-destructive/10 text-white/90 [&>svg]:text-destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-sm leading-relaxed space-y-2">
            <p className="font-semibold text-white">{verifyError.title}</p>
            <p className="text-white/75">{verifyError.description}</p>
            {verifyError.suggestion && (
              <p className="text-white/60 text-xs border-l-2 border-destructive/60 pl-3">
                {verifyError.suggestion}
              </p>
            )}
          </AlertDescription>
        </Alert>
      )}

      {verifiedId && (
        <Alert className="border-emerald-500/40 bg-emerald-500/10 text-white/90 [&>svg]:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription className="text-sm leading-relaxed text-white/80">
            Step 1 done — campaign verified. Lock GEN below to activate pledge{" "}
            <code className="text-xs opacity-80">{verifiedId}</code>.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-white/70">Pledge name</Label>
          <Input
            className="grant-input-dark"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Flood relief match 2026"
            required
            disabled={!!verifiedId}
          />
        </div>
        <div className="space-y-2">
          <Label className="text-white/70">Cause category</Label>
          <select
            className="grant-input-dark w-full rounded-md px-3 py-2 text-sm"
            value={preset}
            onChange={(e) => handlePreset(e.target.value)}
            disabled={!!verifiedId}
          >
            {PURPOSE_PRESETS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-white/70">Purpose (public)</Label>
        <Textarea
          className="grant-input-dark min-h-[80px]"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          required
          disabled={!!verifiedId}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-white/70">Verified campaign URL</Label>
        <Input
          className="grant-input-dark"
          type="url"
          value={campaignUrl}
          onChange={(e) => {
            setCampaignUrl(e.target.value);
            setVerifyError(null);
          }}
          placeholder="https://gofundme.com/f/..."
          required
          disabled={!!verifiedId}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-white/70">Beneficiary wallet</Label>
        <Input
          className="grant-input-dark font-mono text-xs"
          value={beneficiary}
          onChange={(e) => setBeneficiary(e.target.value)}
          placeholder={address ?? "0x… or leave blank = your wallet"}
          disabled={!!verifiedId}
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-white/70">Matching pool (GEN)</Label>
          <Input
            type="number"
            min="0.001"
            step="any"
            className="grant-input-dark"
            value={pledgeGen}
            onChange={(e) => setPledgeGen(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label className="text-white/70">Match ratio %</Label>
          <Input
            type="number"
            min="1"
            max="200"
            className="grant-input-dark"
            value={ratio}
            onChange={(e) => setRatio(e.target.value)}
            disabled={!!verifiedId}
          />
          <p className="text-[10px] text-white/40">100 = 1:1 match</p>
        </div>
      </div>

      {!verifiedId ? (
        <Button
          type="submit"
          disabled={!isConnected || !isOnCorrectNetwork || verifying}
          className="grant-gold-gradient text-ink rounded-full font-semibold border-0"
        >
          {verifying ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Step 1: Verifying (1–3 min)…</>
          ) : (
            <>Step 1: Verify campaign (no GEN)</>
          )}
        </Button>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            disabled={!isConnected || !isOnCorrectNetwork || funding}
            className="grant-gold-gradient text-ink rounded-full font-semibold border-0"
            onClick={handleFund}
          >
            {funding ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Locking GEN…</>
            ) : (
              <><HandCoins className="w-4 h-4" /> Step 2: Lock {pledgeGen || "0"} GEN</>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="rounded-full border-white/20 text-white/80"
            onClick={() => setVerifiedId(null)}
            disabled={funding}
          >
            Start over
          </Button>
        </div>
      )}
    </form>
  );
}
