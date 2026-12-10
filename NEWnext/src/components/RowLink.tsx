'use client';

import { useRouter } from 'next/navigation';

/** A table row you can click anywhere on, except on its own buttons and links. */
export default function RowLink({ href, children }: { href: string | null; children: React.ReactNode }) {
  const router = useRouter();
  if (!href) return <tr>{children}</tr>;
  return (
    <tr
      data-href={href}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest('a, button, form')) router.push(href);
      }}
    >
      {children}
    </tr>
  );
}
