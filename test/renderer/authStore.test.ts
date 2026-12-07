import { describe, expect, it } from 'vitest'
import { authWarning } from '@renderer/stores/authStore'

const NOW = Date.parse('2026-12-07T12:00:00Z')
const H = 60 * 60 * 1000

describe('authWarning', () => {
  it('stays quiet while the status is unknown or the login is far from expiring', () => {
    expect(authWarning(null, NOW)).toBeNull()
    expect(authWarning({ loggedIn: true }, NOW)).toBeNull()
    expect(authWarning({ loggedIn: true, expiresAt: NOW + 10 * 24 * H }, NOW)).toBeNull()
  })

  it('warns in days, then hours, then expired', () => {
    expect(authWarning({ loggedIn: true, expiresAt: NOW + 50 * H }, NOW)).toBe('Login do Claude expira em 2 dias')
    expect(authWarning({ loggedIn: true, expiresAt: NOW + 30 * H }, NOW)).toBe('Login do Claude expira em 1 dia')
    expect(authWarning({ loggedIn: true, expiresAt: NOW + 5 * H }, NOW)).toBe('Login do Claude expira em 5 h')
    expect(authWarning({ loggedIn: true, expiresAt: NOW - 1 }, NOW)).toBe('Login do Claude expirou')
  })

  it('flags a missing login', () => {
    expect(authWarning({ loggedIn: false }, NOW)).toBe('Claude sem login')
  })
})
