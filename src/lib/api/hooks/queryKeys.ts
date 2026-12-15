import type { PageParams, ParticipantsParams, RunsParams } from '../schemas/admin'

export const queryKeys = {
  publicStats: ['public', 'stats'] as const,
  public: ['public'] as const,
  admin: {
    all: ['admin'] as const,
    stats: ['admin', 'stats'] as const,
    draw: ['admin', 'draw'] as const,
    rehearsal: ['admin', 'rehearsal'] as const,
    allowlist: (params: PageParams) => ['admin', 'allowlist', params] as const,
    prizes: (params: PageParams) => ['admin', 'prizes', params] as const,
    participantsAll: ['admin', 'participants'] as const,
    participants: (params: ParticipantsParams) => ['admin', 'participants', params] as const,
    runs: (params: RunsParams) => ['admin', 'runs', params] as const,
  },
} as const
