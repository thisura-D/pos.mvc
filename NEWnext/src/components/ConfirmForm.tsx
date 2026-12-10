'use client';

/** A form that asks "are you sure?" before submitting (used for deletes). */
export default function ConfirmForm({ action, message, className, children }: {
  action: (formData: FormData) => void | Promise<void>;
  message: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <form action={action} className={className} onSubmit={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </form>
  );
}
