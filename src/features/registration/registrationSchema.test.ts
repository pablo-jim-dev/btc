import { describe, expect, it } from 'vitest'
import { MISSING_FIELDS, validateRegistration } from './registrationSchema'

const valid = { name: 'Ana', lastname: 'Ruiz', email: 'ana@example.com' }

describe('validateRegistration', () => {
  it('trims the names and normalizes the email like the server does', () => {
    const result = validateRegistration({
      name: '  Ana ',
      lastname: ' Ruiz',
      email: ' Ana@Example.COM ',
    })

    expect(result.data).toEqual(valid)
  })

  it('asks for the three fields and marks the empty ones', () => {
    const result = validateRegistration({ ...valid, name: '', email: '   ' })

    expect(result.errors).toEqual({ form: MISSING_FIELDS, fields: {}, missing: ['name', 'email'] })
  })

  it.each(['ana', 'ana@', 'ana@example', 'an a@example.com'])('rejects the email %s', (email) => {
    const result = validateRegistration({ ...valid, email })

    expect(result.errors?.form).toBeNull()
    expect(result.errors?.fields.email).toMatch(/correo/i)
  })

  it('accepts addresses the server accepts', () => {
    expect(validateRegistration({ ...valid, email: 'josé+btc@correo.mx' }).data).toBeDefined()
  })

  it('drops invisible characters pasted inside the email, like the server', () => {
    const result = validateRegistration({ ...valid, email: 'ana @exam​ple.com﻿' })

    expect(result.data?.email).toBe('ana@example.com')
  })

  it('limits the names to 60 characters', () => {
    const result = validateRegistration({ ...valid, lastname: 'a'.repeat(61) })

    expect(result.errors?.fields.lastname).toMatch(/60/)
  })
})
