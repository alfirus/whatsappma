import { useState } from 'react'
import { useAccountStore } from '@/stores/accountStore'
import { useChatStore } from '@/stores/chatStore'
import { ScrollArea } from '@/components/ui/scroll-area'
import { X, Plus, MessageSquare } from 'lucide-react'

export function TabBar() {
  const activeAccountId = useAccountStore((s) => s.activeAccountId)
  const openChats = useChatStore((s) => s.openChats)
  const activeChatJid = useChatStore((s) => s.activeChatJid)
  const setActiveChat = useChatStore((s) => s.setActiveChat)
  const closeChat = useChatStore((s) => s.closeChat)

  if (!activeAccountId) return null

  return (
    <div className="relative flex h-12 shrink-0 items-center border-b bg-white">
      <ScrollArea className="flex-1">
        <div className="flex h-full items-center gap-1 px-2">
          {openChats.length === 0 && (
            <div className="flex h-full items-center px-3 text-sm text-muted-foreground">
              <MessageSquare className="mr-2 h-4 w-4" />
              No chats open. Click + to start a conversation.
            </div>
          )}
          {openChats.map((chat) => (
            <div
              key={chat.jid}
              onClick={() => setActiveChat(chat.jid)}
              className={`group flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium transition-all ${
                activeChatJid === chat.jid
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span className="max-w-32 truncate">{chat.name}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  closeChat(chat.jid)
                }}
                className={`ml-1 flex h-5 w-5 items-center justify-center rounded-full transition-all ${
                  activeChatJid === chat.jid
                    ? 'hover:bg-primary-foreground/20'
                    : 'opacity-0 hover:bg-destructive/10 group-hover:opacity-100'
                }`}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </ScrollArea>
      <ChatSelectorTrigger />
    </div>
  )
}

function ChatSelectorTrigger() {
  const activeAccountId = useAccountStore((s) => s.activeAccountId)
  const chatsByAccount = useChatStore((s) => s.chatsByAccount)
  const openChat = useChatStore((s) => s.openChat)
  const openChats = useChatStore((s) => s.openChats)
  const [isOpen, setIsOpen] = useState(false)

  if (!activeAccountId) return null

  const chats = chatsByAccount[activeAccountId] || []
  const openJids = openChats.filter((c) => c.accountId === activeAccountId).map((c) => c.jid)
  const available = chats.filter((c) => !openJids.includes(c.jid))

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow-md"
        title="Open chat"
      >
        <Plus className="h-4 w-4" />
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-2 top-12 z-50 max-h-96 w-80 overflow-hidden rounded-xl border bg-white shadow-xl">
            <div className="border-b px-4 py-3">
              <h3 className="font-semibold text-foreground">Open a chat</h3>
              <p className="text-xs text-muted-foreground">Select a conversation to open</p>
            </div>
            <ScrollArea className="max-h-80">
              {available.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <MessageSquare className="mb-2 h-8 w-8 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">
                    {chats.length === 0 ? 'No chats available yet' : 'All chats are already open'}
                  </p>
                </div>
              ) : (
                <div className="p-2">
                  {available.map((chat) => (
                    <button
                      key={chat.jid}
                      onClick={() => {
                        openChat(activeAccountId, chat.jid, chat.name)
                        setIsOpen(false)
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-accent"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                        {chat.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <div className="truncate text-sm font-medium text-foreground">{chat.name}</div>
                        {chat.lastMessage && (
                          <div className="truncate text-xs text-muted-foreground">
                            {chat.lastMessage.fromMe ? 'You: ' : ''}{chat.lastMessage.text}
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </>
      )}
    </>
  )
}
