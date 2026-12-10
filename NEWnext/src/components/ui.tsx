import Link from 'next/link';
import type { Page } from '@/lib/services/page';

export function EmptyState({ icon, message }: { icon: string; message: string }) {
  return (
    <div className="empty-state">
      <i className={`bi ${icon}`}></i>
      <p>{message}</p>
    </div>
  );
}

/** Search box at the top of list pages. A plain GET form, so it works without JavaScript. */
export function SearchBox({ action, placeholder, q }: { action: string; placeholder: string; q: string }) {
  return (
    <form action={action} method="get" className="search-box" role="search">
      <i className="bi bi-search"></i>
      <input type="search" name="q" className="form-control" defaultValue={q} placeholder={placeholder} aria-label={placeholder} />
    </form>
  );
}

export function Pager({ page, url, q }: { page: Page<unknown>; url: string; q: string }) {
  if (page.totalPages <= 1) return null;
  const href = (n: number) => `${url}?page=${n}${q ? `&q=${encodeURIComponent(q)}` : ''}`;
  const first = page.number * page.size + 1;
  const last = page.number * page.size + page.content.length;
  const isFirst = page.number <= 0;
  const isLast = page.number >= page.totalPages - 1;
  return (
    <nav className="d-flex justify-content-between align-items-center mt-3">
      <small className="text-muted">Showing {first}–{last} of {page.totalElements}</small>
      <ul className="pagination pagination-sm mb-0">
        <li className={`page-item${isFirst ? ' disabled' : ''}`}><Link className="page-link" href={href(page.number - 1)}>Previous</Link></li>
        {Array.from({ length: page.totalPages }, (_, i) => (
          <li key={i} className={`page-item${i === page.number ? ' active' : ''}`}>
            <Link className="page-link" href={href(i)}>{i + 1}</Link>
          </li>
        ))}
        <li className={`page-item${isLast ? ' disabled' : ''}`}><Link className="page-link" href={href(page.number + 1)}>Next</Link></li>
      </ul>
    </nav>
  );
}

export function PageHead({ title, subtitle, back, children }: {
  title: string;
  subtitle?: React.ReactNode;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        {back && <Link href={back.href} className="small text-decoration-none"><i className="bi bi-arrow-left"></i> {back.label}</Link>}
        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/** Input + its error message, with Bootstrap's red outline when invalid. */
export function Field({ label, name, error, hint, className = 'col-md-4', children }: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label className="form-label" htmlFor={name}>{label}</label>
      {children}
      {hint && <div className="form-text">{hint}</div>}
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  );
}

export const invalid = (error: string | undefined, base = 'form-control') => (error ? `${base} is-invalid` : base);
