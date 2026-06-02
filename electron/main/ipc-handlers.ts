import { ipcMain } from 'electron'
import type { BrowserWindow } from 'electron'
import type { AccountManager } from './account-manager'
import type { AccountInfo, ChatInfo, MessageInfo, QRData } from './ipc-types'

let qrListenerId = 0

export function registerIpcHandlers(
  accountManager: AccountManager,
  getWin: () => BrowserWindow | null,
) {
  accountManager.onUpdate((accounts: AccountInfo[]) => {
    getWin()?.webContents.send('accounts:update', accounts)
  })

  accountManager.onMessage((accountId: string, msg: MessageInfo) => {
    getWin()?.webContents.send('message:new', { accountId, message: msg })
  })

  ipcMain.handle('accounts:list', () => {
    return accountManager.listAccounts()
  })

  ipcMain.handle('accounts:add', async (_event, name: string) => {
    const id = await accountManager.addAccount(name)

    const listenerId = ++qrListenerId

    return new Promise<string>((resolve, reject) => {
      const timeout = setTimeout(() => {
        accountManager.onQR(id, () => {})
        reject(new Error('QR timeout'))
      }, 60000)

      accountManager.onQR(id, (qrData: QRData) => {
        getWin()?.webContents.send('accounts:qr', qrData)
      })

      const checkConnected = setInterval(async () => {
        const status = await accountManager.getConnectionStatus(id)
        if (status?.status === 'connected') {
          clearInterval(checkConnected)
          clearTimeout(timeout)
          resolve(id)
        }
      }, 1000)

      resolve(id)
    })
  })

  ipcMain.handle('accounts:remove', async (_event, id: string) => {
    await accountManager.removeAccount(id)
  })

  ipcMain.handle('accounts:status', async (_event, id: string) => {
    return accountManager.getConnectionStatus(id)
  })

  ipcMain.handle('chats:list', async (_event, id: string) => {
    return accountManager.getChats(id)
  })

  ipcMain.handle('messages:list', async (_event, id: string, jid: string) => {
    return accountManager.getMessages(id, jid)
  })

  ipcMain.handle('message:send', async (_event, id: string, jid: string, text: string) => {
    await accountManager.sendMessage(id, jid, text)
  })
}
