import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Titulo({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="pt-5 pb-3">
      <h1 className="text-2xl font-bold text-cancha-oscuro">{children}</h1>
      {sub && <p className="mt-1 text-sm text-stone-600">{sub}</p>}
    </header>
  );
}

export function Tarjeta({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-stone-200 bg-white p-4 shadow-sm ${className}`}>{children}</section>;
}

type Variante = 'primario' | 'secundario' | 'peligro';
const VARIANTES: Record<Variante, string> = {
  primario: 'bg-cancha text-white active:bg-cancha-oscuro disabled:bg-stone-300',
  secundario: 'bg-white text-cancha-oscuro border border-cancha/40 active:bg-cancha-claro disabled:text-stone-400',
  peligro: 'bg-white text-debe border border-debe/40 active:bg-debe-fondo',
};

export function Boton({
  variante = 'primario',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-12 rounded-xl px-4 py-3 text-base font-semibold transition-colors disabled:cursor-not-allowed ${VARIANTES[variante]} ${className}`}
    />
  );
}

export function Aviso({ children, tipo = 'info' }: { children: ReactNode; tipo?: 'info' | 'error' }) {
  return (
    <p
      role={tipo === 'error' ? 'alert' : 'status'}
      className={`rounded-xl px-3 py-2 text-sm ${tipo === 'error' ? 'bg-debe-fondo text-debe' : 'bg-pechera-claro text-stone-800'}`}
    >
      {children}
    </p>
  );
}

/** Nivel como pelotitas: ●●●○○ */
export function Pelotitas({ nivel }: { nivel: number }) {
  return (
    <span className="tracking-tight text-cancha" aria-label={`nivel ${nivel} de 5`}>
      {'●'.repeat(nivel)}
      <span className="text-stone-300">{'●'.repeat(5 - nivel)}</span>
    </span>
  );
}
