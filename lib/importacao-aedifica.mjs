import ExcelJS from 'exceljs'

export const NOME_ABA_PADRAO = 'Base Montagem'

const COLUNAS = {
  pavimento: ['PAVIMENTO', 'LOCALIZACAO', 'LOCAL', 'ANDAR', 'NIVEL', 'SETOR'],
  tipo: ['TIPO', 'TIPO DA PECA', 'TIPO PECA', 'FAMILIA'],
  codigo: ['CODIGO', 'CODIGO DA PECA', 'COD', 'COD DA PECA', 'COD PECA', 'PECA', 'MARCA', 'IDENTIFICACAO'],
  quantidade: ['QTD PREVISTA', 'QTD', 'QTDE', 'QUANTIDADE', 'QUANTIDADE PREVISTA', 'QTDE PREVISTA', 'QTD TOTAL'],
  volumeUnitario: ['VOL UNIT M3', 'VOL UNIT', 'VOL UNITARIO', 'VOL UNITARIO M3', 'VOLUME UNITARIO', 'VOLUME UNITARIO M3', 'VOLUME UNIT M3', 'M3 UNITARIO', 'M3 UNIT'],
  volumeTotal: ['VOL PREV M3', 'VOL PREV', 'VOL TOTAL', 'VOL TOTAL M3', 'VOLUME TOTAL', 'VOLUME TOTAL M3', 'VOLUME PREVISTO', 'VOLUME PREVISTO M3', 'M3 TOTAL'],
}

export const COLUNAS_ESPERADAS = 'PAVIMENTO, CÓDIGO, QTD PREVISTA e VOL UNIT M³ (ou VOLUME TOTAL); TIPO é opcional'

function normalizeHeader(value) {
  return String(value ?? '')
    .replace(/³/g, '3')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .toUpperCase()
}

function normalizeText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function parseDecimal(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const text = normalizeText(value)
  if (!text) return null

  const normalized = text.includes(',')
    ? text.replace(/\./g, '').replace(',', '.')
    : text
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

function cellValue(cell) {
  if (cell && typeof cell.value === 'object' && cell.value !== null && 'result' in cell.value) return cell.value.result
  if (cell && typeof cell.value === 'object' && cell.value !== null && 'richText' in cell.value) return cell.value.richText.map((parte) => parte.text).join('')
  return cell?.value ?? null
}

function sheetRows(sheet) {
  const rows = []
  sheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    rows[rowNumber - 1] = Array.from({ length: row.cellCount }, (_value, index) => cellValue(row.getCell(index + 1)))
  })
  return rows
}

function findHeader(rows) {
  for (let rowIndex = 0; rowIndex < Math.min(rows.length, 30); rowIndex += 1) {
    const row = rows[rowIndex] ?? []
    const columns = new Map()
    row.forEach((value, index) => {
      const name = normalizeHeader(value)
      if (name && !columns.has(name)) columns.set(name, index)
    })
    const find = (field) => {
      const alias = COLUNAS[field].find((name) => columns.has(name))
      return alias === undefined ? undefined : { index: columns.get(alias), label: normalizeText(row[columns.get(alias)]) }
    }
    const found = Object.fromEntries(Object.keys(COLUNAS).map((field) => [field, find(field)]))
    if (found.pavimento && found.codigo && found.quantidade && (found.volumeUnitario || found.volumeTotal)) {
      return { rowIndex, found }
    }
  }
  return null
}

function tipoPeloCodigo(codigo) {
  const prefixo = /^[A-Z]+/.exec(codigo)
  return prefixo ? prefixo[0] : 'SEM TIPO'
}

export async function parseBaseMontagem(buffer) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer, { ignoreNodes: ['dataValidations', 'drawing', 'extLst'] })

  const sheets = [...workbook.worksheets].sort((a, b) =>
    Number(normalizeHeader(b.name) === normalizeHeader(NOME_ABA_PADRAO)) - Number(normalizeHeader(a.name) === normalizeHeader(NOME_ABA_PADRAO)))
  let sheet = null
  let rows = []
  let header = null
  for (const candidata of sheets) {
    const linhas = sheetRows(candidata)
    const encontrado = findHeader(linhas)
    if (encontrado) { sheet = candidata; rows = linhas; header = encontrado; break }
  }
  if (!header || !sheet) {
    throw new Error(`Nenhuma aba da planilha tem as colunas necessárias. Esperado: ${COLUNAS_ESPERADAS}. Baixe a planilha modelo para conferir o formato.`)
  }

  const { found } = header
  const get = (row, field) => found[field] === undefined ? null : row[found[field].index]
  const items = []
  const errors = []
  const warnings = []
  const keys = new Set()
  let tiposDeduzidos = 0
  let volumesCalculados = 0

  for (let index = header.rowIndex + 1; index < rows.length; index += 1) {
    const row = rows[index] ?? []
    const localizacao = normalizeText(get(row, 'pavimento'))
    const codigo = normalizeText(get(row, 'codigo')).toUpperCase()
    let tipo = normalizeText(get(row, 'tipo'))
    const quantidade = parseDecimal(get(row, 'quantidade'))
    let volumeUnitario = parseDecimal(get(row, 'volumeUnitario'))
    const volumeTotal = parseDecimal(get(row, 'volumeTotal'))
    const hasData = localizacao || tipo || codigo || quantidade !== null || volumeUnitario !== null || volumeTotal !== null

    if (!hasData) continue
    const line = index + 1
    if (!localizacao || !codigo || quantidade === null) {
      errors.push({ line, message: 'Pavimento, código e quantidade são obrigatórios.' })
      continue
    }
    if (!Number.isInteger(quantidade) || quantidade < 0) {
      errors.push({ line, message: 'A quantidade prevista deve ser um inteiro não negativo.' })
      continue
    }
    if (volumeUnitario === null && volumeTotal !== null) {
      volumeUnitario = quantidade > 0 ? Number((volumeTotal / quantidade).toFixed(4)) : 0
      volumesCalculados += 1
    }
    if (volumeUnitario === null) {
      errors.push({ line, message: 'Informe o volume unitário ou o volume total da peça.' })
      continue
    }
    if (volumeUnitario < 0) {
      errors.push({ line, message: 'O volume deve ser não negativo.' })
      continue
    }
    if (!tipo) {
      tipo = tipoPeloCodigo(codigo)
      tiposDeduzidos += 1
    }

    const key = `${localizacao.toLocaleLowerCase('pt-BR')}|${tipo.toLocaleLowerCase('pt-BR')}|${codigo.toLocaleLowerCase('pt-BR')}`
    if (keys.has(key)) {
      errors.push({ line, message: 'Peça duplicada para o mesmo pavimento e tipo.' })
      continue
    }
    keys.add(key)

    const volumePrevisto = quantidade * volumeUnitario
    items.push({ line, localizacao, tipo, codigo, quantidade_prevista: quantidade, volume_unitario_m3: volumeUnitario, volume_total_previsto_m3: volumePrevisto })
  }

  if (tiposDeduzidos > 0) {
    warnings.push(found.tipo
      ? `${tiposDeduzidos} linha(s) sem tipo: o tipo foi deduzido pelas letras iniciais do código.`
      : 'A planilha não tem coluna de tipo: o tipo foi deduzido pelas letras iniciais do código (ex.: VR006 → VR).')
  }
  if (volumesCalculados > 0) {
    warnings.push(`${volumesCalculados} linha(s) sem volume unitário: ele foi calculado dividindo o volume total pela quantidade.`)
  }
  if (items.length === 0 && errors.length === 0) {
    errors.push({ line: header.rowIndex + 1, message: 'Nenhuma peça foi identificada abaixo do cabeçalho.' })
  }

  const totals = items.reduce((total, item) => ({
    grupos: total.grupos + 1,
    quantidade_prevista: total.quantidade_prevista + item.quantidade_prevista,
    volume_previsto_m3: total.volume_previsto_m3 + item.volume_total_previsto_m3,
  }), { grupos: 0, quantidade_prevista: 0, volume_previsto_m3: 0 })

  return {
    template: 'base-montagem',
    sheetName: sheet.name,
    headersAtRow: header.rowIndex + 1,
    columns: Object.fromEntries(Object.entries(found).filter(([, value]) => value).map(([field, value]) => [field, value.label])),
    items,
    errors,
    warnings,
    totals: { ...totals, volume_previsto_m3: Number(totals.volume_previsto_m3.toFixed(4)) },
    locations: [...new Set(items.map((item) => item.localizacao))].sort(),
    types: [...new Set(items.map((item) => item.tipo))].sort(),
  }
}

export async function parseDiarioMontagem(buffer) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer, { ignoreNodes: ['dataValidations', 'drawing', 'extLst'] })
  const sheet = workbook.getWorksheet('Diario de Montagem')
  if (!sheet) throw new Error('A aba histórica "Diario de Montagem" não foi encontrada.')
  const rows = []
  sheet.eachRow({ includeEmpty: true }, (row) => rows.push(Array.from({ length: row.cellCount }, (_value, index) => cellValue(row.getCell(index + 1)))))
  const aliases = { data: ['DATA'], pavimento: ['PAVIMENTO', 'LOCALIZACAO'], tipo: ['TIPO'], codigo: ['CODIGO', 'COD DA PECA', 'PECA'], quantidade: ['QTD', 'QUANTIDADE'], volume: ['VOLUME', 'M3', 'M3 MONTADO'] }
  let header = null
  for (let index = 0; index < Math.min(rows.length, 30); index += 1) {
    const columns = new Map(rows[index].map((value, column) => [normalizeHeader(value), column]))
    const find = (names) => names.map((name) => columns.get(name)).find((column) => column !== undefined)
    const data = find(aliases.data); const pavimento = find(aliases.pavimento); const codigo = find(aliases.codigo); const quantidade = find(aliases.quantidade)
    if (data !== undefined && pavimento !== undefined && codigo !== undefined && quantidade !== undefined) { header = { index, data, pavimento, codigo, quantidade, tipo: find(aliases.tipo), volume: find(aliases.volume) }; break }
  }
  if (!header) throw new Error('As colunas de data, pavimento, código e quantidade da aba histórica não foram encontradas.')
  const items = []; const errors = []; const duplicates = new Set()
  for (let index = header.index + 1; index < rows.length; index += 1) {
    const row = rows[index]; const line = index + 1
    const rawDate = row[header.data]; const dateValue = rawDate instanceof Date ? rawDate.toISOString().slice(0, 10) : normalizeText(rawDate)
    const pavimento = normalizeText(row[header.pavimento]); const codigo = normalizeText(row[header.codigo]).toUpperCase(); const tipo = header.tipo === undefined ? '' : normalizeText(row[header.tipo]); const quantidade = parseDecimal(row[header.quantidade]); const volume = header.volume === undefined ? null : parseDecimal(row[header.volume])
    if (!dateValue && !pavimento && !codigo && quantidade === null) continue
    if (!dateValue || !pavimento || !codigo || quantidade === null || !Number.isInteger(quantidade) || quantidade <= 0) { errors.push({ line, message: 'Data, pavimento, código e quantidade inteira positiva são obrigatórios.' }); continue }
    const key = `${dateValue}|${pavimento.toLowerCase()}|${codigo.toLowerCase()}|${tipo.toLowerCase()}`
    if (duplicates.has(key)) { errors.push({ line, message: 'Registro duplicado na planilha histórica.' }); continue }
    duplicates.add(key); items.push({ line, data: dateValue, pavimento, codigo, tipo, quantidade, volume_m3: volume })
  }
  return { template: 'aedifica-diario-montagem', sheetName: 'Diario de Montagem', headersAtRow: header.index + 1, items, errors, totals: { registros: items.length, quantidade: items.reduce((total, item) => total + item.quantidade, 0), volume_m3: items.reduce((total, item) => total + (item.volume_m3 ?? 0), 0) } }
}

export async function gerarPlanilhaModelo() {
  const workbook = new ExcelJS.Workbook()
  const base = workbook.addWorksheet(NOME_ABA_PADRAO, { views: [{ state: 'frozen', ySplit: 1 }] })
  base.columns = [
    { header: 'PAVIMENTO', key: 'pavimento', width: 22 },
    { header: 'TIPO', key: 'tipo', width: 10 },
    { header: 'CÓDIGO', key: 'codigo', width: 14 },
    { header: 'QTD PREVISTA', key: 'quantidade', width: 14 },
    { header: 'VOL UNIT M³', key: 'volume', width: 14 },
  ]
  base.addRows([
    { pavimento: 'Térreo', tipo: 'PL', codigo: 'PL001', quantidade: 12, volume: 0.85 },
    { pavimento: 'Térreo', tipo: 'VR', codigo: 'VR006', quantidade: 8, volume: 0.52 },
    { pavimento: '1º Pavimento', tipo: 'LP', codigo: 'LP003', quantidade: 24, volume: 0.84 },
  ])
  base.getRow(1).font = { bold: true }
  base.getColumn('volume').numFmt = '0.0000'

  const instrucoes = workbook.addWorksheet('Instruções')
  instrucoes.getColumn(1).width = 110
  ;[
    'Como preencher a planilha de peças',
    '',
    `As peças vão na aba "${NOME_ABA_PADRAO}". Apague as linhas de exemplo e preencha uma linha por peça em cada pavimento.`,
    'PAVIMENTO: local da peça (ex.: Térreo, Cobertura +698,00). Obrigatório.',
    'TIPO: família da peça (ex.: PL, VR, LP). Opcional: se ficar vazio, o app usa as letras iniciais do código.',
    'CÓDIGO: identificação da peça (ex.: VR006). Obrigatório.',
    'QTD PREVISTA: número inteiro de peças previstas. Obrigatório.',
    'VOL UNIT M³: volume de uma unidade, em m³ (aceita vírgula). Pode ser trocado por uma coluna VOLUME TOTAL.',
    '',
    'Regras: a mesma peça não pode se repetir no mesmo pavimento e tipo; qualquer linha inválida bloqueia a importação e aparece na prévia.',
    'O arquivo deve ser .xlsx com até 10 MB. A ordem das colunas não importa e o cabeçalho pode estar em qualquer uma das 30 primeiras linhas.',
  ].forEach((texto, indice) => {
    const linha = instrucoes.addRow([texto])
    if (indice === 0) linha.font = { bold: true, size: 14 }
  })

  return Buffer.from(await workbook.xlsx.writeBuffer())
}
