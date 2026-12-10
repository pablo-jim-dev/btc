import { describe, expect, it } from 'vitest'
import { EnvError, parsePublicEnv } from './envSchema'

const valid = {
  VITE_API_URL: 'https://api.example.com/api/v1',
  VITE_PUBLIC_URL: 'https://app.example.com',
}

describe('parsePublicEnv', () => {
  it('returns the validated urls', () => {
    expect(parsePublicEnv(valid)).toEqual({
      apiUrl: 'https://api.example.com/api/v1',
      publicUrl: 'https://app.example.com',
      isPinata3DEnabled: true,
    })
  })

  it('turns the 3D piñata off with VITE_PINATA_3D=off (rollback without code changes)', () => {
    expect(parsePublicEnv({ ...valid, VITE_PINATA_3D: 'off' }).isPinata3DEnabled).toBe(false)
    expect(parsePublicEnv({ ...valid, VITE_PINATA_3D: 'on' }).isPinata3DEnabled).toBe(true)
    expect(parsePublicEnv({ ...valid, VITE_PINATA_3D: '' }).isPinata3DEnabled).toBe(true)
  })

  it.each(['OFF', 'Off', ' off ', 'off\n'])(
    'accepts %j as off (typed by hand in the Render dashboard on event day)',
    (value) => {
      expect(parsePublicEnv({ ...valid, VITE_PINATA_3D: value }).isPinata3DEnabled).toBe(false)
    },
  )

  it('rejects a typo in VITE_PINATA_3D instead of silently keeping the 3D', () => {
    expect(() => parsePublicEnv({ ...valid, VITE_PINATA_3D: 'false' })).toThrow('VITE_PINATA_3D')
  })

  it('strips trailing slashes', () => {
    const env = parsePublicEnv({
      VITE_API_URL: 'http://localhost:3000/api/v1/',
      VITE_PUBLIC_URL: 'http://localhost:5173/',
    })

    expect(env).toMatchObject({
      apiUrl: 'http://localhost:3000/api/v1',
      publicUrl: 'http://localhost:5173',
    })
  })

  it('returns a frozen object', () => {
    expect(Object.isFrozen(parsePublicEnv(valid))).toBe(true)
  })

  it.each(['VITE_API_URL', 'VITE_PUBLIC_URL'])('fails when %s is missing', (name) => {
    expect(() => parsePublicEnv({ ...valid, [name]: undefined })).toThrow(name)
  })

  it.each(['not a url', 'ftp://example.com/api/v1', 'javascript:alert(1)', ''])(
    'rejects %j as api url',
    (url) => {
      expect(() => parsePublicEnv({ ...valid, VITE_API_URL: url })).toThrow(EnvError)
    },
  )

  it('requires the api url to end in /api/v1', () => {
    expect(() => parsePublicEnv({ ...valid, VITE_API_URL: 'https://api.example.com' })).toThrow(
      '/api/v1',
    )
  })

  it.each(['VITE_ADMIN_PASSWORD', 'VITE_JWT_SECRET', 'VITE_API_TOKEN', 'VITE_API_KEY'])(
    'rejects the secret-looking variable %s without echoing its value',
    (name) => {
      const parse = () => parsePublicEnv({ ...valid, [name]: 'super-secret-value' })

      expect(parse).toThrow(name)
      expect(parse).not.toThrow('super-secret-value')
    },
  )
})
