import type { PageParams, ParticipantsParams } from '../schemas/admin'

export const queryKeys = {
  publicStats: ['public', 'stats'] as const,
  latestDraw: ['public', 'draw'] as const,
  public: ['public'] as const,
  admin: {
    all: ['admin'] as const,
    stats: ['admin', 'stats'] as const,
    draw: ['admin', 'draw'] as const,
    allowlist: (params: PageParams) => ['admin', 'allowlist', params] as const,
    participants: (params: ParticipantsParams) => ['admin', 'participants', params] as const,
  },
} as const
