"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  GenGrantClient,
  type PledgeView,
} from "@/lib/contracts/GenGrant";
import { genToWei } from "@/lib/contracts/gengrant-utils";
import { getContractAddress, getStudioUrl, ensureGenLayerNetwork } from "@/lib/genlayer/client";
import { useWallet } from "@/lib/genlayer/WalletProvider";

export type GrantConfig = {
  pledge_count: number;
  min_contribution: number;
};

function useClient() {
  const { address } = useWallet();
  return useMemo(() => {
    const addr = getContractAddress();
    if (!addr) return null;
    return new GenGrantClient(addr, address ?? undefined, getStudioUrl());
  }, [address]);
}

export function useHasContract() {
  return Boolean(getContractAddress());
}

export function useGrantConfig() {
  const client = useClient();
  return useQuery({
    queryKey: ["gengrant", "config", getContractAddress()],
    queryFn: () => client!.getConfig() as Promise<GrantConfig>,
    enabled: !!client,
    refetchInterval: 15000,
  });
}

export function usePledgeIds() {
  const client = useClient();
  return useQuery({
    queryKey: ["gengrant", "pledgeIds", getContractAddress()],
    queryFn: () => client!.listPledgeIds(),
    enabled: !!client,
    refetchInterval: 10000,
  });
}

export function usePledgesList() {
  const client = useClient();
  const { data: pledgeIds = [], isLoading: idsLoading } = usePledgeIds();
  const pledgesQuery = useQuery({
    queryKey: ["gengrant", "pledgesList", getContractAddress(), pledgeIds.join(",")],
    queryFn: async () => Promise.all(pledgeIds.map((id) => client!.getPledge(id))),
    enabled: !!client && pledgeIds.length > 0,
    refetchInterval: 10000,
  });

  return {
    pledges: pledgesQuery.data ?? [],
    isLoading: idsLoading || pledgesQuery.isLoading,
    isError: pledgesQuery.isError,
  };
}

export function useGenGrantActions() {
  const { isConnected, address } = useWallet();
  const client = useClient();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<string | null>(null);

  const invalidate = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["gengrant"] });
  }, [queryClient]);

  const initPledge = useCallback(
    async (params: {
      name: string;
      purpose: string;
      campaignUrl: string;
      beneficiary: string;
      matchRatioPercent: number;
    }) => {
      if (!client || !isConnected) throw new Error("Connect MetaMask first");
      await ensureGenLayerNetwork();
      setPending("verify");
      try {
        const beneficiary = params.beneficiary || address!;
        const pledgeId = await client.initPledge(
          params.name,
          params.purpose,
          params.campaignUrl,
          beneficiary,
          params.matchRatioPercent
        );
        await invalidate();
        return pledgeId;
      } finally {
        setPending(null);
      }
    },
    [client, isConnected, address, invalidate]
  );

  const fundPledge = useCallback(
    async (pledgeId: string, pledgeGen: number) => {
      if (!client || !isConnected) throw new Error("Connect MetaMask first");
      await ensureGenLayerNetwork();
      setPending("fund");
      try {
        await client.fundPledge(pledgeId, genToWei(pledgeGen));
        await invalidate();
      } finally {
        setPending(null);
      }
    },
    [client, isConnected, invalidate]
  );

  const cancelPledge = useCallback(
    async (pledgeId: string) => {
      if (!client || !isConnected) throw new Error("Connect MetaMask first");
      await ensureGenLayerNetwork();
      setPending("cancel");
      try {
        await client.cancelPledge(pledgeId);
        await invalidate();
      } finally {
        setPending(null);
      }
    },
    [client, isConnected, invalidate]
  );

  const contribute = useCallback(
    async (pledgeId: string, genAmount: number) => {
      if (!client || !isConnected) throw new Error("Connect MetaMask first");
      await ensureGenLayerNetwork();
      setPending("contribute");
      try {
        await client.contribute(pledgeId, genToWei(genAmount));
        await invalidate();
      } finally {
        setPending(null);
      }
    },
    [client, isConnected, invalidate]
  );

  const releaseMatch = useCallback(
    async (pledgeId: string) => {
      if (!client || !isConnected) throw new Error("Connect MetaMask first");
      await ensureGenLayerNetwork();
      setPending("release");
      try {
        await client.releaseMatch(pledgeId);
        await invalidate();
      } finally {
        setPending(null);
      }
    },
    [client, isConnected, invalidate]
  );

  return {
    initPledge,
    fundPledge,
    cancelPledge,
    contribute,
    releaseMatch,
    pending,
    isConnected,
    invalidate,
  };
}

export type { PledgeView };
