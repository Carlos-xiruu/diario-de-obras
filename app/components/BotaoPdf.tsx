'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { entregarPdf, gerarPdf, liberarPdf, type PdfGerado } from '@/lib/baixar-pdf'
import { IconDownload, IconShare } from './icons'
import { Button, cx } from './ui'

type Props = {
  url: string
  nomePadrao?: string
  tipo?: string
  rotuloArquivo?: string
  children: ReactNode
  variant?: 'primary' | 'secondary'
  size?: 'sm' | 'md' | 'lg'
  block?: boolean
  disabled?: boolean
  className?: string
}

export function BotaoPdf({ url, nomePadrao, tipo = 'application/pdf', rotuloArquivo = 'PDF', children, variant = 'primary', size, block, disabled, className }: Props) {
  const [gerando, setGerando] = useState(false)
  const [pronto, setPronto] = useState<PdfGerado | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const ultimo = useRef<PdfGerado | null>(null)

  useEffect(() => () => liberarPdf(ultimo.current), [])

  const entregar = async (pdf: PdfGerado) => {
    const resultado = await entregarPdf(pdf)
    setPronto(resultado === 'precisa-de-toque' ? pdf : null)
  }

  const gerar = async () => {
    setErro(null)
    setPronto(null)
    setGerando(true)
    try {
      liberarPdf(ultimo.current)
      const pdf = await gerarPdf(url, nomePadrao, tipo)
      ultimo.current = pdf
      await entregar(pdf)
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Não foi possível gerar o arquivo.')
    } finally {
      setGerando(false)
    }
  }

  return <div className={cx('flex flex-col gap-1.5', block && 'w-full', className)}>
    {pronto
      ? <Button variant="success" size={size} block={block} onClick={() => void entregar(pronto)}><IconShare size={17} />Abrir / salvar {rotuloArquivo}</Button>
      : <Button variant={variant} size={size} block={block} loading={gerando} disabled={disabled} onClick={() => void gerar()}>{!gerando && <IconDownload size={17} />}{gerando ? `Gerando ${rotuloArquivo}...` : children}</Button>}
    {pronto && <p className="text-xs text-ink-muted print:hidden">{rotuloArquivo} pronto. Toque no botão para abrir ou salvar em Arquivos.</p>}
    {erro && <p role="alert" className="text-xs text-red-300 print:hidden">{erro}</p>}
  </div>
}
