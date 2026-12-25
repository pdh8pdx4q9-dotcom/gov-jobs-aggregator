require('dotenv').config({ path: require('path').resolve(__dirname, '.env') })
const { execFileSync } = require('child_process')
const path = require('path')
const { Pool } = require('pg')
const { executeMorningUpdate } = require('./scheduler')
const { hasCredentialInKeychain, readCredentialFromKeychain } = require('./keychainAuth')

const PROJECT_ROOT = path.resolve(__dirname, '..')

async function syncToHostingerIfConfigured(logger = console) {
  // Optional zero-cost SSH/Rsync or FTP upload to Hostinger public_html (never performs paid or billing actions)
  const sshHost = process.env.HOSTINGER_SSH_HOST
  const sshUser = process.env.HOSTINGER_SSH_USER
  const sshPort = process.env.HOSTINGER_SSH_PORT || '65002'
  const remoteDir = process.env.HOSTINGER_REMOTE_DIR || 'domains/xn--12clj3d7bc4c0cbcc.com/public_html/'

  if (sshHost && sshUser) {
    logger.log(`🚀 [AutoDeploy] Syncing dist/ to Hostinger SSH (${sshUser}@${sshHost}:${remoteDir})...`)
    execFileSync('rsync', [
      '-az',
      '--delete',
      '-e',
      `ssh -p ${sshPort} -o BatchMode=yes -o StrictHostKeyChecking=accept-new`,
      `${path.join(PROJECT_ROOT, 'dist')}/`,
      `${sshUser}@${sshHost}:${remoteDir}`,
    ], { cwd: PROJECT_ROOT, stdio: 'inherit' })
    return { deployed: true, method: 'hostinger_ssh_rsync' }
  }

  const ftpHost = process.env.HOSTINGER_FTP_HOST
  const ftpUser = process.env.HOSTINGER_FTP_USER
  if (ftpHost && ftpUser) {
    const ftpSecret = process.env.HOSTINGER_FTP_PASS || readCredentialFromKeychain()
    if (ftpSecret) {
      logger.log(`🚀 [AutoDeploy] Uploading dist/data/live-jobs.json to Hostinger FTP (${ftpHost})...`)
      execFileSync('curl', [
        '--silent',
        '--show-error',
        '--fail',
        '--ftp-create-dirs',
        '-T',
        path.join(PROJECT_ROOT, 'dist', 'data', 'live-jobs.json'),
        '--user',
        `${ftpUser}:${ftpSecret}`,
        `ftp://${ftpHost}/public_html/data/live-jobs.json`,
      ], { cwd: PROJECT_ROOT })
      return { deployed: true, method: 'hostinger_ftp_snapshot' }
    }
  }

  return {
    deployed: false,
    reason: 'awaiting_hostinger_hosting_target',
    keychainReady: hasCredentialInKeychain(),
  }
}

async function runDailyMacAutoUpdate() {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'gov_jobs',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASS,
  })

  try {
    // 1. Update PostgreSQL from official gov sources, archive >3m expired jobs to temp DB, export live-jobs.json
    const summary = await executeMorningUpdate({
      pool,
      trigger: 'macos_launchd_morning',
    })

    // 2. Rebuild production static bundle (dist/) with fresh live-jobs.json & .htaccess for หางานราชการ.com
    execFileSync(process.execPath, [path.join(PROJECT_ROOT, 'scripts', 'generate-sitemap.js')], {
      cwd: PROJECT_ROOT,
      stdio: 'inherit',
    })
    const npmBin = path.join(path.dirname(process.execPath), 'npm')
    execFileSync(npmBin, ['run', 'build'], {
      cwd: PROJECT_ROOT,
      stdio: 'inherit',
    })

    // 3. Sync to Hostinger if SSH/FTP host is configured
    const deployStatus = await syncToHostingerIfConfigured()

    const result = {
      finishedAt: new Date().toISOString(),
      domain: 'หางานราชการ.com (xn--12clj3d7bc4c0cbcc.com)',
      sourcesChecked: summary.sourcesChecked,
      discovered: summary.discovered,
      inserted: summary.inserted,
      updated: summary.updated,
      archivedNow: summary.archivedNow,
      totalInTempArchive: summary.totalInTempArchive,
      deployStatus,
    }
    console.log(JSON.stringify(result, null, 2))
    return result
  } finally {
    await pool.end()
  }
}

if (require.main === module) {
  runDailyMacAutoUpdate().catch((err) => {
    console.error(JSON.stringify({ status: 'failed', error: err.message }, null, 2))
    process.exitCode = 1
  })
}

module.exports = {
  runDailyMacAutoUpdate,
  syncToHostingerIfConfigured,
}
