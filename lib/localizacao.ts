export type LocalizacaoRelacionada = { nome: string | null } | { nome: string | null }[] | null | undefined

export function nomeLocalizacao(relacao: LocalizacaoRelacionada): string | undefined {
  const localizacao = Array.isArray(relacao) ? relacao[0] : relacao
  return localizacao?.nome ?? undefined
}
