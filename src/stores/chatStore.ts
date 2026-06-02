import { create } from 'zustand'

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

export interface OpenChat {
  jid: string
  name: string
  accountId: string
}

interface ChatStore {
  chatsByAccount: Record<string, ChatInfo[]>
  openChats: OpenChat[]
  activeChatJid: string | null
  setChats: (accountId: string, chats: ChatInfo[]) => void
  openChat: (accountId: string, jid: string, name: string) => void
  closeChat: (jid: string) => void
  setActiveChat: (jid: string | null) => void
  closeAllChats: () => void
}

export const useChatStore = create<ChatStore>((set) => ({
  chatsByAccount: {},
  openChats: [],
  activeChatJid: null,

  setChats: (accountId, chats) =>
    set((state) => ({
      chatsByAccount: { ...state.chatsByAccount, [accountId]: chats },
    })),

  openChat: (accountId, jid, name) =>
    set((state) => {
      const alreadyOpen = state.openChats.some((c) => c.jid === jid && c.accountId === accountId)
      if (alreadyOpen) return { activeChatJid: jid }
      return {
        openChats: [...state.openChats, { jid, name, accountId }],
        activeChatJid: jid,
      }
    }),

  closeChat: (jid) =>
    set((state) => {
      const filtered = state.openChats.filter((c) => c.jid !== jid)
      let newActive = state.activeChatJid
      if (state.activeChatJid === jid) {
        newActive = filtered.length > 0 ? filtered[filtered.length - 1].jid : null
      }
      return { openChats: filtered, activeChatJid: newActive }
    }),

  setActiveChat: (jid) => set({ activeChatJid: jid }),

  closeAllChats: () => set({ openChats: [], activeChatJid: null }),
}))
