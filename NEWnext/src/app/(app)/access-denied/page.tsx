import Link from 'next/link';

export const metadata = { title: 'Not allowed' };

export default function AccessDenied() {
  return (
    <div className="panel">
      <div className="empty-state">
        <i className="bi bi-shield-lock"></i>
        <h1 className="h4">Managers only</h1>
        <p>Your login doesn&apos;t have permission for that. Ask a manager.</p>
        <Link href="/" className="btn btn-primary">Back to dashboard</Link>
      </div>
    </div>
  );
}
