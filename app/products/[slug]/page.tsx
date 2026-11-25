import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct, getProducts, getSiteConfig } from "@/lib/data";
import MarkCard from "@/components/MarkCard";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = true;

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Продукт не найден" };
  return {
    title: product.name,
    description: product.shortDescription,
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const site = await getSiteConfig();
  const subject = encodeURIComponent(`Запрос на поставку: ${product.name}`);

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-10 sm:py-14">
          <nav aria-label="Хлебные крошки" className="text-sm text-muted">
            <Link href="/" className="transition-colors hover:text-brand">
              Главная
            </Link>
            <span className="mx-2">/</span>
            <span className="text-fg">{product.name}</span>
          </nav>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{product.name}</h1>
          <p className="mt-4 max-w-3xl leading-relaxed text-muted">{product.description}</p>
        </div>
      </section>

      <section className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_300px]">
        <div>
          <h2 className="text-xl font-bold sm:text-2xl">
            Марки и цены{" "}
            <span className="text-sm font-normal text-muted">
              (цены указаны за тонну)
            </span>
          </h2>
          <div className="mt-6 space-y-6">
            {product.marks.map((mark) => (
              <MarkCard key={mark.slug} mark={mark} contacts={site.contacts} />
            ))}
          </div>

          {product.sections.length > 0 && (
            <div className="mt-12 space-y-8">
              {product.sections.map((section) => (
                <div key={section.title}>
                  <h2 className="text-lg font-bold sm:text-xl">{section.title}</h2>
                  <div className="mt-1 h-1 w-12 bg-brand" />
                  <p className="mt-3 leading-relaxed text-muted">{section.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="h-fit rounded-lg border border-line bg-surface p-6 lg:sticky lg:top-24">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Отдел продаж</p>
          <a
            href={`tel:${site.contacts.phoneHref}`}
            className="mt-2 block text-xl font-bold transition-colors hover:text-brand"
          >
            {site.contacts.phone}
          </a>
          <a
            href={`mailto:${site.contacts.email}`}
            className="mt-1 block text-sm transition-colors hover:text-brand"
          >
            {site.contacts.email}
          </a>
          <p className="mt-3 text-xs text-muted">{site.contacts.hours}</p>
          <a
            href={`mailto:${site.contacts.email}?subject=${subject}`}
            className="mt-5 block rounded-md bg-brand px-4 py-3 text-center text-sm font-semibold text-ink transition-opacity hover:opacity-90"
          >
            Купить {product.name.toLowerCase()}
          </a>
          <a
            href={`tel:${site.contacts.phoneHref}`}
            className="mt-3 block rounded-md border border-line bg-bg px-4 py-3 text-center text-sm font-medium transition-colors hover:border-brand hover:bg-brand hover:text-ink"
          >
            Позвонить
          </a>
        </aside>
      </section>
    </>
  );
}
