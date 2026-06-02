import { useState } from 'react'
import { useAccountStore } from '@/stores/accountStore'
import { useChatStore } from '@/stores/chatStore'
import { useQRStore } from '@/stores/qrStore'
import { useQRCode } from '@/hooks/useQRCode'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Plus, X, Users, UserPlus, QrCode } from 'lucide-react'

const statusColors: Record<string, string> = {
  connected: 'bg-green-500',
  connecting: 'bg-yellow-500',
  disconnected: 'bg-gray-400',
  error: 'bg-red-500',
}

const statusLabels: Record<string, string> = {
  connected: 'Online',
  connecting: 'Connecting...',
  disconnected: 'Offline',
  error: 'Error',
}

export function AccountSidebar() {
  const accounts = useAccountStore((s) => s.accounts)
  const activeAccountId = useAccountStore((s) => s.activeAccountId)
  const setActiveAccount = useAccountStore((s) => s.setActiveAccount)
  const removeAccount = useAccountStore((s) => s.removeAccount)
  const closeAllChats = useChatStore((s) => s.closeAllChats)
  const setChats = useChatStore((s) => s.setChats)
  const { qrData, showQR, setShowQR } = useQRStore()
  const qrImage = useQRCode(qrData?.qr || '')
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [accountName, setAccountName] = useState('')
  const [isAdding, setIsAdding] = useState(false)

  const handleAddAccount = async () => {
    if (!accountName.trim()) return
    setIsAdding(true)
    try {
      await window.whatsapp.accounts.add(accountName.trim())
    } catch (err) {
      console.error('Failed to add account', err)
    }
    setIsAdding(false)
    setAccountName('')
    setAddDialogOpen(false)
  }

  const handleRemoveAccount = async (id: string) => {
    await window.whatsapp.accounts.remove(id)
    removeAccount(id)
    if (activeAccountId === id) {
      setActiveAccount(null)
      closeAllChats()
    }
  }

  const handleSelectAccount = async (id: string) => {
    closeAllChats()
    setActiveAccount(id)
    const chats = await window.whatsapp.chats.list(id)
    setChats(id, chats)
  }

  return (
    <div className="flex h-full w-64 flex-col border-r bg-white">
      <div className="flex items-center justify-between border-b bg-gradient-to-r from-primary to-primary/90 px-4 py-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary-foreground" />
          <h1 className="text-sm font-bold text-primary-foreground">WhatsApp MA</h1>
        </div>
        <Badge variant="outline" className="border-primary-foreground/30 bg-primary-foreground/10 text-xs text-primary-foreground">
          {accounts.length}
        </Badge>
      </div>

      <div className="border-b p-3">
        <Button
          variant="secondary"
          size="sm"
          className="w-full gap-2 bg-primary text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow-md"
          onClick={() => setAddDialogOpen(true)}
        >
          <UserPlus className="h-4 w-4" />
          Add Account
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-1 p-2">
          {accounts.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="mb-3 h-12 w-12 text-muted-foreground/30" />
              <p className="text-sm font-medium text-muted-foreground">No accounts yet</p>
              <p className="mt-1 text-xs text-muted-foreground/70">Add your first account to get started</p>
            </div>
          )}
          {accounts.map((account) => (
            <button
              key={account.id}
              onClick={() => handleSelectAccount(account.id)}
              className={`group w-full rounded-xl px-3 py-3 text-left transition-all ${
                activeAccountId === account.id
                  ? 'bg-primary/10 shadow-sm'
                  : 'hover:bg-accent'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  activeAccountId === account.id ? 'bg-primary/20' : 'bg-secondary'
                }`}>
                  <span className="text-sm font-semibold text-foreground">
                    {account.name.charAt(0).toUpperCase()}
                  </span>
                  <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${statusColors[account.status]}`} />
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="truncate text-sm font-semibold text-foreground">{account.name}</div>
                  <div className="text-xs text-muted-foreground">{statusLabels[account.status]}</div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRemoveAccount(account.id)
                  }}
                  className="shrink-0 rounded-full p-1 text-muted-foreground opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </button>
          ))}
        </div>
      </ScrollArea>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Add WhatsApp Account
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <Input
            placeholder="Enter account name"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddAccount()}
            className="rounded-xl"
          />
          <Button
            onClick={handleAddAccount}
            disabled={isAdding}
            className="w-full gap-2 bg-primary hover:bg-primary/90"
          >
            {isAdding ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                Connecting...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Add Account
              </>
            )}
          </Button>
        </div>
      </Dialog>

      <Dialog open={showQR} onOpenChange={setShowQR}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5" />
            Scan QR Code
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 pt-4">
          {qrImage ? (
            <div className="rounded-2xl border-2 border-primary/20 bg-white p-4 shadow-lg">
              <img src={qrImage} alt="QR Code" className="h-64 w-64" />
            </div>
          ) : (
            <div className="flex h-64 w-64 items-center justify-center rounded-2xl border-2 border-dashed border-muted bg-muted/30">
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <span className="text-sm">Loading QR...</span>
              </div>
            </div>
          )}
          <div className="text-center">
            <p className="text-sm font-medium text-foreground">Open WhatsApp on your phone</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Go to Settings → Linked Devices → Link a Device
            </p>
          </div>
          <Button variant="outline" onClick={() => setShowQR(false)} className="w-full">
            Cancel
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
