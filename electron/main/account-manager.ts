import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { readFile, writeFile, rm } from 'node:fs/promises'
import path from 'node:path'
import makeWASocket, {
  type WASocket,
  type Chat,
  type MessageUpsertType,
  DisconnectReason,
  useMultiFileAuthState,
  Browsers,
  fetchLatestBaileysVersion,
} from '@whiskeysockets/baileys'
import type { AccountInfo, ChatInfo, MessageInfo, QRData } from './ipc-types'

interface LocalMessage {
  key: { id: string; remoteJid: string; fromMe: boolean }
  message: { conversation?: string; imageMessage?: any; videoMessage?: any; documentMessage?: any }
  messageTimestamp: number | { low: number; high: number; unsigned: boolean }
  pushName?: string
}

interface Account {
  id: string
  name: string
  socket: WASocket | null
  status: AccountInfo['status']
  chats: Map<string, ChatInfo>
  messages: Map<string, LocalMessage[]>
  phone?: string
}

export class AccountManager {
  private accounts: Map<string, Account> = new Map()
  private accountsDir: string
  private qrCallbacks: Map<string, (qr: QRData) => void> = new Map()
  private messageCallbacks: Map<string, (accountId: string, msg: MessageInfo) => void> = new Map()
  private updateCallbacks: Array<(accounts: AccountInfo[]) => void> = []

  constructor(accountsDir: string) {
    this.accountsDir = accountsDir
  }

  async initialize() {
    if (!existsSync(this.accountsDir)) {
      mkdirSync(this.accountsDir, { recursive: true })
      return
    }

    const entries = readdirSync(this.accountsDir, { withFileTypes: true })
    const accountDirs = entries.filter(e => e.isDirectory()).map(e => e.name)

    for (const id of accountDirs) {
      await this.connectAccount(id)
    }
  }

  private getAccountDir(id: string): string {
    return path.join(this.accountsDir, id)
  }

  onQR(accountId: string, callback: (qr: QRData) => void) {
    this.qrCallbacks.set(accountId, callback)
  }

  onMessage(callback: (accountId: string, msg: MessageInfo) => void) {
    this.messageCallbacks.set('global', callback as any)
  }

  onUpdate(callback: (accounts: AccountInfo[]) => void) {
    this.updateCallbacks.push(callback)
  }

  private notifyUpdate() {
    const list = this.listAccounts()
    this.updateCallbacks.forEach(cb => cb(list))
  }

  listAccounts(): AccountInfo[] {
    return Array.from(this.accounts.entries()).map(([id, acc]) => ({
      id,
      name: acc.name,
      phone: acc.phone,
      status: acc.status,
    }))
  }

  async addAccount(name: string): Promise<string> {
    const id = `wa_${Date.now()}`
    const accountDir = this.getAccountDir(id)
    mkdirSync(accountDir, { recursive: true })

    const account: Account = {
      id,
      name,
      socket: null,
      status: 'connecting',
      chats: new Map(),
      messages: new Map(),
    }

    this.accounts.set(id, account)
    this.notifyUpdate()
    this.connectSocket(id)

    return id
  }

  private async connectAccount(id: string): Promise<void> {
    const accountDir = this.getAccountDir(id)

    let name = id
    let phone: string | undefined
    const metaPath = path.join(accountDir, 'meta.json')
    if (existsSync(metaPath)) {
      try {
        const meta = JSON.parse(await readFile(metaPath, 'utf-8'))
        name = meta.name || id
        phone = meta.phone
      } catch {}
    }

    const account: Account = {
      id,
      name,
      socket: null,
      status: 'connecting',
      chats: new Map(),
      messages: new Map(),
      phone,
    }

    this.accounts.set(id, account)
    this.connectSocket(id)
  }

  async removeAccount(id: string): Promise<void> {
    const account = this.accounts.get(id)
    if (account?.socket) {
      account.socket.end(undefined)
    }
    this.accounts.delete(id)

    const accountDir = this.getAccountDir(id)
    if (existsSync(accountDir)) {
      await rm(accountDir, { recursive: true, force: true })
    }
    this.notifyUpdate()
  }

  async disconnectAll(): Promise<void> {
    for (const [, account] of this.accounts) {
      if (account.socket) {
        account.socket.end(undefined)
        account.socket = null
      }
    }
  }

  async getConnectionStatus(id: string): Promise<AccountInfo | null> {
    const account = this.accounts.get(id)
    if (!account) return null
    return { id: account.id, name: account.name, phone: account.phone, status: account.status }
  }

  async sendMessage(id: string, jid: string, text: string): Promise<void> {
    const account = this.accounts.get(id)
    if (!account?.socket) throw new Error('Account not connected')
    await account.socket.sendMessage(jid, { text })
  }

  async getChats(id: string): Promise<ChatInfo[]> {
    const account = this.accounts.get(id)
    if (!account) return []
    return Array.from(account.chats.values())
  }

  async getMessages(id: string, jid: string): Promise<MessageInfo[]> {
    const account = this.accounts.get(id)
    if (!account) return []

    const msgs = account.messages.get(jid)
    if (!msgs) return []

    return msgs.map(msg => ({
      key: {
        id: msg.key.id,
        remoteJid: msg.key.remoteJid,
        fromMe: msg.key.fromMe,
      },
      message: {
        text: msg.message?.conversation || undefined,
        image: !!msg.message?.imageMessage,
        video: !!msg.message?.videoMessage,
        document: !!msg.message?.documentMessage,
      },
      timestamp: typeof msg.messageTimestamp === 'number' ? msg.messageTimestamp : (msg.messageTimestamp?.low || 0),
      pushName: msg.pushName,
    }))
  }

  private async connectSocket(id: string) {
    const account = this.accounts.get(id)
    if (!account) return

    const accountDir = this.getAccountDir(id)
    const { state, saveCreds } = await useMultiFileAuthState(accountDir)

    const { version } = await fetchLatestBaileysVersion()

    account.socket = makeWASocket({
      version,
      browser: Browsers.windows('WhatsApp MA'),
      auth: state,
      logger: undefined,
      printQRInTerminal: false,
      shouldIgnoreJid: () => false,
      getMessage: async () => undefined,
    })

    account.socket.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
      if (qr) {
        this.qrCallbacks.get(id)?.({ accountId: id, qr })
        return
      }

      if (connection === 'open') {
        account.status = 'connected'
        account.phone = account.socket?.user?.id?.split(':')[0] || ''

        const metaPath = path.join(accountDir, 'meta.json')
        await writeFile(metaPath, JSON.stringify({ name: account.name, phone: account.phone }, null, 2))
        this.notifyUpdate()
      }

      if (connection === 'close') {
        const statusCode = (lastDisconnect?.error as any)?.output?.statusCode
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut
        account.status = 'disconnected'
        this.notifyUpdate()

        if (shouldReconnect) {
          setTimeout(() => this.connectSocket(id), 5000)
        }
      }
    })

    account.socket.ev.on('chats.upsert', (chats: Chat[]) => {
      for (const chat of chats) {
        const chatInfo: ChatInfo = {
          jid: chat.id,
          name: chat.name || chat.id.split('@')[0],
          unreadCount: chat.unreadCount || 0,
          lastMessage: chat.lastMessage?.message?.conversation
            ? {
                text: chat.lastMessage.message.conversation,
                timestamp: chat.lastMessage.messageTimestamp as number || 0,
                fromMe: chat.lastMessage.key.fromMe || false,
              }
            : undefined,
        }
        account.chats.set(chat.id, chatInfo)
      }
      this.notifyUpdate()
    })

    account.socket.ev.on('chats.update', (updates: Partial<Chat>[]) => {
      for (const update of updates) {
        const existing = account.chats.get(update.id!)
        if (existing) {
          if (update.name !== undefined) existing.name = update.name
          if (update.unreadCount !== undefined) existing.unreadCount = update.unreadCount
          if (update.lastMessage?.message?.conversation) {
            existing.lastMessage = {
              text: update.lastMessage.message.conversation,
              timestamp: update.lastMessage.messageTimestamp as number || 0,
              fromMe: update.lastMessage.key.fromMe || false,
            }
          }
          account.chats.set(update.id!, existing)
        }
      }
      this.notifyUpdate()
    })

    account.socket.ev.on('messages.upsert', ({ messages, type }: { messages: any[]; type: MessageUpsertType }) => {
      for (const msg of messages) {
        const jid = msg.key.remoteJid!
        const localMsg: LocalMessage = {
          key: {
            id: msg.key.id!,
            remoteJid: jid,
            fromMe: msg.key.fromMe || false,
          },
          message: msg.message || {},
          messageTimestamp: msg.messageTimestamp || 0,
          pushName: msg.pushName,
        }

        if (!account.messages.has(jid)) {
          account.messages.set(jid, [])
        }
        account.messages.get(jid)!.push(localMsg)

        const messageInfo: MessageInfo = {
          key: {
            id: msg.key.id!,
            remoteJid: jid,
            fromMe: msg.key.fromMe || false,
          },
          message: {
            text: msg.message?.conversation || undefined,
            image: !!msg.message?.imageMessage,
            video: !!msg.message?.videoMessage,
            document: !!msg.message?.documentMessage,
          },
          timestamp: (msg.messageTimestamp as number) || 0,
          pushName: msg.pushName,
        }
        this.messageCallbacks.get('global')?.(id, messageInfo)
      }
    })

    account.socket.ev.on('creds.update', saveCreds)

    account.socket.ev.on('messages.update', (updates: any[]) => {
      for (const { key, update } of updates) {
        const jid = key.remoteJid!
        const msgs = account.messages.get(jid)
        if (msgs) {
          const idx = msgs.findIndex(m => m.key.id === key.id)
          if (idx >= 0) {
            msgs[idx] = { ...msgs[idx], ...update }
          }
        }
      }
    })
  }
}
