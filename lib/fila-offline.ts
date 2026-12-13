import { getSupabaseClient } from '@/lib/supabase'
import { aplicarMontagemDiario, type MontagemSelecionada } from '@/lib/services/montagem'
import type { DiarioInput } from '@/lib/types'

const CHAVE_FILA = 'diarios_offline'
export const EVENTO_FILA = 'diarios-offline-alterado'

export type DiarioPendente = {
  id: string
  criadoEm: string
  payload: DiarioInput
  pecas: MontagemSelecionada[]
  chaveMontagem: string
  ultimoErro?: string
}

export type ResultadoSincronizacao = { enviados: number; comPecas: number; falhas: number; descartados: number }

function normalizar(item: unknown): DiarioPendente {
  const registro = item as Partial<DiarioPendente>
  if (registro && typeof registro === 'object' && 'payload' in registro && registro.payload && registro.id) {
    return {
      id: registro.id,
      criadoEm: registro.criadoEm ?? new Date().toISOString(),
      payload: registro.payload,
      pecas: Array.isArray(registro.pecas) ? registro.pecas : [],
      chaveMontagem: registro.chaveMontagem ?? crypto.randomUUID(),
      ultimoErro: registro.ultimoErro,
    }
  }
  return { id: crypto.randomUUID(), criadoEm: new Date().toISOString(), payload: item as DiarioInput, pecas: [], chaveMontagem: crypto.randomUUID() }
}

export function lerFila(): DiarioPendente[] {
  if (typeof window === 'undefined') return []
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE_FILA) || '[]')
    return Array.isArray(bruto) ? bruto.map(normalizar) : []
  } catch {
    return []
  }
}

function gravarFila(fila: DiarioPendente[]) {
  if (fila.length === 0) localStorage.removeItem(CHAVE_FILA)
  else localStorage.setItem(CHAVE_FILA, JSON.stringify(fila))
  window.dispatchEvent(new Event(EVENTO_FILA))
}

export function estaNaFila(id: string): boolean {
  return lerFila().some((item) => item.id === id)
}

export function salvarNaFila(payload: DiarioInput, pecas: MontagemSelecionada[], id?: string): DiarioPendente {
  const fila = lerFila()
  const anterior = id ? fila.find((item) => item.id === id) : undefined
  const item: DiarioPendente = { id: anterior?.id ?? crypto.randomUUID(), criadoEm: anterior?.criadoEm ?? new Date().toISOString(), payload, pecas, chaveMontagem: crypto.randomUUID() }
  gravarFila(anterior ? fila.map((pendente) => pendente.id === item.id ? item : pendente) : [...fila, item])
  return item
}

export function removerDaFila(id: string) {
  gravarFila(lerFila().filter((item) => item.id !== id))
}

async function enviarItem(item: DiarioPendente) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('diarios').insert({ ...item.payload, id: item.id })
  if (error && error.code !== '23505') throw error
  if (item.pecas.length > 0 && item.payload.obra_id) {
    await aplicarMontagemDiario(item.id, item.pecas, 'rascunho', item.chaveMontagem)
  }
}

let sincronizando: Promise<ResultadoSincronizacao> | null = null

async function executarSincronizacao(): Promise<ResultadoSincronizacao> {
  const resultado: ResultadoSincronizacao = { enviados: 0, comPecas: 0, falhas: 0, descartados: 0 }
  for (const item of lerFila()) {
    try {
      await enviarItem(item)
      gravarFila(lerFila().filter((pendente) => pendente.id !== item.id))
      resultado.enviados += 1
      if (item.pecas.length > 0) resultado.comPecas += 1
    } catch (error) {
      if ((error as { code?: string })?.code === '23503') {
        gravarFila(lerFila().filter((pendente) => pendente.id !== item.id))
        resultado.descartados += 1
        continue
      }
      const mensagem = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error)
      gravarFila(lerFila().map((pendente) => pendente.id === item.id ? { ...pendente, ultimoErro: mensagem } : pendente))
      resultado.falhas += 1
    }
  }
  return resultado
}

export function sincronizarFila(): Promise<ResultadoSincronizacao> {
  if (sincronizando) return sincronizando
  const tarefa = typeof navigator !== 'undefined' && navigator.locks
    ? (async () => {
        let resultado: ResultadoSincronizacao = { enviados: 0, comPecas: 0, falhas: 0, descartados: 0 }
        await navigator.locks.request(CHAVE_FILA, async () => { resultado = await executarSincronizacao() })
        return resultado
      })()
    : executarSincronizacao()
  const atual = tarefa.finally(() => { sincronizando = null })
  sincronizando = atual
  return atual
}
