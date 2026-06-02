import { create } from 'zustand'

export interface QRData {
  accountId: string
  qr: string
}

interface QRStore {
  qrData: QRData | null
  showQR: boolean
  setQR: (qr: QRData | null) => void
  setShowQR: (show: boolean) => void
}

export const useQRStore = create<QRStore>((set) => ({
  qrData: null,
  showQR: false,
  setQR: (qr) => set({ qrData: qr }),
  setShowQR: (show) => set({ showQR: show }),
}))
