import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import { PDFDocument } from 'pdf-lib'
import ts from 'typescript'

const require = createRequire(import.meta.url)

function loadTypeScriptModule(path) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8')
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const compiledModule = { exports: {} }
  new Function('exports', 'module', 'require', output)(compiledModule.exports, compiledModule, require)
  return compiledModule.exports
}

const { gerarPdfConsolidado, gerarPdfDiario } = loadTypeScriptModule('../lib/pdf/relatorios.ts')
const { nomeLocalizacao } = loadTypeScriptModule('../lib/localizacao.ts')

const diario = {
  id: 'd1', obra_id: 'o1', obra: 'Edifício Ação', cidade: 'São Paulo', data_registro: '2026-12-10', clima: 'Sol',
  equipe: 'João da Silva, Maria Aparecida de Souza, José Antônio Ferreira, Luís Gonçalves, Ana Paula Conceição',
  munk_hrs: 3.5, guindaste_hrs: 7, horas_trabalhadas: 9, m3_montado: 0, qtd_bisnagas_pu: 4,
  eixos_montados: 'A1→A7', encunhamento_pilares: true, montagem_status: 'confirmado', volume_estruturado_m3: 12.5,
  observacoes: 'Equipe 👷 completa.\nTab\taqui e caractere ő.\n' + 'Texto longo '.repeat(80),
}

const item = (index) => ({
  quantidade: 2, codigo_snapshot: `P${index}`, tipo_snapshot: 'Pilar', localizacao_snapshot: 'Térreo',
  volume_unitario_m3_snapshot: 0.5, volume_total_m3: 1, aplicado: true,
})

test('PDF do diário aceita emoji, setas e tabulações digitados no campo', async () => {
  const pdf = await gerarPdfDiario(diario, [item(1)])
  const documento = await PDFDocument.load(pdf)
  assert.equal(documento.getPageCount() >= 1, true)
})

test('PDF do diário pagina tabelas longas em vez de cortar conteúdo', async () => {
  const pdf = await gerarPdfDiario(diario, Array.from({ length: 80 }, (_, index) => item(index)))
  const documento = await PDFDocument.load(pdf)
  assert.equal(documento.getPageCount() > 1, true)
})

test('PDF do diário legado sem itens nem observações é gerado', async () => {
  const pdf = await gerarPdfDiario({ ...diario, montagem_status: 'legado', observacoes: null, equipe: null }, [])
  assert.equal((await PDFDocument.load(pdf)).getPageCount(), 1)
})

test('PDF consolidado aceita período aberto e listas vazias', async () => {
  const pdf = await gerarPdfConsolidado({
    obra: { nome_obra: 'Obra 🏗️', cidade: 'Taubaté' }, inicio: '2026-12-01', fim: null,
    resumo: { diarios: 0, volume: 0, munck: 0, guindaste: 0, trabalho: 0 }, montadas: 0, porDia: [], porPavimento: [], porTipo: [],
  })
  assert.equal((await PDFDocument.load(pdf)).getPageCount(), 1)
})

test('nomeLocalizacao lê a relação como objeto ou como lista', () => {
  assert.equal(nomeLocalizacao({ nome: 'Térreo' }), 'Térreo')
  assert.equal(nomeLocalizacao([{ nome: 'Cobertura' }]), 'Cobertura')
  assert.equal(nomeLocalizacao(null), undefined)
  assert.equal(nomeLocalizacao([]), undefined)
})
