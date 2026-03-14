"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from "@tanstack/react-query";

import type {
  CreateSubscriptionInput,
  Subscription,
  UpdateSubscriptionInput,
} from "@/lib/subscriptions/types";

import { getStorageAdapter } from "@/lib/storage/storage-adapter";
import { SUBSCRIPTIONS_QUERY_KEY } from "@/lib/subscriptions/constants";

/**
 * 获取所有订阅
 * 自动根据登录状态使用本地存储或云端API
 */
export function useSubscriptions(): UseQueryResult<Subscription[], Error> {
  return useQuery({
    queryKey: SUBSCRIPTIONS_QUERY_KEY,
    queryFn: async ({ signal }) => {
      const adapter = getStorageAdapter();
      return adapter.getAll(signal);
    },
  });
}

/**
 * 创建订阅
 */
export function useCreateSubscription(): UseMutationResult<Subscription, Error, CreateSubscriptionInput> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateSubscriptionInput) => {
      const adapter = getStorageAdapter();
      return adapter.create(input);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SUBSCRIPTIONS_QUERY_KEY });
    },
  });
}

type UpdateMutationVariables = {
  id: string;
  input: UpdateSubscriptionInput;
  reminderRuleId?: string | null;
};

/**
 * 更新订阅
 */
export function useUpdateSubscription(): UseMutationResult<Subscription, Error, UpdateMutationVariables> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input, reminderRuleId }) => {
      const adapter = getStorageAdapter();
      return adapter.update(id, input, { reminderRuleId });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SUBSCRIPTIONS_QUERY_KEY });
    },
  });
}

/**
 * 删除订阅
 */
export function useDeleteSubscription(): UseMutationResult<void, Error, { id: string }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }) => {
      const adapter = getStorageAdapter();
      return adapter.delete(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SUBSCRIPTIONS_QUERY_KEY });
    },
  });
}
