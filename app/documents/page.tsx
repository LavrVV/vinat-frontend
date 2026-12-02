import type { Metadata } from "next";
import Link from "next/link";
import { getDocuments } from "@/lib/data";

export const metadata: Metadata = {
  title: "Документация",
  description:
    "Документы VINAT: сертификаты, паспорта качества, реквизиты и другая справочная информация для скачивания.",
};

export default async function DocumentsPage() {
  const documents = await getDocuments();
  const published = documents.filter((d) => d.pdf);

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-10 sm:py-14">
          <nav aria-label="Хлебные крошки" className="text-sm text-muted">
            <Link href="/" className="transition-colors hover:text-brand">
              Главная
            </Link>
            <span className="mx-2">/</span>
            <span className="text-fg">Документация</span>
          </nav>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Документация</h1>
          <p className="mt-4 max-w-3xl leading-relaxed text-muted">
            Сертификаты, паспорта качества и справочные материалы. Все файлы доступны для
            скачивания в формате PDF.
          </p>
        </div>
      </section>

      <section className="container-page py-12">
        {published.length > 0 ? (
          <div className="space-y-6">
            {published.map((doc) => (
              <article
                key={doc.slug}
                id={doc.slug}
                className="scroll-mt-20 rounded-lg border border-line bg-surface p-6"
              >
                <h2 className="text-lg font-bold">
                  <a href={`#${doc.slug}`} className="transition-colors hover:text-brand">
                    {doc.title}
                  </a>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{doc.description}</p>
                <a
                  href={doc.pdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-block rounded-md border border-red-600 px-4 py-2 text-sm font-medium text-red-600 transition-colors bg-bg hover:bg-red-600 hover:text-white"
                >
                  Открыть PDF
                </a>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-muted">Документы пока не опубликованы.</p>
        )}
      </section>
    </>
  );
}
