import type { AdminDraw } from '@/lib/api/schemas/admin'
import { DataTable, type Column } from './DataTable'

type Winner = AdminDraw['winners'][number]

const COLUMNS: ReadonlyArray<Column<Winner>> = [
  { header: 'Puesto', cell: (winner) => winner.position },
  { header: 'Nombre', cell: (winner) => `${winner.name} ${winner.lastname}` },
  { header: 'Correo', cell: (winner) => winner.email },
  { header: 'Golpes', cell: (winner) => winner.score },
  {
    header: 'Premio',
    cell: ({ prize }) =>
      [prize.hotel, prize.descripcion].filter(Boolean).join(' · ') || `Premio ${prize.rank}`,
  },
]

export const WinnersTable = ({ winners }: { winners: Winner[] }) => (
  <DataTable
    label='Ganadores'
    columns={COLUMNS}
    rows={winners}
    rowKey={(winner) => winner.participantId}
  />
)
