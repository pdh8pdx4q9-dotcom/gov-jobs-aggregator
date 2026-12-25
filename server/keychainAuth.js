const { execFileSync } = require('child_process')

const DEFAULT_SERVICE = 'com.hanganratchakan.hostinger'
const DEFAULT_ACCOUNT = 'siseof@gmail.com'

function storeCredentialInKeychain({
  service = DEFAULT_SERVICE,
  account = DEFAULT_ACCOUNT,
  secret,
} = {}) {
  if (!secret) throw new Error('Secret is required to store in macOS Keychain')
  execFileSync('/usr/bin/security', [
    'add-generic-password',
    '-U',
    '-s',
    service,
    '-a',
    account,
    '-l',
    'Hostinger hPanel (หางานราชการ.com)',
    '-w',
    secret,
  ], { stdio: 'ignore' })
  return { service, account, stored: true }
}

function readCredentialFromKeychain({
  service = DEFAULT_SERVICE,
  account = DEFAULT_ACCOUNT,
} = {}) {
  try {
    const out = execFileSync('/usr/bin/security', [
      'find-generic-password',
      '-s',
      service,
      '-a',
      account,
      '-w',
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    return out.trim()
  } catch {
    return null
  }
}

function hasCredentialInKeychain({
  service = DEFAULT_SERVICE,
  account = DEFAULT_ACCOUNT,
} = {}) {
  try {
    execFileSync('/usr/bin/security', [
      'find-generic-password',
      '-s',
      service,
      '-a',
      account,
    ], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

module.exports = {
  DEFAULT_ACCOUNT,
  DEFAULT_SERVICE,
  hasCredentialInKeychain,
  readCredentialFromKeychain,
  storeCredentialInKeychain,
}
