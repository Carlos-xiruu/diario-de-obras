"use client";
import { useState } from 'react';
import { Alert, Button, Field, inputClass } from '../components/ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErro(null);

    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      window.location.href = '/';
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Não foi possível entrar.';
      setErro(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,var(--color-brand-950),transparent_60%)] p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-800 text-lg font-bold text-white ring-1 ring-inset ring-brand-500/40">A</span>
          <h1 className="mt-4 text-xl font-semibold text-ink">Diário de Obras</h1>
          <p className="mt-1 text-sm text-ink-muted">Entre com sua conta para continuar</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4 rounded-xl border border-line bg-surface p-6 shadow-xl shadow-black/30">
          {erro && <Alert tone="error">{erro}</Alert>}
          <Field label="E-mail">
            <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Senha">
            <input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
          </Field>
          <Button type="submit" block size="lg" loading={loading}>{loading ? 'Entrando...' : 'Entrar'}</Button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-subtle">Acesso restrito a colaboradores autorizados.</p>
      </div>
    </main>
  );
}
