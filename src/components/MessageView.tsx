import { useState, useRef, useEffect } from 'react'
import { useAccountStore } from '@/stores/accountStore'
import { useChatStore } from '@/stores/chatStore'
import { useMessageStore } from '@/stores/messageStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Send, MessageSquare, User, Image, Video, FileText, Clock } from 'lucide-react'

export function MessageView() {
  const activeAccountId = useAccountStore((s) => s.activeAccountId)
  const activeChatJid = useChatStore((s) => s.activeChatJid)
  const openChats = useChatStore((s) => s.openChats)
  const messagesByChat = useMessageStore((s) => s.messagesByChat)
  const [text, setText] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const activeChat = openChats.find((c) => c.jid === activeChatJid)
  const chatName = activeChat?.name || activeChatJid?.split('@')[0] || ''
  const messages = activeChatJid ? messagesByChat[activeChatJid] || [] : []

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSend = async () => {
    if (!text.trim() || !activeAccountId || !activeChatJid) return
    try {
      await window.whatsapp.messages.send(activeAccountId, activeChatJid, text.trim())
      setText('')
    } catch (err) {
      console.error('Send failed', err)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (!activeAccountId) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-secondary/30 to-background">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
          <User className="h-10 w-10 text-primary" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-foreground">Select an account</h3>
        <p className="mt-1 text-sm text-muted-foreground">Choose an account from the sidebar to get started</p>
      </div>
    )
  }

  if (!activeChatJid) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-secondary/30 to-background">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
          <MessageSquare className="h-10 w-10 text-primary" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-foreground">Open a chat</h3>
        <p className="mt-1 text-sm text-muted-foreground">Click the + button above to start a conversation</p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col bg-gradient-to-br from-secondary/20 to-background">
      <div className="flex items-center gap-3 border-b bg-white px-4 py-3 shadow-sm">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
          {chatName.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1">
          <div className="text-sm font-semibold text-foreground">{chatName}</div>
          <div className="text-xs text-muted-foreground">
            {activeChat?.accountId ? `Account: ${activeChat.accountId}` : ''}
          </div>
        </div>
      </div>

      <ScrollArea ref={scrollRef as any} className="flex-1 px-4 py-4">
        <div className="space-y-3">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <MessageSquare className="h-8 w-8 text-primary/60" />
              </div>
              <p className="mt-4 text-sm font-medium text-foreground">No messages yet</p>
              <p className="mt-1 text-xs text-muted-foreground">Send a message to start the conversation</p>
            </div>
          )}
          {messages.map((msg) => (
            <div
              key={msg.key.id}
              className={`flex ${msg.key.fromMe ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`group max-w-[75%] rounded-2xl px-4 py-2.5 shadow-sm transition-shadow hover:shadow-md ${
                  msg.key.fromMe
                    ? 'rounded-br-sm bg-primary text-primary-foreground'
                    : 'rounded-bl-sm bg-white text-foreground'
                }`}
              >
                <div className="flex items-start gap-2">
                  <div className="flex-1">
                    <p className="text-sm leading-relaxed">
                      {msg.message.text ||
                        (msg.message.image ? (
                          <span className="flex items-center gap-1.5">
                            <Image className="h-4 w-4" />
                            Image
                          </span>
                        ) : msg.message.video ? (
                          <span className="flex items-center gap-1.5">
                            <Video className="h-4 w-4" />
                            Video
                          </span>
                        ) : msg.message.document ? (
                          <span className="flex items-center gap-1.5">
                            <FileText className="h-4 w-4" />
                            Document
                          </span>
                        ) : '')}
                    </p>
                  </div>
                </div>
                <div className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                  msg.key.fromMe ? 'text-primary-foreground/70' : 'text-muted-foreground'
                }`}>
                  <Clock className="h-2.5 w-2.5" />
                  {new Date(msg.timestamp * 1000).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      <div className="border-t bg-white p-4 shadow-lg">
        <div className="flex gap-2">
          <Input
            placeholder="Type a message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 rounded-full border-2 border-secondary bg-secondary/50 px-4 py-2 text-sm focus:border-primary focus:bg-white"
          />
          <Button
            onClick={handleSend}
            disabled={!text.trim()}
            size="icon"
            className="h-10 w-10 shrink-0 rounded-full bg-primary shadow-md transition-all hover:bg-primary/90 hover:shadow-lg disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
