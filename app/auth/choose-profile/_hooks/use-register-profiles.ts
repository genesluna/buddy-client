'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AUTH_QUERY_KEYS,
  reloadSession,
  type CurrentAccount,
  type ProfileType,
} from '@/app/_entities/auth';
import { registerProfile } from '@/app/_entities/profile/mutations';

export interface RegisterProfilesVariables {
  accountId: string;
  profiles: { profileType: ProfileType; name: string }[];
}

export type RegisterProfilesResult =
  | { kind: 'done'; created: ProfileType[]; existing: ProfileType[] }
  | {
      kind: 'failed';
      created: ProfileType[];
      existing: ProfileType[];
      failed: ProfileType;
      error: Error;
    }
  | { kind: 'session-ended' };

export function useRegisterProfiles() {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: 'always',
    scope: { id: 'register-profiles' },
    mutationFn: async ({
      accountId,
      profiles,
    }: RegisterProfilesVariables): Promise<RegisterProfilesResult> => {
      let account: CurrentAccount | null;
      try {
        account = await reloadSession(queryClient);
      } catch (error) {
        return {
          kind: 'failed',
          created: [],
          existing: [],
          failed: profiles[0].profileType,
          error: error as Error,
        };
      }
      if (account === null || account.accountId !== accountId) {
        return { kind: 'session-ended' };
      }

      const owned = new Set(account.profiles.map((profile) => profile.profileType));
      const existing: ProfileType[] = [];
      const created: ProfileType[] = [];
      let failure: { failed: ProfileType; error: Error } | null = null;

      for (const { profileType, name } of profiles) {
        if (owned.has(profileType)) {
          existing.push(profileType);
          continue;
        }
        try {
          await registerProfile({ accountId, name, profileType });
          created.push(profileType);
        } catch (error) {
          failure = { failed: profileType, error: error as Error };
          break;
        }
      }

      if (created.length > 0) {
        let fresh: CurrentAccount | null = null;
        try {
          fresh = await reloadSession(queryClient);
        } catch {
          fresh = null;
        }
        // A fetch cancelled because the page left resolves with the old cached account.
        const hasCreated = created.every((type) =>
          fresh?.profiles.some((profile) => profile.profileType === type)
        );
        if (!hasCreated) {
          await queryClient.invalidateQueries({
            queryKey: AUTH_QUERY_KEYS.me(),
            refetchType: 'none',
          });
        }
      }

      return failure
        ? { kind: 'failed', created, existing, ...failure }
        : { kind: 'done', created, existing };
    },
  });
}
