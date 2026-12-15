import Link from "next/link";

export default function Forbidden() {
  return (
    <main className="mx-auto max-w-md flex-1 p-10 text-center">
      <h1 className="h1">Access denied</h1>
      <p className="muted mt-2">Your account does not have permission to view this page.</p>
      <Link className="btn mt-4" href="/">Go home</Link>
    </main>
  );
}
