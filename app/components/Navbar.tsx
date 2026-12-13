"use client";
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { IconBuilding, IconChart, IconHistory, IconLogout } from './icons';
import { cx } from './ui';

const links = [
  { href: '/', label: 'Obras', icon: IconBuilding, match: (path: string) => path === '/' || path.startsWith('/obras') || path.startsWith('/nova-obra') || path.startsWith('/diario') },
  { href: '/historico', label: 'Histórico', icon: IconHistory, match: (path: string) => path.startsWith('/historico') || path.startsWith('/visualizar') || path.startsWith('/editar') },
  { href: '/dashboard', label: 'Dashboard', icon: IconChart, match: (path: string) => path.startsWith('/dashboard') },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  if (pathname === '/login') return null;

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  };

  return (
    <nav className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur print:hidden">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-800 text-sm font-bold text-white ring-1 ring-inset ring-brand-500/40">A</span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-ink">Diário de Obras</span>
            <span className="hidden text-[11px] text-ink-subtle sm:block">Aedifica · Montagem de pré-moldados</span>
          </span>
        </Link>

        <div className="flex items-center gap-1">
          {links.map(({ href, label, icon: Icon, match }) => {
            const active = match(pathname);
            return (
              <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={cx('flex h-9 items-center gap-2 rounded-md px-2.5 text-sm font-medium transition-colors', active ? 'bg-surface-2 text-ink' : 'text-ink-muted hover:bg-surface hover:text-ink')}>
                <Icon size={17} />
                <span className="hidden sm:inline">{label}</span>
                <span className="sr-only sm:hidden">{label}</span>
              </Link>
            );
          })}
          <span className="mx-1.5 h-5 w-px bg-line" aria-hidden="true" />
          <button onClick={handleLogout} className="flex h-9 items-center gap-2 rounded-md px-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-red-500/10 hover:text-red-300">
            <IconLogout size={17} />
            <span className="hidden sm:inline">Sair</span>
            <span className="sr-only sm:hidden">Sair</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
