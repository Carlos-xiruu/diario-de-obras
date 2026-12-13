export const dynamic = 'force-dynamic';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { Alert, EmptyState, Page, PageHeader, StatusBadge } from '../components/ui';
import { IconArrowLeft, IconCalendar, IconCloud, IconFileText, IconMapPin } from '../components/icons';

export default async function Historico() {
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
      },
    }
  );

  const { data: registros, error } = await supabase
    .from('diarios')
    .select('*')
    .order('data_registro', { ascending: false });

  return (
    <Page width="md">
      <PageHeader back={{ href: '/', label: 'Obras' }} eyebrow="Documentos salvos" title="Histórico de diários" description={registros?.length ? `${registros.length} diário(s) registrado(s).` : undefined} />

      {error ? (
        <Alert tone="error">Erro ao carregar histórico: {error.message}</Alert>
      ) : !registros || registros.length === 0 ? (
        <EmptyState icon={<IconFileText size={28} />} title="Nenhum diário registrado ainda" description="Os diários salvos aparecerão nesta lista." />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {registros.map((diario) => (
            <li key={diario.id}>
              <Link href={`/visualizar/${diario.id}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-2/60">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-medium text-ink">{diario.obra || 'Obra sem nome'}</h2>
                    <StatusBadge status={diario.montagem_status} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted">
                    <span className="flex items-center gap-1.5"><IconCalendar size={15} />{diario.data_registro ? diario.data_registro.split('-').reverse().join('/') : 'Data não informada'}</span>
                    <span className="flex items-center gap-1.5"><IconMapPin size={15} />{diario.cidade || 'Cidade não informada'}</span>
                    <span className="flex items-center gap-1.5"><IconCloud size={15} />{diario.clima || 'Clima não informado'}</span>
                  </div>
                </div>
                <span className="hidden shrink-0 items-center gap-1 text-sm font-medium text-brand-300 sm:flex">Abrir relatório<IconArrowLeft size={16} className="rotate-180 transition-transform group-hover:translate-x-0.5" /></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
