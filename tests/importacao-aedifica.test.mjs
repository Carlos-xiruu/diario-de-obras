import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ExcelJS from 'exceljs'
import { gerarPlanilhaModelo, parseBaseMontagem } from '../lib/importacao-aedifica.mjs'

async function aedificaWorkbookBuffer() {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Base Montagem')
  sheet.addRow([])
  sheet.addRow([])
  sheet.addRow([])
  sheet.addRow([])
  sheet.addRow([])
  sheet.addRow([])
  sheet.addRow(['SELEÇÃO DA PEÇA', 'PAVIMENTO', 'TIPO', 'CÓDIGO', 'QTD PREVISTA', 'VOL. UNIT. (m³)', 'VOL. PREV. (m³)'])
  sheet.addRow(['Pilares | LP003', 'Pilares', 'LP', 'LP003', 316, 0.85, 268.6])
  sheet.addRow(['Nível +694,50 | LP003', 'Nível +694,50', 'LP', 'LP003', 24, 0.84, 20.16])
  for (let index = 0; index < 282; index += 1) {
    const code = `VR${String(index + 1).padStart(3, '0')}`
    sheet.addRow([`Cobertura | ${code}`, 'Cobertura +698,00', 'VR', code, 2, 0.84, 1.68])
  }
  return workbook.xlsx.writeBuffer()
}

test('importa 284 grupos operacionais com totais recalculados', async () => {
  const result = await parseBaseMontagem(await aedificaWorkbookBuffer())

  assert.equal(result.errors.length, 0)
  assert.equal(result.items.length, 284)
  assert.equal(result.totals.quantidade_prevista, 904)
  assert.equal(result.totals.volume_previsto_m3, 762.52)
  assert.equal(result.items.filter((item) => item.codigo === 'LP003').length, 2)
  assert.equal(result.items.some((item) => item.codigo === 'LP003' && item.localizacao.includes('Pilares')), true)
  assert.equal(result.items.some((item) => item.codigo === 'LP003' && item.localizacao.includes('694')), true)
})

test('rejeita arquivo XLSX corrompido', async () => {
  await assert.rejects(() => parseBaseMontagem(Buffer.from('arquivo corrompido')))
})

test('importa a planilha original Aedifica com os totais homologados', async () => {
  const fixture = new URL('../fixtures/referencias/Aedifica CT2574 - Controle Diario Montagem.xlsx', import.meta.url)
  const result = await parseBaseMontagem(readFileSync(fixture))

  assert.equal(result.errors.length, 0)
  assert.equal(result.items.length, 284)
  assert.equal(result.totals.quantidade_prevista, 904)
  assert.equal(result.totals.volume_previsto_m3, 762.52)
  assert.deepEqual(result.items.filter((item) => item.codigo === 'LP003').map((item) => item.localizacao), ['Nível +694,50', 'Cobertura +698,00'])
})

test('mantem fora da base os tres excedentes sem pavimento confirmado', async () => {
  const fixture = new URL('../fixtures/referencias/Aedifica CT2574 - Controle Diario Montagem.xlsx', import.meta.url)
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(readFileSync(fixture))
  const diferencas = workbook.getWorksheet('Diferencas')
  const result = await parseBaseMontagem(readFileSync(fixture))

  assert.ok(diferencas)
  assert.deepEqual([8, 9, 10].map((line) => ({
    codigo: diferencas.getCell(`B${line}`).value,
    excesso: diferencas.getCell(`C${line}`).value,
    observacao: diferencas.getCell(`H${line}`).value,
  })), [
    { codigo: 'LP003', excesso: 1, observacao: 'Sem pavimento confirmado' },
    { codigo: 'LP019', excesso: 1, observacao: 'Sem pavimento confirmado' },
    { codigo: 'LP040', excesso: 1, observacao: 'Sem pavimento confirmado' },
  ])
  assert.equal(diferencas.getCell('C12').value.result, 3)
  assert.equal(diferencas.getCell('G12').value.result, 2.27)
  assert.equal(result.items.filter((item) => item.codigo === 'LP003').reduce((total, item) => total + item.quantidade_prevista, 0), 94)
  assert.equal(result.items.filter((item) => item.codigo === 'LP019').reduce((total, item) => total + item.quantidade_prevista, 0), 8)
  assert.equal(result.items.filter((item) => item.codigo === 'LP040').reduce((total, item) => total + item.quantidade_prevista, 0), 137)
})

async function workbookBuffer(sheets) {
  const workbook = new ExcelJS.Workbook()
  for (const [name, rows] of sheets) workbook.addWorksheet(name).addRows(rows)
  return workbook.xlsx.writeBuffer()
}

test('a planilha modelo gerada pelo app é aceita pelo importador', async () => {
  const result = await parseBaseMontagem(await gerarPlanilhaModelo())

  assert.equal(result.errors.length, 0)
  assert.equal(result.warnings.length, 0)
  assert.equal(result.sheetName, 'Base Montagem')
  assert.equal(result.items.length, 3)
  assert.equal(result.totals.quantidade_prevista, 44)
})

test('aceita planilha genérica com outra aba, nomes alternativos e sem coluna de tipo', async () => {
  const buffer = await workbookBuffer([
    ['Capa', [['Obra de teste'], ['Emitido em 01/12/2026']]],
    ['Planilha1', [
      ['Relação de peças'],
      ['Local', 'Código da peça', 'Quantidade', 'Volume total (m³)'],
      ['Térreo', 'vr006', 4, '2,08'],
      ['Térreo', 'PL010', 2, 1.7],
      ['Cobertura', '123', 0, 0],
    ]],
  ])
  const result = await parseBaseMontagem(buffer)

  assert.equal(result.errors.length, 0)
  assert.equal(result.sheetName, 'Planilha1')
  assert.equal(result.headersAtRow, 2)
  assert.deepEqual(result.items.map((item) => [item.codigo, item.tipo, item.volume_unitario_m3]), [['VR006', 'VR', 0.52], ['PL010', 'PL', 0.85], ['123', 'SEM TIPO', 0]])
  assert.equal(result.totals.volume_previsto_m3, 3.78)
  assert.equal(result.warnings.length, 2)
})

test('prioriza a aba Base Montagem quando outra aba também tem as colunas', async () => {
  const cabecalho = ['PAVIMENTO', 'TIPO', 'CODIGO', 'QTD', 'VOL UNIT']
  const result = await parseBaseMontagem(await workbookBuffer([
    ['Resumo', [cabecalho, ['Resumo', 'XX', 'XX001', 1, 1]]],
    ['Base Montagem', [cabecalho, ['Térreo', 'VR', 'VR001', 2, 0.5]]],
  ]))

  assert.equal(result.sheetName, 'Base Montagem')
  assert.deepEqual(result.items.map((item) => item.codigo), ['VR001'])
})

test('aponta linha sem volume e recusa planilha sem as colunas necessárias', async () => {
  const semVolume = await parseBaseMontagem(await workbookBuffer([
    ['Peças', [['PAVIMENTO', 'CODIGO', 'QTD', 'VOL UNIT'], ['Térreo', 'VR001', 2, null]]],
  ]))
  assert.deepEqual(semVolume.errors, [{ line: 2, message: 'Informe o volume unitário ou o volume total da peça.' }])

  await assert.rejects(
    async () => parseBaseMontagem(await workbookBuffer([['Peças', [['Nome', 'Quantidade'], ['Viga', 2]]]])),
    /Baixe a planilha modelo/,
  )
})
