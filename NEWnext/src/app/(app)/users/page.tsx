import Link from 'next/link';
import ConfirmForm from '@/components/ConfirmForm';
import { PageHead } from '@/components/ui';
import { requireManager } from '@/lib/auth';
import { allUsers } from '@/lib/services/users';
import { ROLE_LABELS } from '@/lib/validation';
import { toggleUser } from './actions';

export const metadata = { title: 'Users' };

export default async function UsersPage() {
  const me = await requireManager();
  const users = await allUsers();

  return (
    <>
      <PageHead title="Users" subtitle="Who can log in, and what they can do.">
        <Link href="/users/new" className="btn btn-primary"><i className="bi bi-person-plus me-1"></i> Add user</Link>
      </PageHead>

      <div className="panel">
        <div className="table-responsive">
          <table className="table">
            <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="fw-medium">
                    <span>{u.fullName}</span>
                    {u.username === me.username && <span className="badge badge-walkin ms-1">You</span>}
                  </td>
                  <td className="code">{u.username}</td>
                  <td><span className={`badge ${u.role === 'MANAGER' ? 'badge-role-manager' : 'badge-walkin'}`}>{ROLE_LABELS[u.role]}</span></td>
                  <td>{u.enabled ? <span className="badge badge-ok">Active</span> : <span className="badge badge-low">Disabled</span>}</td>
                  <td className="text-end text-nowrap">
                    <Link href={`/users/${u.id}/edit`} className="btn btn-sm btn-outline-secondary btn-icon" title="Edit"><i className="bi bi-pencil"></i></Link>
                    <Link href={`/users/${u.id}/password`} className="btn btn-sm btn-outline-secondary btn-icon ms-1" title="Change password"><i className="bi bi-key"></i></Link>
                    {u.username !== me.username && (
                      <ConfirmForm action={toggleUser.bind(null, u.id)} className="d-inline ms-1"
                                   message={u.enabled ? `Disable ${u.username}? They won't be able to log in.` : `Let ${u.username} log in again?`}>
                        <button className={`btn btn-sm btn-icon ${u.enabled ? 'btn-outline-danger' : 'btn-outline-primary'}`} title={u.enabled ? 'Disable' : 'Enable'}>
                          <i className={`bi ${u.enabled ? 'bi-person-slash' : 'bi-person-check'}`}></i>
                        </button>
                      </ConfirmForm>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-muted small mt-3">
        <strong>Cashier:</strong> sales, orders, customers (add/edit), view items.{' '}
        <strong>Manager:</strong> everything, plus editing items and prices, deleting, and managing users.
      </p>
    </>
  );
}
