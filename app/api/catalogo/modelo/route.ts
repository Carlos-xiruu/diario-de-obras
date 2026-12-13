import { NextResponse } from 'next/server'
import { gerarPlanilhaModelo } from '@/lib/importacao-aedifica.mjs'
import { requireAuthorizedUser } from '@/lib/supabase-server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const { error } = await requireAuthorizedUser()
  if (error) return NextResponse.json({ error }, { status: 403 })
  const planilha = await gerarPlanilhaModelo()
  return new NextResponse(new Uint8Array(planilha), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="modelo-pecas.xlsx"',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
