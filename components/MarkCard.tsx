import type { Contacts, Mark } from "@/lib/types";

export default function MarkCard({ mark, contacts }: { mark: Mark; contacts: Contacts }) {
  const subject = encodeURIComponent(`Запрос на приобретение марки ${mark.name}`);
  const body = encodeURIComponent(
    `Здравствуйте! Интересует марка ${mark.name} (${mark.price.toLocaleString("ru-RU")} ${mark.priceCurrency}/${mark.priceUnit}).\n\nОбъём поставки: \nАдрес доставки: `,
  );

  return (
    <article className="rounded-lg border border-line bg-surface p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">{mark.name}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">{mark.description}</p>
        </div>
        <div className="rounded-md bg-brand px-4 py-2 text-right text-ink">
          <p className="text-lg font-bold leading-tight">
            {mark.price.toLocaleString("ru-RU")} {mark.priceCurrency}
          </p>
          <p className="text-xs font-medium leading-tight">за {mark.priceUnit}</p>
        </div>
      </div>

      <dl className="mt-5 grid gap-x-6 gap-y-2 border-t border-line pt-4 text-sm sm:grid-cols-2">
        {mark.characteristics.map((c) => (
          <div key={c.name} className="flex justify-between gap-4">
            <dt className="text-muted">{c.name}</dt>
            <dd className="text-right font-medium">
              {c.value}
              {c.unit ? ` ${c.unit}` : ""}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex flex-wrap gap-3">
        {mark.pdf && (
          <a
            href={mark.pdf}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md border border-red-600 px-4 py-2 text-sm font-medium text-red-600 transition-colors bg-bg hover:bg-red-600 hover:text-white"
          >
            Паспорт PDF
          </a>
        )}
        <a
          href={`mailto:${contacts.email}?subject=${subject}&body=${body}`}
          className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-ink transition-opacity hover:opacity-90"
        >
          Написать нам
        </a>
        <a
          href={`tel:${contacts.phoneHref}`}
          className="rounded-md border border-line bg-bg px-4 py-2 text-sm font-medium transition-colors hover:border-brand hover:bg-brand hover:text-ink"
        >
          {contacts.phone}
        </a>
      </div>
    </article>
  );
}
