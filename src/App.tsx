import { useEffect } from 'react'
import { AccountSidebar } from '@/components/AccountSidebar'
import { TabBar } from '@/components/TabBar'
import { MessageView } from '@/components/MessageView'
import { useWhatsAppEvents } from '@/hooks/useWhatsApp'
import { useAccountStore } from '@/stores/accountStore'
import { useChatStore } from '@/stores/chatStore'

function App() {
  const { loadInitialData } = useWhatsAppEvents()
  const accounts = useAccountStore((s) => s.accounts)

  useEffect(() => {
    loadInitialData()
  }, [])

  useEffect(() => {
    if (accounts.length > 0 && !useAccountStore.getState().activeAccountId) {
      useAccountStore.getState().setActiveAccount(accounts[0].id)
      window.whatsapp.chats.list(accounts[0].id).then((chats) => {
        useChatStore.getState().setChats(accounts[0].id, chats)
      })
    }
  }, [accounts])

  return (
    <div className="flex h-screen bg-background">
      <AccountSidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TabBar />
        <div className="flex-1 overflow-hidden">
          <MessageView />
        </div>
      </div>
    </div>
  )
}

export default App
