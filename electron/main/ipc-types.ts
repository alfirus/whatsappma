export interface AccountInfo {
  id: string
  name: string
  phone?: string
  status: 'connecting' | 'connected' | 'disconnected' | 'error'
}

export interface ChatInfo {
  jid: string
  name: string
  unreadCount: number
  lastMessage?: {
    text: string
    timestamp: number
    fromMe: boolean
  }
}

export interface MessageInfo {
  key: {
    id: string
    remoteJid: string
    fromMe: boolean
  }
  message: {
    text?: string
    image?: boolean
    video?: boolean
    document?: boolean
  }
  timestamp: number
  pushName?: string
}

export interface QRData {
  accountId: string
  qr: string
}
