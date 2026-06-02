/// <reference types="vite/client" />

interface Window {
  whatsapp: {
    accounts: {
      list: () => Promise<import('../electron/main/ipc-types').AccountInfo[]>
      add: (name: string) => Promise<string>
      remove: (id: string) => Promise<void>
      status: (id: string) => Promise<import('../electron/main/ipc-types').AccountInfo | null>
    }
    chats: {
      list: (accountId: string) => Promise<import('../electron/main/ipc-types').ChatInfo[]>
    }
    messages: {
      list: (accountId: string, jid: string) => Promise<import('../electron/main/ipc-types').MessageInfo[]>
      send: (accountId: string, jid: string, text: string) => Promise<void>
    }
    onAccountsUpdate: (callback: (accounts: import('../electron/main/ipc-types').AccountInfo[]) => void) => () => void
    onQR: (callback: (qr: import('../electron/main/ipc-types').QRData) => void) => () => void
    onMessage: (callback: (data: { accountId: string; message: import('../electron/main/ipc-types').MessageInfo }) => void) => () => void
  }
}
