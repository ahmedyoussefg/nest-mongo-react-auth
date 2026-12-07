import type { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <main className="page-shell">
      <section className="auth-card" aria-labelledby="auth-heading">
        <header className="auth-header">
          <div className="brand-mark">latch</div>
          <h1 id="auth-heading" className="auth-title">
            {title}
          </h1>
          <p className="auth-subtitle">{subtitle}</p>
        </header>

        {children}

        <footer className="auth-footer">{footer}</footer>
      </section>
    </main>
  );
}
