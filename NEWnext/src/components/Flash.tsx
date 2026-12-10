'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { FlashMessage } from '@/lib/flash';

/**
 * Shows a message the server passed in (after a save or delete) on the page it
 * arrived with, deletes the cookie, and hides it once you move to another page.
 */
export default function Flash({ message }: { message: FlashMessage | null }) {
  const url = usePathname() + '?' + useSearchParams().toString();
  const [shown, setShown] = useState<{ message: FlashMessage; url: string } | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);

  if (message && message.id !== lastId) { // a new message arrived with this render
    setLastId(message.id);
    setShown({ message, url });
  }

  useEffect(() => {
    if (message) document.cookie = 'pos_flash=; Max-Age=0; path=/';
  }, [message]);

  if (!shown || shown.url !== url) return null;
  const ok = shown.message.type === 'success';
  return (
    <div className={`alert ${ok ? 'alert-success' : 'alert-danger'} alert-dismissible fade show`} role="alert">
      <i className={`bi ${ok ? 'bi-check-circle' : 'bi-exclamation-triangle'} me-2`}></i>
      <span>{shown.message.text}</span>
      <button type="button" className="btn-close" aria-label="Close" onClick={() => setShown(null)}></button>
    </div>
  );
}
