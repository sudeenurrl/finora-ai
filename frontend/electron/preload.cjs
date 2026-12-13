const { contextBridge, ipcRenderer } = require('electron')

const CHANNELS = Object.freeze({
  register: 'finora:auth:register',
  login: 'finora:auth:login',
  getSession: 'finora:auth:get-session',
  logout: 'finora:auth:logout',
  savePersonalData: 'finora:personal:save',
  createFinancialAccount: 'finora:personal:accounts:create',
  updateFinancialAccount: 'finora:personal:accounts:update',
  deleteFinancialAccount: 'finora:personal:accounts:delete',
})

async function invoke(channel, payload) {
  const response = payload === undefined
    ? await ipcRenderer.invoke(channel)
    : await ipcRenderer.invoke(channel, payload)
  if (!response || response.ok !== true) {
    throw new Error(
      typeof response?.error === 'string'
        ? response.error
        : 'The request could not be completed.',
    )
  }
  return response.value
}

contextBridge.exposeInMainWorld('finora', Object.freeze({
  register: (input) => invoke(CHANNELS.register, input),
  login: (input) => invoke(CHANNELS.login, input),
  getSession: () => invoke(CHANNELS.getSession),
  logout: (sessionToken) => invoke(CHANNELS.logout, { sessionToken }),
  savePersonalData: (sessionToken, data) =>
    invoke(CHANNELS.savePersonalData, { sessionToken, ...data }),
  createFinancialAccount: (sessionToken, account) =>
    invoke(CHANNELS.createFinancialAccount, { sessionToken, account }),
  updateFinancialAccount: (sessionToken, accountId, account) =>
    invoke(CHANNELS.updateFinancialAccount, { sessionToken, accountId, account }),
  deleteFinancialAccount: (sessionToken, accountId) =>
    invoke(CHANNELS.deleteFinancialAccount, { sessionToken, accountId }),
}))
