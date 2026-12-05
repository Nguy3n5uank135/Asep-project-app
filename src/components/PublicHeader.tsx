import Link from "next/link";

export default function PublicHeader({ backHome = false }: { backHome?: boolean }) {
  return (
    <header className="flex h-[68px] items-center justify-between bg-brand px-6 sm:px-12">
      <div>
        {backHome && (
          <Link href="/" className="text-lg font-medium text-white/95 hover:text-white">
            ← Reconnect
          </Link>
        )}
      </div>
      <nav className="flex items-center gap-6 text-lg font-medium text-white sm:gap-12 sm:text-xl">
        <Link href="/create" className="transition hover:opacity-80">
          Create
        </Link>
        <Link href="/signin" className="transition hover:opacity-80">
          Sign in
        </Link>
        <Link href="/signup" className="transition hover:opacity-80">
          Sign up
        </Link>
      </nav>
    </header>
  );
}
