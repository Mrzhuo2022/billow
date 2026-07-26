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

type OptimisticContext = { previous: Subscription[] | undefined };

/**
 * 更新订阅（乐观更新：本地缓存立即生效，失败时回滚）
 */
export function useUpdateSubscription(): UseMutationResult<Subscription, Error, UpdateMutationVariables, OptimisticContext> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input, reminderRuleId }) => {
      const adapter = getStorageAdapter();
      return adapter.update(id, input, { reminderRuleId });
    },
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: SUBSCRIPTIONS_QUERY_KEY });
      const previous = queryClient.getQueryData<Subscription[]>(SUBSCRIPTIONS_QUERY_KEY);
      if (previous) {
        // UpdateSubscriptionInput allows explicit nulls (clear the field) while
        // Subscription models cleared fields as undefined — normalize here.
        const patch = Object.fromEntries(
          Object.entries(input).map(([key, value]) => [key, value ?? undefined]),
        ) as Partial<Subscription>;
        queryClient.setQueryData<Subscription[]>(
          SUBSCRIPTIONS_QUERY_KEY,
          previous.map((subscription) =>
            subscription.id === id ? { ...subscription, ...patch } : subscription,
          ),
        );
      }
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(SUBSCRIPTIONS_QUERY_KEY, context.previous);
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: SUBSCRIPTIONS_QUERY_KEY });
    },
  });
}

/**
 * 删除订阅（乐观更新：立即从列表移除，失败时回滚）
 */
export function useDeleteSubscription(): UseMutationResult<void, Error, { id: string }, OptimisticContext> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }) => {
      const adapter = getStorageAdapter();
      return adapter.delete(id);
    },
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: SUBSCRIPTIONS_QUERY_KEY });
      const previous = queryClient.getQueryData<Subscription[]>(SUBSCRIPTIONS_QUERY_KEY);
      if (previous) {
        queryClient.setQueryData<Subscription[]>(
          SUBSCRIPTIONS_QUERY_KEY,
          previous.filter((subscription) => subscription.id !== id),
        );
      }
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(SUBSCRIPTIONS_QUERY_KEY, context.previous);
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: SUBSCRIPTIONS_QUERY_KEY });
    },
  });
}
