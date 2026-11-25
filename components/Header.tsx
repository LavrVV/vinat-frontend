"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";

interface NavProduct {
  slug: string;
  name: string;
  visible?: boolean;
}

export default function Header({ products }: { products: NavProduct[] }) {
  const [open, setOpen] = useState(false);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();

  const closeProductsMenu = () => {
    detailsRef.current?.removeAttribute("open");
  };

  useEffect(() => {
    closeProductsMenu();
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="VINAT — на главную" className="shrink-0">
          <Image
            src="/logo/vinat-logo-horizontal-light.svg"
            alt="VINAT — Полимеры"
            width={150}
            height={44}
            className="h-11 w-auto dark:hidden"
            unoptimized
            priority
          />
          <Image
            src="/logo/vinat-logo-horizontal-dark.svg"
            alt="VINAT — Полимеры"
            width={150}
            height={44}
            className="hidden h-11 w-auto dark:block"
            unoptimized
            priority
          />
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Основная навигация">
          <details ref={detailsRef} className="group relative">
            <summary className="cursor-pointer list-none text-sm font-medium transition-colors hover:text-brand">
              Продукты
            </summary>
            <ul className="absolute right-0 top-full mt-2 w-64 rounded-lg border border-line bg-bg p-2 shadow-xl">
              {products.filter((p) => p.visible !== false).map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/products/${p.slug}`}
                    onClick={closeProductsMenu}
                    className="block rounded-md px-3 py-2 text-sm transition-colors hover:bg-surface hover:text-brand"
                  >
                    {p.name}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
          <Link href="/#about" className="text-sm font-medium transition-colors hover:text-brand">
            О компании
          </Link>
          <Link href="/documents" className="text-sm font-medium transition-colors hover:text-brand">
            Документация
          </Link>
          <Link href="/#contacts" className="text-sm font-medium transition-colors hover:text-brand">
            Контакты
          </Link>
          <ThemeToggle />
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Закрыть меню" : "Открыть меню"}
            aria-expanded={open}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-line"
          >
            <span className="text-lg leading-none">{open ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>

      {open && (
        <nav
          className="border-t border-line bg-bg md:hidden"
          aria-label="Мобильная навигация"
        >
          <div className="container-page py-3">
            <p className="px-1 pb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              Продукты
            </p>
            <ul className="rounded-lg border border-line bg-surface p-1">
              {products.filter((p) => p.visible !== false).map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/products/${p.slug}`}
                    onClick={() => setOpen(false)}
                    className="block rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-bg hover:text-brand"
                  >
                    {p.name}
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="mt-3">
              <li className="border-b border-line">
                <Link
                  href="/#about"
                  onClick={() => setOpen(false)}
                  className="block py-3 text-sm font-medium"
                >
                  О компании
                </Link>
              </li>
              <li className="border-b border-line">
                <Link
                  href="/documents"
                  onClick={() => setOpen(false)}
                  className="block py-3 text-sm font-medium"
                >
                  Документация
                </Link>
              </li>
              <li>
                <Link
                  href="/#contacts"
                  onClick={() => setOpen(false)}
                  className="block py-3 text-sm font-medium"
                >
                  Контакты
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      )}
    </header>
  );
}
