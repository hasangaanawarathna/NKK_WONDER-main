import { useRef, useState } from 'react'
import { Copy, Download, Share2 } from 'lucide-react'
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react'
import { hotelConfig } from './config'
import type { Language, Translation } from './i18n'

type Props = { language: Language; t: Translation }

function saveBlob(blob: Blob, filename: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

export default function QrShare({ language, t }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [copied, setCopied] = useState(false)
  const label = language === 'ja' ? hotelConfig.event.titleJa : hotelConfig.event.titleEn
  const downloadPng = () => {
    const data = canvasRef.current?.toDataURL('image/png')
    if (!data) return
    const link = document.createElement('a')
    link.href = data
    link.download = 'nkk-wonder-invitation-qr.png'
    link.click()
  }
  const downloadSvg = () => {
    if (!svgRef.current) return
    const markup = new XMLSerializer().serializeToString(svgRef.current)
    saveBlob(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }), 'nkk-wonder-invitation-qr.svg')
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(hotelConfig.siteUrl)
      setCopied(true); window.setTimeout(() => setCopied(false), 2200)
    } catch { window.prompt('Copy this link', hotelConfig.siteUrl) }
  }
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: label, text: label, url: hotelConfig.siteUrl }); return } catch { /* Guest dismissed native sheet. */ }
    }
    void copy()
  }
  return <section id="qr" className="qr-section" aria-labelledby="qr-title">
    <div className="content-width qr-layout qr-layout-single">
      <div className="section-heading"><span className="eyebrow">{t.qr.label}</span><h2 id="qr-title">{t.qr.title}</h2><p>{t.qr.body}</p></div>
      <div className="qr-card">
        <QRCodeCanvas ref={canvasRef} value={hotelConfig.siteUrl} size={420} level="M" includeMargin className="qr-canvas" aria-label="NKK Wonder Hotel invitation QR code" />
        <QRCodeSVG ref={svgRef} value={hotelConfig.siteUrl} size={420} level="M" includeMargin className="sr-only" />
        <p className="qr-url">nkk-wonder.pages.dev</p>
        <div className="button-grid">
          <button type="button" className="secondary-button" onClick={downloadPng}><Download aria-hidden="true" />{t.qr.downloadPng}</button>
          <button type="button" className="secondary-button" onClick={downloadSvg}><Download aria-hidden="true" />{t.qr.downloadSvg}</button>
          <button type="button" className="secondary-button" onClick={share}><Share2 aria-hidden="true" />{t.qr.share}</button>
          <button type="button" className="secondary-button" onClick={copy}><Copy aria-hidden="true" />{copied ? t.qr.copied : t.qr.copy}</button>
        </div>
      </div>
    </div>
  </section>
}
