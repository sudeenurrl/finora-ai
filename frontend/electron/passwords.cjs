const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto')

const SALT_LENGTH = 16
const KEY_LENGTH = 64
const SCRYPT_N = 32_768
const SCRYPT_R = 8
const SCRYPT_P = 1
const SCRYPT_MAX_MEMORY = 64 * 1024 * 1024
const MAX_PASSWORD_LENGTH = 1024

function validatePassword(password, { requireMinimumLength }) {
  if (
    typeof password !== 'string' ||
    password.length > MAX_PASSWORD_LENGTH ||
    Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_LENGTH * 4
  ) {
    throw new TypeError('Password must be a string of at most 1024 characters.')
  }
  if (requireMinimumLength && password.length < 12) {
    throw new TypeError('Password must be at least 12 characters.')
  }
}

function deriveKey(password, salt, parameters) {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, parameters.keyLength, {
      N: parameters.n,
      r: parameters.r,
      p: parameters.p,
      maxmem: SCRYPT_MAX_MEMORY,
    }, (error, key) => {
      if (error) {
        reject(error)
        return
      }
      resolve(key)
    })
  })
}

async function hashPassword(password) {
  validatePassword(password, { requireMinimumLength: true })
  const salt = randomBytes(SALT_LENGTH)
  const parameters = {
    algorithm: 'scrypt',
    n: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    keyLength: KEY_LENGTH,
  }
  const hash = await deriveKey(password, salt, parameters)

  return {
    salt: salt.toString('hex'),
    hash: hash.toString('hex'),
    parameters,
  }
}

async function verifyPassword(password, credential) {
  validatePassword(password, { requireMinimumLength: false })
  if (
    !credential ||
    credential.algorithm !== 'scrypt' ||
    credential.n !== SCRYPT_N ||
    credential.r !== SCRYPT_R ||
    credential.p !== SCRYPT_P ||
    credential.keyLength !== KEY_LENGTH ||
    typeof credential.salt !== 'string' ||
    typeof credential.hash !== 'string'
  ) {
    throw new Error('Stored password hash parameters are invalid.')
  }

  const salt = Buffer.from(credential.salt, 'hex')
  const expectedHash = Buffer.from(credential.hash, 'hex')
  if (
    salt.length !== SALT_LENGTH ||
    salt.toString('hex') !== credential.salt ||
    expectedHash.length !== KEY_LENGTH ||
    expectedHash.toString('hex') !== credential.hash
  ) {
    throw new Error('Stored password hash is invalid.')
  }

  const actualHash = await deriveKey(password, salt, {
    n: credential.n,
    r: credential.r,
    p: credential.p,
    keyLength: credential.keyLength,
  })
  return timingSafeEqual(actualHash, expectedHash)
}

module.exports = { hashPassword, verifyPassword }
