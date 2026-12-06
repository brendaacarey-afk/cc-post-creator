import { Link } from "react-router";

export function NotFound({ message = "This page doesn't exist or has moved." }: { message?: string }) {
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <div className="eyebrow">Not found</div>
      <h1 className="mt-3 text-3xl font-black tracking-tight">Nothing here</h1>
      <p className="mt-3 text-ink-600">{message}</p>
      <Link to="/" className="btn btn-dark mt-8">
        Go home →
      </Link>
    </div>
  );
}
