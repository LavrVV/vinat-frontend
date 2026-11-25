import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-6xl font-bold text-brand">404</p>
      <h1 className="mt-4 text-2xl font-bold">Страница не найдена</h1>
      <p className="mt-2 max-w-md text-muted">
        Такой страницы не существует — возможно, продукт был переименован.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-md bg-brand px-6 py-3 text-sm font-semibold text-ink transition-opacity hover:opacity-90"
      >
        На главную
      </Link>
    </div>
  );
}
