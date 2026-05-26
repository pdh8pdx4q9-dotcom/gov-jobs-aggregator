const crypto = require('crypto')

const refreshSessions = new Map()
const DEFAULT_REFRESH_TTL_SECONDS = 60 * 60 * 24 * 7

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

function decodeBase64Url(input) {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(normalized.length + ((4 - normalized.length % 4) % 4), '=')
  return Buffer.from(padded, 'base64').toString('utf8')
}

function signJwt(payload, secret, expiresInSeconds = 60 * 60 * 8) {
  if (!secret) throw new Error('JWT secret is required')

  const header = { alg: 'HS256', typ: 'JWT' }
  const now = Math.floor(Date.now() / 1000)
  const body = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  }
  const encodedHeader = base64Url(JSON.stringify(header))
  const encodedBody = base64Url(JSON.stringify(body))
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${encodedHeader}.${encodedBody}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

  return `${encodedHeader}.${encodedBody}.${signature}`
}

function verifyJwt(token, secret) {
  if (!secret || !token) return null

  const parts = token.split('.')
  if (parts.length !== 3) return null

  const [encodedHeader, encodedBody, signature] = parts
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${encodedHeader}.${encodedBody}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

  const expectedBuffer = Buffer.from(expected)
  const signatureBuffer = Buffer.from(signature)
  if (expectedBuffer.length !== signatureBuffer.length) return null
  if (!crypto.timingSafeEqual(expectedBuffer, signatureBuffer)) return null

  try {
    const payload = JSON.parse(decodeBase64Url(encodedBody))
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}

function requireAdminAuth(req, res, next) {
  const header = req.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  const payload = verifyJwt(token, process.env.JWT_SECRET)

  if (!payload || payload.role !== 'admin') {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  req.admin = payload
  return next()
}

function createRefreshSession(subject, ttlSeconds = DEFAULT_REFRESH_TTL_SECONDS) {
  const refreshToken = crypto.randomBytes(32).toString('base64url')
  const tokenHash = hashToken(refreshToken)
  const now = Math.floor(Date.now() / 1000)

  refreshSessions.set(tokenHash, {
    sub: subject,
    exp: now + ttlSeconds,
  })

  return refreshToken
}

function rotateRefreshSession(refreshToken, ttlSeconds = DEFAULT_REFRESH_TTL_SECONDS) {
  const session = consumeRefreshSession(refreshToken)
  if (!session) return null
  return {
    sub: session.sub,
    refreshToken: createRefreshSession(session.sub, ttlSeconds),
  }
}

function revokeRefreshSession(refreshToken) {
  if (!refreshToken) return false
  return refreshSessions.delete(hashToken(refreshToken))
}

function clearRefreshSessions() {
  refreshSessions.clear()
}

function consumeRefreshSession(refreshToken) {
  if (!refreshToken) return null

  const tokenHash = hashToken(refreshToken)
  const session = refreshSessions.get(tokenHash)
  refreshSessions.delete(tokenHash)

  if (!session || session.exp <= Math.floor(Date.now() / 1000)) return null
  return session
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

module.exports = {
  signJwt,
  verifyJwt,
  requireAdminAuth,
  createRefreshSession,
  rotateRefreshSession,
  revokeRefreshSession,
  clearRefreshSessions,
}
