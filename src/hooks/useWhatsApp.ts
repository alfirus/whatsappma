import { useEffect } from 'react'
import { useAccountStore } from '@/stores/accountStore'
import { useChatStore } from '@/stores/chatStore'
import { useMessageStore } from '@/stores/messageStore'
import { useQRStore } from '@/stores/qrStore'

export function useWhatsAppEvents() {
  const setAccounts = useAccountStore((s) => s.setAccounts)
  const updateAccountStatus = useAccountStore((s) => s.updateAccountStatus)
  const addMessage = useMessageStore((s) => s.addMessage)
  const setQR = useQRStore((s) => s.setQR)
  const setShowQR = useQRStore((s) => s.setShowQR)

  useEffect(() => {
    const unsubAccounts = window.whatsapp.onAccountsUpdate((accounts) => {
      setAccounts(accounts)
    })

    const unsubQR = window.whatsapp.onQR((qr) => {
      setQR(qr)
      setShowQR(true)
    })

    const unsubMessage = window.whatsapp.onMessage(({ accountId, message }) => {
      addMessage(message.key.remoteJid, message)
    })

    return () => {
      unsubAccounts()
      unsubQR()
      unsubMessage()
    }
  }, [setAccounts, updateAccountStatus, addMessage, setQR, setShowQR])

  const loadInitialData = async () => {
    const accounts = await window.whatsapp.accounts.list()
    setAccounts(accounts)
  }

  return { loadInitialData }
}
