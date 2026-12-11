import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="panel">
      <div className="empty-state">
        <i className="bi bi-signpost-split"></i>
        <h1 className="h4">Page not found</h1>
        <p>That page or record does not exist.</p>
        <Link href="/" className="btn btn-primary">Back to dashboard</Link>
      </div>
    </div>
  );
}
