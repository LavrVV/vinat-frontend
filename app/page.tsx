import Link from "next/link";
import Image from "next/image";
import { getProducts, getSiteConfig } from "@/lib/data";
import ProductCard from "@/components/ProductCard";

export default async function HomePage() {
  const [site, products] = await Promise.all([getSiteConfig(), getProducts()]);

  return (
    <>
      <section className="bg-hero text-white">
        <div className="container-page flex flex-col items-start gap-8 py-16 sm:py-24">
          <h1 className="max-w-3xl text-3xl font-bold leading-tight sm:text-5xl">
            Полимеры для вашей{" "}
            <span className="text-brand">промышленности</span>
          </h1>
          <p className="max-w-2xl text-base text-white/70 sm:text-lg">
            Поставки полистирола, полиэтилена низкого давления и полипропилена напрямую от
            ведущих производителей. Актуальные цены, паспорта качества на каждую марку.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              href="#products"
              className="rounded-md bg-brand px-6 py-3 text-sm font-semibold text-ink transition-opacity hover:opacity-90"
            >
              Каталог продуктов
            </Link>
            <a
              href={`tel:${site.contacts.phoneHref}`}
              className="rounded-md border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-brand hover:bg-brand hover:text-ink"
            >
              {site.contacts.phone}
            </a>
          </div>
        </div>
      </section>

      <section id="about" className="container-page scroll-mt-20 py-16 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">О компании</h2>
            <div className="mt-4 h-1 w-16 bg-brand" />
          </div>
          <div className="space-y-4 text-muted">
            <p>{site.company.description}</p>
            <p>
              Каждая партия сопровождается паспортом качества. Мы помогаем подобрать марку под
              вашу технологию переработки и организуем доставку на производство.
            </p>
          </div>
        </div>
      </section>

      <section
        id="products"
        className="scroll-mt-20 border-y border-line bg-surface py-16 sm:py-20"
      >
        <div className="container-page">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">Продукты</h2>
              <div className="mt-4 h-1 w-16 bg-brand" />
            </div>
            <p className="text-sm text-muted">Цены указаны за тонну, актуальны при заказе от 20 т</p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.filter((p) => p.visible !== false).map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="container-page">
          <h2 className="text-center text-xl font-semibold sm:text-2xl">Наши партнёры</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {site.partners.map((p) => (
              <div
                key={p.name}
                className="flex flex-col items-center rounded-lg border border-line bg-surface p-6 text-center"
              >
                {p.logo ? (
                  <div className="relative mb-4 h-20 w-full">
                    <Image
                      src={p.logo}
                      alt={p.name}
                      fill
                      sizes="(min-width: 640px) 50vw, 100vw"
                      className={`object-contain p-4 ${p.logoDark ? "dark:hidden" : ""}`}
                      unoptimized
                    />
                    {p.logoDark ? (
                      <Image
                        src={p.logoDark}
                        alt={p.name}
                        fill
                        sizes="(min-width: 640px) 50vw, 100vw"
                        className="hidden object-contain p-4 dark:block"
                        unoptimized
                      />
                    ) : null}
                  </div>
                ) : (
                  <p className="text-2xl font-bold tracking-wide">{p.name}</p>
                )}
                <p className="mt-2 text-sm text-muted">{p.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contacts" className="scroll-mt-20 border-t border-line bg-surface py-16 sm:py-20">
        <div className="container-page">
          <h2 className="text-2xl font-bold sm:text-3xl">Контакты</h2>
          <div className="mt-4 h-1 w-16 bg-brand" />
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-line bg-bg p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Телефон</p>
              <a
                href={`tel:${site.contacts.phoneHref}`}
                className="mt-2 block text-lg font-semibold transition-colors hover:text-brand"
              >
                {site.contacts.phone}
              </a>
            </div>
            <div className="rounded-lg border border-line bg-bg p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Почта</p>
              <a
                href={`mailto:${site.contacts.email}`}
                className="mt-2 block text-lg font-semibold transition-colors hover:text-brand"
              >
                {site.contacts.email}
              </a>
            </div>
            <div className="rounded-lg border border-line bg-bg p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Адрес</p>
              <p className="mt-2 text-sm leading-relaxed">{site.contacts.address}</p>
            </div>
            <div className="rounded-lg border border-line bg-bg p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Часы работы</p>
              <p className="mt-2 text-sm leading-relaxed">{site.contacts.hours}</p>
            </div>
          </div>
          <a
            href={`mailto:${site.contacts.email}?subject=${encodeURIComponent("Запрос на поставку полимеров")}`}
            className="mt-8 inline-block rounded-md bg-brand px-6 py-3 text-sm font-semibold text-ink transition-opacity hover:opacity-90"
          >
            Написать в отдел продаж
          </a>
        </div>
      </section>
    </>
  );
}
