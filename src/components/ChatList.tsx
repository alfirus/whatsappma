import { useAccountStore } from '@/stores/accountStore'
import { useChatStore } from '@/stores/chatStore'
import { useMessageStore } from '@/stores/messageStore'
import { ScrollArea } from '@/components/ui/scroll-area'

export function ChatList() {
  const activeAccountId = useAccountStore((s) => s.activeAccountId)
  const chatsByAccount = useChatStore((s) => s.chatsByAccount)
  const selectedChatJid = useChatStore((s) => s.selectedChatJid)
  const selectChat = useChatStore((s) => s.selectChat)
  const setMessages = useMessageStore((s) => s.setMessages)

  const activeChats = activeAccountId ? chatsByAccount[activeAccountId] || [] : []

  const handleSelectChat = async (jid: string) => {
    selectChat(jid)
    if (activeAccountId) {
      const messages = await window.whatsapp.messages.list(activeAccountId, jid)
      setMessages(jid, messages)
    }
  }

  if (!activeAccountId) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        Select an account to view chats
      </div>
    )
  }

  if (activeChats.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        No chats yet. Wait for messages to arrive.
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col border-r">
      <div className="border-b p-4">
        <h2 className="font-semibold">Chats</h2>
      </div>
      <ScrollArea className="flex-1">
        <div className="space-y-0.5 p-2">
          {activeChats.map((chat) => (
            <button
              key={chat.jid}
              onClick={() => handleSelectChat(chat.jid)}
              className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent ${
                selectedChatJid === chat.jid ? 'bg-accent' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium">
                  {chat.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="flex items-center justify-between">
                    <span className="truncate font-medium">{chat.name}</span>
                    {chat.lastMessage && (
                      <span className="text-xs text-muted-foreground">
                        {new Date(chat.lastMessage.timestamp * 1000).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="truncate text-xs text-muted-foreground">
                      {chat.lastMessage
                        ? `${chat.lastMessage.fromMe ? 'You: ' : ''}${chat.lastMessage.text}`
                        : 'No messages yet'}
                    </span>
                    {chat.unreadCount > 0 && (
                      <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
                        {chat.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}
