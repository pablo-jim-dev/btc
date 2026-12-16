/** Payloads de ejemplo tomados de btc-backend/docs/API.md. */
const ISO = '2026-12-14T20:00:00.000Z'

export const prize = {
  rank: 1,
  cadena: 'AIMBRIDGE',
  clasificacion: 'Intermedia',
  hotel: 'ALBOR TAPESTRY SAN MIGUEL DE ALLENDE',
  descripcion: '2 NOCHES CON DESAYUNO',
  noches: 2,
  vigencia: '2026-12-01',
}

export const startResponse = {
  attemptToken: 'a'.repeat(43),
  status: 'started',
  startedAt: ISO,
  rules: { durationSec: 40, toleranceSec: 2, windowSec: 900, scoreMax: 260 },
}

export const finishResponse = { status: 'finished', score: 87, finishedAt: ISO }

export const latestDraw = {
  draw: {
    id: 'draw-1',
    createdAt: ISO,
    rehearsal: false,
    winners: [{ position: 1, name: 'Ana', lastname: 'Ruiz', score: 87, prize }],
  },
}

export const publicStats = {
  eventSlug: 'btc-2026',
  registered: 41,
  finished: 40,
  drawAvailable: false,
}

export const loginResponse = { token: 'header.payload.signature', expiresIn: 28800 }

export const adminStats = {
  eventSlug: 'btc-2026',
  registered: 41,
  started: 1,
  finished: 40,
  allowlisted: 22,
  eligible: 20,
  prizesActive: 33,
  rehearsal: 0,
  latestDraw: { id: 'draw-1', createdAt: ISO, winnersCount: 20 },
}

export const rehearsalStatus = { participants: 0, draws: 0, available: 120, prizesActive: 55 }

export const allowedEmail = { email: 'ana@example.com', name: null, createdAt: ISO }

export const allowlistPage = { items: [allowedEmail], page: 1, pageSize: 25, total: 1 }

export const importReport = {
  mode: 'merge',
  dryRun: false,
  totalRows: 4,
  validCount: 2,
  inserted: 1,
  alreadyPresent: 1,
  removed: 0,
  invalid: [{ row: 4, value: 'mal-correo', reason: 'INVALID_EMAIL' }],
  duplicates: [{ row: 3, email: 'ana@example.com', firstRow: 2 }],
}

export const participant = {
  id: 'p-1',
  name: 'Ana',
  lastname: 'Ruiz',
  email: 'ana@example.com',
  status: 'started',
  score: null,
  startedAt: ISO,
  finishedAt: null,
  inAllowlist: false,
}

export const participantsPage = { items: [participant], page: 1, pageSize: 25, total: 1 }

export const adminDraw = {
  draw: {
    id: 'draw-1',
    createdAt: ISO,
    eligibleCount: 20,
    prizesCount: 33,
    rehearsal: false,
    winners: [
      {
        position: 1,
        participantId: 'p-1',
        name: 'Ana',
        lastname: 'Ruiz',
        email: 'ana@example.com',
        score: 87,
        prize,
      },
    ],
  },
}

export const run = {
  id: 'run-1',
  number: 1,
  status: 'executed',
  closedAt: ISO,
  archivedAt: null,
  registered: 41,
  finished: 38,
  allowlisted: 60,
  eligible: 35,
  winnersCount: 33,
  drawAt: ISO,
  deletePhrase: 'ELIMINAR 1',
}
export const archivedRun = {
  ...run,
  id: 'run-2',
  number: 2,
  status: 'archived',
  archivedAt: ISO,
  deletePhrase: 'ELIMINAR 2',
}
export const runsPage = { items: [run], page: 1, pageSize: 100, total: 1 }
export const restartResponse = { run }
export const runResponse = { run }
export const deletedRun = {
  number: 1,
  deletedParticipants: 41,
  deletedDraws: 1,
  deletedAllowlist: 60,
}

const emptyPrize = { clasificacion: null, estatus: null, noches: 2 }

export const prizesPage = {
  items: [
    {
      ...emptyPrize,
      rank: 1,
      cadena: 'Aimbridge',
      hotel: 'Albor San Miguel',
      descripcion: '2 noches',
      vigencia: '2020-01-01',
    },
    {
      ...emptyPrize,
      rank: 2,
      cadena: null,
      hotel: 'Barceló Riviera',
      descripcion: null,
      vigencia: 'Enero a Diciembre 2099',
    },
  ],
  page: 1,
  pageSize: 25,
  total: 2,
}

export const prizeImportReport = {
  mode: 'merge',
  dryRun: true,
  totalRows: 5,
  validCount: 3,
  inserted: 2,
  updated: 1,
  removed: 0,
  invalid: [{ row: 4, value: 'x', reason: 'INVALID_RANK' }],
  duplicates: [{ row: 5, rank: 1, firstRow: 2 }],
}
