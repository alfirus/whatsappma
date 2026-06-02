import { create } from 'zustand'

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

interface MessageStore {
  messagesByChat: Record<string, MessageInfo[]>
  setMessages: (chatJid: string, messages: MessageInfo[]) => void
  addMessage: (chatJid: string, message: MessageInfo) => void
}

export const useMessageStore = create<MessageStore>((set) => ({
  messagesByChat: {},
  setMessages: (chatJid, messages) =>
    set((state) => ({
      messagesByChat: { ...state.messagesByChat, [chatJid]: messages },
    })),
  addMessage: (chatJid, message) =>
    set((state) => {
      const existing = state.messagesByChat[chatJid] || []
      const exists = existing.some((m) => m.key.id === message.key.id)
      if (exists) return state
      return {
        messagesByChat: {
          ...state.messagesByChat,
          [chatJid]: [...existing, message],
        },
      }
    }),
}))
