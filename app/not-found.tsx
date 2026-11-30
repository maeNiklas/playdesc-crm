import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="login">
      <h1>Hittades inte</h1>
      <p className="muted">Posten finns inte eller har tagits bort.</p>
      <Link href="/" className="btn">Till översikten</Link>
    </main>
  );
}
