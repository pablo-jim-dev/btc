import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { adminSession } from '@/lib/api/adminSession'
import { queryKeys } from '@/lib/api/hooks/queryKeys'
import { Providers } from './providers'

const renderProviders = (): QueryClient => {
  let client: QueryClient | undefined
  const Probe = () => {
    client = useQueryClient()
    return null
  }
  render(
    <Providers>
      <Probe />
    </Providers>,
  )
  return client as QueryClient
}

describe('Providers', () => {
  it('drops cached admin data when the server rejects the session', () => {
    adminSession.setToken('jwt')
    const client = renderProviders()
    client.setQueryData(queryKeys.admin.stats, { registered: 1 })
    client.setQueryData(queryKeys.publicStats, { registered: 1 })

    adminSession.clearIfCurrent('jwt')

    expect(client.getQueryData(queryKeys.admin.stats)).toBeUndefined()
    expect(client.getQueryData(queryKeys.publicStats)).toBeDefined()
  })

  it('keeps admin data while the session is open', () => {
    const client = renderProviders()
    client.setQueryData(queryKeys.admin.stats, { registered: 1 })

    adminSession.setToken('jwt')

    expect(client.getQueryData(queryKeys.admin.stats)).toBeDefined()
  })
})
