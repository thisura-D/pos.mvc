import { Suspense } from 'react';
import Sidebar from './Sidebar';
import Flash from './Flash';
import { appConfig } from '@/lib/config';
import type { FlashMessage } from '@/lib/flash';
import { today } from '@/lib/format';
import type { AppUser } from '@/lib/services/users';
import { ROLE_LABELS } from '@/lib/validation';

/** Sidebar + flash message + page content. Used by every signed-in page. */
export default function Shell({ user, flash = null, children }: { user: AppUser; flash?: FlashMessage | null; children: React.ReactNode }) {
  return (
    <Sidebar
      shopName={appConfig.shopName}
      today={today()}
      user={{ fullName: user.fullName, roleLabel: ROLE_LABELS[user.role], isManager: user.role === 'MANAGER' }}
    >
      <Suspense fallback={null}><Flash message={flash} /></Suspense>
      {children}
    </Sidebar>
  );
}
