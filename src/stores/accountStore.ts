import { create } from 'zustand'

export interface AccountInfo {
  id: string
  name: string
  phone?: string
  status: 'connecting' | 'connected' | 'disconnected' | 'error'
}

interface AccountStore {
  accounts: AccountInfo[]
  activeAccountId: string | null
  setAccounts: (accounts: AccountInfo[]) => void
  setActiveAccount: (id: string | null) => void
  addAccount: (account: AccountInfo) => void
  removeAccount: (id: string) => void
  updateAccountStatus: (id: string, status: AccountInfo['status']) => void
}

export const useAccountStore = create<AccountStore>((set) => ({
  accounts: [],
  activeAccountId: null,
  setAccounts: (accounts) => set({ accounts }),
  setActiveAccount: (id) => set({ activeAccountId: id }),
  addAccount: (account) =>
    set((state) => ({ accounts: [...state.accounts, account] })),
  removeAccount: (id) =>
    set((state) => ({
      accounts: state.accounts.filter((a) => a.id !== id),
      activeAccountId: state.activeAccountId === id ? null : state.activeAccountId,
    })),
  updateAccountStatus: (id, status) =>
    set((state) => ({
      accounts: state.accounts.map((a) =>
        a.id === id ? { ...a, status } : a
      ),
    })),
}))
