export const AUTH_QUERY_KEYS = {
  all: ['auth'] as const,
  me: () => [...AUTH_QUERY_KEYS.all, 'me'] as const,
} as const;

export const AUTH_MUTATION_KEYS = {
  logout: ['auth', 'logout'] as const,
} as const;
