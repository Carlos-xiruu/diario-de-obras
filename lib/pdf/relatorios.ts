import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import type { Diario } from '@/lib/types'
import type { ItemRelatorio } from '@/lib/services/relatorios'

const A4: [number, number] = [595.28, 841.89]
const margin = 42
const contentWidth = A4[0] - margin * 2
const bottomLimit = 48
const blue = rgb(0.05, 0.23, 0.45)
const slate = rgb(0.2, 0.25, 0.32)
const muted = rgb(0.42, 0.46, 0.52)
const cellSize = 8.5
const cellLineHeight = 11
const cellPadding = 3

const number = (value: number, digits = 2) => value.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const date = (value: string | null | undefined) => value ? value.split('-').reverse().join('/') : '-'

type Writer = { doc: PDFDocument; page: PDFPage; regular: PDFFont; bold: PDFFont; y: number; supported: Set<number> }
type Cell = unknown

function sanitize(writer: Writer, value: unknown): string {
  const raw = value === null || value === undefined || value === '' ? '-' : String(value)
  let result = ''
  for (const char of raw.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, ' ')) {
    if (char === '\n' || writer.supported.has(char.codePointAt(0) ?? 0)) { result += char; continue }
    const base = char.normalize('NFD').replace(/[̀-ͯ]/g, '')
    if (base && [...base].every((part) => writer.supported.has(part.codePointAt(0) ?? 0))) result += base
  }
  return result
}

function wrap(writer: Writer, value: unknown, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = []
  for (const paragraph of sanitize(writer, value).split('\n')) {
    let current = ''
    for (const word of paragraph.split(/ +/).filter(Boolean)) {
      const candidate = current ? `${current} ${word}` : word
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) { current = candidate; continue }
      if (current) lines.push(current)
      current = ''
      let rest = word
      while (font.widthOfTextAtSize(rest, size) > maxWidth) {
        let cut = rest.length - 1
        while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > maxWidth) cut -= 1
        lines.push(rest.slice(0, cut))
        rest = rest.slice(cut)
      }
      current = rest
    }
    lines.push(current)
  }
  return lines.length ? lines : ['-']
}

function nextPage(writer: Writer) {
  writer.page = writer.doc.addPage(A4)
  writer.y = A4[1] - margin
}

function ensure(writer: Writer, height: number) { if (writer.y - height < bottomLimit) nextPage(writer) }

function text(writer: Writer, value: unknown, x: number, size = 10, font = writer.regular, color = slate) {
  writer.page.drawText(sanitize(writer, value).replace(/\n/g, ' '), { x, y: writer.y, size, font, color })
}

function heading(writer: Writer, value: string) { ensure(writer, 40); text(writer, value, margin, 14, writer.bold, blue); writer.y -= 22 }

function line(writer: Writer) { writer.page.drawLine({ start: { x: margin, y: writer.y }, end: { x: A4[0] - margin, y: writer.y }, color: rgb(0.82, 0.84, 0.87) }); writer.y -= 12 }

function row(writer: Writer, values: Cell[], widths: number[], options: { header?: boolean; labels?: boolean; onPageBreak?: () => void } = {}) {
  const cells = values.map((value, index) => {
    const bold = options.header || (options.labels && index % 2 === 0)
    const font = bold ? writer.bold : writer.regular
    return { font, color: options.header || bold ? blue : slate, lines: wrap(writer, value, font, cellSize, widths[index] - cellPadding * 2) }
  })
  const height = Math.max(...cells.map((cell) => cell.lines.length)) * cellLineHeight + 4
  if (writer.y - height < bottomLimit) { nextPage(writer); options.onPageBreak?.() }
  let x = margin
  cells.forEach((cell, index) => {
    cell.lines.forEach((content, lineIndex) => writer.page.drawText(content, { x: x + cellPadding, y: writer.y - lineIndex * cellLineHeight, size: cellSize, font: cell.font, color: cell.color }))
    x += widths[index]
  })
  writer.y -= height
  writer.page.drawLine({ start: { x: margin, y: writer.y + 4 }, end: { x: A4[0] - margin, y: writer.y + 4 }, color: rgb(0.9, 0.91, 0.93) })
}

function table(writer: Writer, header: Cell[], rows: Cell[][], widths: number[], footer?: Cell[]) {
  ensure(writer, cellLineHeight * 3)
  const drawHeader = () => row(writer, header, widths, { header: true })
  drawHeader()
  for (const values of rows) row(writer, values, widths, { onPageBreak: drawHeader })
  if (footer) row(writer, footer, widths, { header: true, onPageBreak: drawHeader })
}

function paragraph(writer: Writer, value: unknown, size = 9) {
  for (const content of wrap(writer, value, writer.regular, size, contentWidth)) {
    ensure(writer, 14)
    if (content) writer.page.drawText(content, { x: margin, y: writer.y, size, font: writer.regular, color: slate })
    writer.y -= 13
  }
}

function documentTitle(writer: Writer, title: string, subtitle: string) {
  text(writer, 'AEDIFICA', margin, 10, writer.bold, blue)
  writer.y -= 22
  text(writer, title, margin, 20, writer.bold, blue)
  writer.y -= 17
  for (const content of wrap(writer, subtitle, writer.regular, 10, contentWidth)) { text(writer, content, margin, 10, writer.regular, muted); writer.y -= 13 }
  writer.y -= 7
  line(writer)
}

async function createWriter(title: string) {
  const doc = await PDFDocument.create()
  doc.setTitle(title)
  doc.setAuthor('Aedifica')
  doc.setCreator('Diário de Obras')
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const supported = new Set([...regular.getCharacterSet()].filter((code) => bold.getCharacterSet().includes(code)))
  return { doc, page: doc.addPage(A4), regular, bold, y: A4[1] - margin, supported } as Writer
}

async function finish(writer: Writer) {
  const pages = writer.doc.getPages()
  const emitted = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })
  pages.forEach((page, index) => {
    page.drawLine({ start: { x: margin, y: 30 }, end: { x: A4[0] - margin, y: 30 }, color: rgb(0.8, 0.82, 0.85) })
    page.drawText(`Diário de Obras | Emitido em ${emitted}`, { x: margin, y: 18, size: 8, font: writer.regular, color: muted })
    const label = `Página ${index + 1} de ${pages.length}`
    page.drawText(label, { x: A4[0] - margin - writer.regular.widthOfTextAtSize(label, 8), y: 18, size: 8, font: writer.regular, color: muted })
  })
  return Buffer.from(await writer.doc.save())
}

export function reportFilename(prefix: string, name: string, suffix: string) { return `${prefix}-${name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/(^-|-$)/g, '').toLowerCase()}-${suffix}.pdf` }

export function contentDisposition(filename: string) {
  const ascii = filename.replace(/[^\x20-\x7e]/g, '').replace(/["\\]/g, '') || 'relatorio.pdf'
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`
}

const estados: Record<string, string> = { rascunho: 'Rascunho', confirmado: 'Confirmado', cancelado: 'Cancelado', legado: 'Legado' }

function volumeDoDiario(diario: Pick<Diario, 'montagem_status' | 'volume_estruturado_m3' | 'm3_montado'>) {
  const status = diario.montagem_status ?? 'legado'
  if (status === 'confirmado') return Number(diario.volume_estruturado_m3) || 0
  if (status === 'legado') return Number(diario.m3_montado) || 0
  return 0
}

export async function gerarPdfDiario(diario: Diario, itens: ItemRelatorio[]) {
  const writer = await createWriter(`Diário de Obra - ${diario.obra ?? ''} - ${date(diario.data_registro)}`)
  const status = diario.montagem_status ?? 'legado'
  documentTitle(writer, 'DIÁRIO DE OBRA', `${diario.obra ?? '-'} | ${diario.cidade ?? '-'} | ${date(diario.data_registro)}`)
  const pairs = [80, 175, 80, 176]
  heading(writer, 'Identificação e equipe')
  row(writer, ['Data', date(diario.data_registro), 'Estado', estados[status] ?? status], pairs, { labels: true })
  row(writer, ['Obra', diario.obra, 'Cidade', diario.cidade], pairs, { labels: true })
  row(writer, ['Clima', diario.clima, 'Encunhamento', diario.encunhamento_pilares ? 'Sim' : 'Não'], pairs, { labels: true })
  row(writer, ['Equipe', diario.equipe], [80, contentWidth - 80], { labels: true })
  writer.y -= 10
  heading(writer, 'Horas e produção')
  row(writer, ['Munck', `${number(Number(diario.munk_hrs) || 0)} h`, 'Guindaste', `${number(Number(diario.guindaste_hrs) || 0)} h`], pairs, { labels: true })
  row(writer, ['Trabalho', `${number(Number(diario.horas_trabalhadas) || 0)} h`, 'Volume', `${number(volumeDoDiario(diario))} m³`], pairs, { labels: true })
  row(writer, ['Eixos', diario.eixos_montados, 'Bisnagas PU', diario.qtd_bisnagas_pu ?? 0], pairs, { labels: true })
  if (status !== 'legado') row(writer, ['M³ manual', `${number(Number(diario.m3_montado) || 0)} m³`, 'M³ estruturado', `${number(Number(diario.volume_estruturado_m3) || 0)} m³`], pairs, { labels: true })
  writer.y -= 10
  heading(writer, 'Peças montadas no dia')
  if (itens.length) {
    table(
      writer,
      ['Pavimento', 'Código', 'Tipo', 'Qtd.', 'Vol. unit.', 'Volume'],
      itens.map((item) => [item.localizacao_snapshot, item.codigo_snapshot, item.tipo_snapshot, item.quantidade, `${number(Number(item.volume_unitario_m3_snapshot))} m³`, `${number(Number(item.volume_total_m3))} m³`]),
      [110, 95, 105, 45, 75, 81],
      ['Total', '', '', itens.reduce((sum, item) => sum + Number(item.quantidade), 0), '', `${number(itens.reduce((sum, item) => sum + Number(item.volume_total_m3), 0))} m³`],
    )
    if (status === 'cancelado') { writer.y -= 4; paragraph(writer, 'Montagem cancelada: os itens são exibidos como histórico e o saldo foi devolvido ao catálogo.') }
  } else {
    paragraph(writer, status === 'legado' ? 'Diário legado, sem peças estruturadas. O volume informado manualmente foi preservado.' : 'Nenhuma peça lançada neste diário.')
  }
  writer.y -= 8
  heading(writer, 'Observações')
  paragraph(writer, diario.observacoes?.trim() || 'Sem observações.')
  return finish(writer)
}

export async function gerarPdfConsolidado(input: { obra: { nome_obra: string; cidade: string }; inicio?: string | null; fim?: string | null; resumo: { diarios: number; volume: number; munck: number; guindaste: number; trabalho: number }; montadas: number; porDia: { data: string; pecas: number; volume: number }[]; porPavimento: { nome: string; volume: number }[]; porTipo: { nome: string; volume: number }[] }) {
  const writer = await createWriter(`Relatório consolidado - ${input.obra.nome_obra}`)
  const periodo = input.inicio || input.fim ? `${input.inicio ? date(input.inicio) : 'início'} a ${input.fim ? date(input.fim) : 'hoje'}` : 'todo o histórico'
  documentTitle(writer, 'RELATÓRIO CONSOLIDADO', `${input.obra.nome_obra} | ${input.obra.cidade} | Período: ${periodo}`)
  const pairs = [120, 135, 120, 136]
  heading(writer, 'Resumo da obra')
  row(writer, ['Diários', input.resumo.diarios, 'Peças montadas', input.montadas], pairs, { labels: true })
  row(writer, ['Volume produzido', `${number(input.resumo.volume)} m³`, 'Horas trabalhadas', `${number(input.resumo.trabalho)} h`], pairs, { labels: true })
  row(writer, ['Horas munck', `${number(input.resumo.munck)} h`, 'Horas guindaste', `${number(input.resumo.guindaste)} h`], pairs, { labels: true })
  writer.y -= 8
  heading(writer, 'Produção e evolução acumulada')
  if (input.porDia.length) {
    let acumulado = 0
    table(writer, ['Data', 'Peças', 'Volume', 'Acumulado'], input.porDia.map((item) => { acumulado += item.volume; return [date(item.data), item.pecas, `${number(item.volume)} m³`, `${number(acumulado)} m³`] }), [140, 100, 130, 141])
  } else paragraph(writer, 'Nenhum diário no período selecionado.')
  const resumoPorNome = (titulo: string, coluna: string, itens: { nome: string; volume: number }[]) => {
    writer.y -= 8
    heading(writer, titulo)
    if (!itens.length) { paragraph(writer, 'Sem peças estruturadas no período.'); return }
    const ordenados = [...itens].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }))
    table(writer, [coluna, 'Volume'], ordenados.map((item) => [item.nome, `${number(item.volume)} m³`]), [300, 211], ['Total', `${number(itens.reduce((sum, item) => sum + item.volume, 0))} m³`])
  }
  resumoPorNome('Produção por pavimento', 'Pavimento', input.porPavimento)
  resumoPorNome('Resumo das montagens por tipo', 'Tipo', input.porTipo)
  return finish(writer)
}
