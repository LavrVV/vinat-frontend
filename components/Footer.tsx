import Link from "next/link";
import { getProducts, getSiteConfig } from "@/lib/data";

export default async function Footer() {
  const [site, products] = await Promise.all([getSiteConfig(), getProducts()]);

  return (
    <footer className="border-t border-line bg-surface">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="text-lg font-bold tracking-wide">
            VINAT<span className="text-brand">.</span>
          </p>
          <p className="mt-2 max-w-xs text-sm text-muted">
            Поставки полимерного сырья: полистирол, ПВД, ПНД, полипропилен.
          </p>
        </div>

        <nav aria-label="Продукты в подвале">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Продукты</p>
          <ul className="mt-3 space-y-2">
            {products.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/products/${p.slug}`}
                  className="text-sm transition-colors hover:text-brand"
                >
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Контакты</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a href={`tel:${site.contacts.phoneHref}`} className="transition-colors hover:text-brand">
                {site.contacts.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${site.contacts.email}`} className="transition-colors hover:text-brand">
                {site.contacts.email}
              </a>
            </li>
            <li className="text-muted">{site.contacts.hours}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-4">
        <p className="container-page text-xs text-muted">
          © {new Date().getFullYear()} VINAT. Все права защищены. Информация на сайте не является
          публичной офертой.
        </p>
      </div>
    </footer>
  );
}
