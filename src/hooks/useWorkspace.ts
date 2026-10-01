import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchWorkspace, type Workspace } from "@/lib/kovi-api";

export const WORKSPACE_KEY = ["workspace"] as const;

export function useWorkspace() {
  return useQuery<Workspace>({
    queryKey: WORKSPACE_KEY,
    queryFn: fetchWorkspace,
    staleTime: 10_000,
  });
}

export function useWorkspaceMutation<TArgs, TResult>(fn: (args: TArgs) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: WORKSPACE_KEY });
    },
  });
}

export function useInvalidateWorkspace() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: WORKSPACE_KEY });
}
