import { useEffect, useState } from 'react'

export function useQRCode(text: string): string | null {
  const [dataUrl, setDataUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!text) {
      setDataUrl(null)
      return
    }

    let cancelled = false

    const generate = async () => {
      const { default: QRCode } = await import('qrcode')
      if (cancelled) return

      QRCode.toString(text, { type: 'svg', margin: 2 }, (err: Error | null, svg: string) => {
        if (err || cancelled) return
        const blob = new Blob([svg], { type: 'image/svg+xml' })
        const url = URL.createObjectURL(blob)
        setDataUrl(url)
      })
    }

    generate()

    return () => {
      cancelled = true
      if (dataUrl) URL.revokeObjectURL(dataUrl)
    }
  }, [text])

  return dataUrl
}
