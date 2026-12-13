export type PdfGerado = { arquivo: File; url: string }

export function ehIOS(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function nomeDoArquivo(resposta: Response, padrao: string): string {
  const cabecalho = resposta.headers.get('Content-Disposition') ?? ''
  const codificado = /filename\*=UTF-8''([^;]+)/i.exec(cabecalho)
  if (codificado) return decodeURIComponent(codificado[1])
  const simples = /filename="?([^";]+)"?/i.exec(cabecalho)
  return simples ? simples[1] : padrao
}

export async function gerarPdf(endereco: string, nomePadrao = 'relatorio.pdf', tipoEsperado = 'application/pdf'): Promise<PdfGerado> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('O arquivo é gerado no servidor e exige conexão com a internet.')
  }

  let resposta: Response
  try {
    resposta = await fetch(endereco, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: tipoEsperado } })
  } catch {
    throw new Error('Não foi possível conectar ao servidor para gerar o arquivo. Verifique a internet e tente novamente.')
  }

  const tipo = resposta.headers.get('Content-Type') ?? ''
  if (!resposta.ok || !tipo.includes(tipoEsperado)) {
    if (resposta.redirected && new URL(resposta.url).pathname === '/login') {
      throw new Error('Sua sessão expirou. Entre novamente para baixar o arquivo.')
    }
    const corpo = tipo.includes('application/json') ? await resposta.json().catch(() => null) as { error?: string } | null : null
    throw new Error(corpo?.error ?? 'Não foi possível gerar o arquivo. Tente novamente.')
  }

  const conteudo = await resposta.blob()
  if (conteudo.size === 0) throw new Error('O servidor devolveu um arquivo vazio. Tente novamente.')
  const arquivo = new File([conteudo], nomeDoArquivo(resposta, nomePadrao), { type: tipoEsperado })
  return { arquivo, url: URL.createObjectURL(arquivo) }
}

export type ResultadoEntrega = 'entregue' | 'cancelado' | 'precisa-de-toque'

export async function entregarPdf(pdf: PdfGerado): Promise<ResultadoEntrega> {
  if (ehIOS()) {
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [pdf.arquivo] })) {
      try {
        await navigator.share({ files: [pdf.arquivo], title: pdf.arquivo.name })
        return 'entregue'
      } catch (error) {
        const nome = (error as DOMException)?.name
        if (nome === 'AbortError') return 'cancelado'
        if (nome === 'NotAllowedError') return 'precisa-de-toque'
      }
    }
    const janela = window.open(pdf.url, '_blank')
    if (!janela) return 'precisa-de-toque'
    return 'entregue'
  }

  const link = document.createElement('a')
  link.href = pdf.url
  link.download = pdf.arquivo.name
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  return 'entregue'
}

export function liberarPdf(pdf: PdfGerado | null) {
  if (pdf) window.setTimeout(() => URL.revokeObjectURL(pdf.url), 300_000)
}
