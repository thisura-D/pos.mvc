'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { logout } from '@/app/login/actions';

type Props = {
  shopName: string;
  today: string;
  user: { fullName: string; roleLabel: string; isManager: boolean };
  children: React.ReactNode;
};

const NAV = [
  { href: '/', label: 'Dashboard', icon: 'bi-speedometer2', match: (p: string) => p === '/' },
  { href: '/orders', label: 'Orders', icon: 'bi-receipt', match: (p: string) => p === '/orders' || /^\/orders\/\d/.test(p) },
  { href: '/customers', label: 'Customers', icon: 'bi-people', match: (p: string) => p.startsWith('/customers') },
  { href: '/items', label: 'Items', icon: 'bi-box-seam', match: (p: string) => p.startsWith('/items') },
];

/** The dark sidebar plus the phone top bar. On phones the sidebar slides in. */
export default function Sidebar({ shopName, today, user, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]); // close after following a link

  const nav = user.isManager
    ? [...NAV, { href: '/users', label: 'Users', icon: 'bi-person-gear', match: (p: string) => p.startsWith('/users') }]
    : NAV;

  return (
    <div className="app">
      <aside className={`sidebar offcanvas-lg offcanvas-start${open ? ' show' : ''}`} tabIndex={-1} id="sidebar" aria-labelledby="brand">
        <div className="sidebar-brand" id="brand">
          <span className="brand-mark"><i className="bi bi-shop"></i></span>
          <span>{shopName}</span>
          <button type="button" className="btn-close btn-close-white ms-auto d-lg-none" aria-label="Close" onClick={() => setOpen(false)}></button>
        </div>
        <Link href="/orders/new" className="btn btn-sale w-100 mb-4">
          <i className="bi bi-plus-lg me-1"></i> New sale
        </Link>
        <nav className="sidebar-nav">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={n.match(pathname) ? 'active' : undefined}>
              <i className={`bi ${n.icon}`}></i> {n.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="sidebar-user">
            <span className="avatar"><i className="bi bi-person"></i></span>
            <div className="flex-grow-1 min-w-0">
              <div className="name text-truncate">{user.fullName}</div>
              <div className="role">{user.roleLabel}</div>
            </div>
            <form action={logout}>
              <button type="submit" className="btn btn-link p-0 sidebar-logout" title="Sign out" aria-label="Sign out">
                <i className="bi bi-box-arrow-right"></i>
              </button>
            </form>
          </div>
          <div className="mt-3">{today}</div>
        </div>
      </aside>
      {open && <div className="offcanvas-backdrop fade show d-lg-none" onClick={() => setOpen(false)}></div>}

      <div className="main">
        <header className="topbar d-lg-none">
          <button className="btn btn-link text-dark p-0" type="button" aria-controls="sidebar" aria-label="Menu" onClick={() => setOpen(true)}>
            <i className="bi bi-list fs-3"></i>
          </button>
          <span className="fw-semibold">{shopName}</span>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
