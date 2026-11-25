"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  Characteristic,
  DocumentItem,
  Mark,
  Product,
  ProductSection,
  SiteConfig,
} from "@/lib/types";

interface Props {
  products: Product[];
  site: SiteConfig;
  documents: DocumentItem[];
}

type Status = { type: "ok" | "error"; msg: string } | null;

const inputCls =
  "w-full rounded-md border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-brand";
const labelCls = "block text-xs font-semibold uppercase tracking-wide text-muted";
const btnSecondary =
  "rounded-md border border-line px-3 py-1.5 text-xs font-medium transition-colors hover:border-brand hover:text-brand";
const btnPrimary =
  "rounded-md bg-brand px-4 py-2 text-sm font-semibold text-ink transition-opacity hover:opacity-90 disabled:opacity-50";

function newMark(index: number): Mark {
  return {
    slug: `new-mark-${index + 1}`,
    name: "Новая марка",
    description: "",
    price: 0,
    priceCurrency: "₽",
    priceUnit: "т",
    characteristics: [],
    pdf: undefined,
  };
}

function newDocument(index: number): DocumentItem {
  return {
    slug: `new-document-${index + 1}`,
    title: "Новый документ",
    description: "",
    pdf: undefined,
  };
}

export default function AdminPanel({ products, site, documents }: Props) {
  const router = useRouter();
  const storeRef = useRef(products);
  const siteRef = useRef(site);
  const docsRef = useRef(documents);

  const [tab, setTab] = useState<"products" | "contacts" | "documents">("products");
  const [activeIdx, setActiveIdx] = useState(0);
  const [draft, setDraft] = useState<Product>(() => structuredClone(products[0]));
  const [siteDraft, setSiteDraft] = useState<SiteConfig>(() => structuredClone(site));
  const [docsDraft, setDocsDraft] = useState<DocumentItem[]>(() => structuredClone(documents));
  const [status, setStatus] = useState<Status>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingMark, setUploadingMark] = useState<number | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState<number | null>(null);

  const selectProduct = (i: number) => {
    if (i === activeIdx) return;
    if (
      !window.confirm("Переключить продукт? Несохранённые изменения будут потеряны.")
    ) {
      return;
    }
    setActiveIdx(i);
    setDraft(structuredClone(storeRef.current[i]));
    setStatus(null);
  };

  const setProduct = (patch: Partial<Product>) =>
    setDraft((d) => ({ ...d, ...patch }));

  const setMark = (i: number, patch: Partial<Mark>) =>
    setDraft((d) => ({
      ...d,
      marks: d.marks.map((m, idx) => (idx === i ? { ...m, ...patch } : m)),
    }));

  const setDoc = (i: number, patch: Partial<DocumentItem>) =>
    setDocsDraft((docs) => docs.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));

  const setSection = (i: number, patch: Partial<ProductSection>) =>
    setDraft((d) => ({
      ...d,
      sections: d.sections.map((s, idx) => (idx === i ? { ...s, ...patch } : s)),
    }));

  const setCharacteristic = (markIdx: number, charIdx: number, patch: Partial<Characteristic>) =>
    setDraft((d) => ({
      ...d,
      marks: d.marks.map((m, mi) =>
        mi !== markIdx
          ? m
          : {
              ...m,
              characteristics: m.characteristics.map((c, ci) =>
                ci === charIdx ? { ...c, ...patch } : c,
              ),
            },
      ),
    }));

  const uploadDocPdf = async (idx: number, file: File | undefined) => {
    if (!file) return;
    if (file.type && file.type !== "application/pdf") {
      setStatus({ type: "error", msg: "Нужен файл PDF" });
      return;
    }
    setUploadingDoc(idx);
    setStatus(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "documents");
      fd.append("fileSlug", docsDraft[idx].slug);
      const res = await fetch("/api/admin/upload-pdf", { method: "POST", body: fd });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setStatus({ type: "error", msg: data?.error ?? `Ошибка загрузки (${res.status})` });
        return;
      }
      setDocsDraft((docs) =>
        docs.map((d, i) => (i === idx ? { ...d, pdf: data.path } : d)),
      );
      setStatus({ type: "ok", msg: "PDF загружен. Не забудьте сохранить документы." });
    } catch {
      setStatus({ type: "error", msg: "Ошибка сети" });
    } finally {
      setUploadingDoc(null);
    }
  };

  const uploadPdf = async (markIdx: number, file: File | undefined) => {
    if (!file) return;
    if (file.type && file.type !== "application/pdf") {
      setStatus({ type: "error", msg: "Нужен файл PDF" });
      return;
    }
    setUploadingMark(markIdx);
    setStatus(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", draft.slug);
      fd.append("fileSlug", draft.marks[markIdx].slug);
      const res = await fetch("/api/admin/upload-pdf", { method: "POST", body: fd });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setStatus({ type: "error", msg: data?.error ?? `Ошибка загрузки (${res.status})` });
        return;
      }
      setMark(markIdx, { pdf: data.path });
      setStatus({ type: "ok", msg: "PDF загружен. Не забудьте сохранить продукт." });
    } catch {
      setStatus({ type: "error", msg: "Ошибка сети" });
    } finally {
      setUploadingMark(null);
    }
  };

  const save = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setStatus({ type: "error", msg: data?.error ?? `Ошибка сохранения (${res.status})` });
        return;
      }
      storeRef.current[activeIdx] = draft;
      setStatus({ type: "ok", msg: "Сохранено. Изменения уже на сайте." });
    } catch {
      setStatus({ type: "error", msg: "Ошибка сети" });
    } finally {
      setSaving(false);
    }
  };

  const saveSite = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/site", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(siteDraft),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setStatus({ type: "error", msg: data?.error ?? `Ошибка сохранения (${res.status})` });
        return;
      }
      siteRef.current = siteDraft;
      setStatus({ type: "ok", msg: "Контакты сохранены." });
    } catch {
      setStatus({ type: "error", msg: "Ошибка сети" });
    } finally {
      setSaving(false);
    }
  };

  const saveDocuments = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(docsDraft),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setStatus({ type: "error", msg: data?.error ?? `Ошибка сохранения (${res.status})` });
        return;
      }
      docsRef.current = docsDraft;
      setStatus({ type: "ok", msg: "Документы сохранены." });
    } catch {
      setStatus({ type: "error", msg: "Ошибка сети" });
    } finally {
      setSaving(false);
    }
  };

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="text-2xl font-bold">Админка VINAT</h1>
          <p className="text-sm text-muted">Цены, марки, характеристики, документы и контакты</p>
        </div>
        <button type="button" onClick={logout} className={btnSecondary}>
          Выйти
        </button>
      </div>

      <div className="mt-4 flex gap-2">
        {(
          [
            ["products", "Продукты"],
            ["documents", "Документация"],
            ["contacts", "Компания"],
          ] as const
        ).map(([t, label]) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setStatus(null);
            }}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              tab === t ? "bg-ink text-white" : "border border-line hover:border-brand"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {status && (
        <p
          className={`mt-4 rounded-md border px-4 py-2 text-sm ${
            status.type === "ok"
              ? "border-green-600 text-green-600"
              : "border-red-600 text-red-600"
          }`}
        >
          {status.msg}
        </p>
      )}

      {tab === "products" ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[240px_1fr]">
          <nav className="flex flex-col gap-2" aria-label="Продукты">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs text-muted">Порядок (вниз/вверх) — по позиции в массиве</span>
              <button
                type="button"
                onClick={async () => {
                  setSaving(true);
                  setStatus(null);
                  try {
                    const list = [...storeRef.current];
                    const res = await fetch("/api/admin/products-list", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(list),
                    });
                    const data = await res.json().catch(() => null);
                    if (!res.ok) {
                      setStatus({ type: "error", msg: data?.error ?? "Ошибка" });
                      return;
                    }
                    storeRef.current = list;
                    setStatus({ type: "ok", msg: "Порядок и видимость сохранены" });
                  } catch {
                    setStatus({ type: "error", msg: "Ошибка сети" });
                  } finally {
                    setSaving(false);
                  }
                }}
                disabled={saving}
                className={btnSecondary}
              >
                Сохранить порядок и видимость
              </button>
          </div>
            {storeRef.current.map((p, i) => (
              <div
                key={p.slug}
                className={`flex items-center gap-2 rounded-md border px-2 py-1.5 ${
                  i === activeIdx ? "border-brand bg-brand/10" : "border-line"
                }`}
              >
                <div className="flex flex-col gap-1 pr-1">
                  <button
                    type="button"
                    className="rounded border border-line px-1 text-xs hover:border-brand disabled:opacity-40"
                    onClick={() => {
                      if (i === 0) return;
                      const arr = [...storeRef.current];
                      const [t] = arr.splice(i, 1);
                      arr.splice(i - 1, 0, t);
                      storeRef.current = arr;
                      setDraft(structuredClone(storeRef.current[activeIdx]));
                      setStatus(null);
                    }}
                    disabled={i === 0}
                    aria-label="Переместить вверх"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="rounded border border-line px-1 text-xs hover:border-brand disabled:opacity-40"
                    onClick={() => {
                      if (i === storeRef.current.length - 1) return;
                      const arr = [...storeRef.current];
                      const [t] = arr.splice(i, 1);
                      arr.splice(i + 1, 0, t);
                      storeRef.current = arr;
                      setDraft(structuredClone(storeRef.current[activeIdx]));
                      setStatus(null);
                    }}
                    disabled={i === storeRef.current.length - 1}
                    aria-label="Переместить вниз"
                  >
                    ↓
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => selectProduct(i)}
                  className={`flex-1 text-left text-sm transition-colors ${
                    i === activeIdx ? "font-semibold" : ""
                  }`}
                >
                  {p.name}
                </button>
                <label className="flex items-center gap-1 px-1 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={p.visible !== false}
                    onChange={(e) => {
                      const arr = [...storeRef.current];
                      arr[i] = { ...arr[i], visible: e.target.checked };
                      storeRef.current = arr;
                      setDraft(structuredClone(storeRef.current[activeIdx]));
                      setStatus(null);
                    }}
                  />
                  <span>показ.</span>
                </label>
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                const name = prompt("Название нового продукта:");
                if (!name || !name.trim()) return;
                let slug = name
                  .trim()
                  .toLowerCase()
                  .replace(/ё/g, "e")
                  .replace(/[^a-z0-9\s-]/g, "")
                  .replace(/\s+/g, "-")
                  .replace(/-+/g, "-")
                  .replace(/^-|-$/g, "");
                const slugInput = prompt("Slug для ссылки (латиница, kebab-case):", slug);
                if (slugInput && slugInput.trim()) {
                  slug = slugInput
                    .trim()
                    .toLowerCase()
                    .replace(/ё/g, "e")
                    .replace(/[^a-z0-9\s-]/g, "")
                    .replace(/\s+/g, "-")
                    .replace(/-+/g, "-")
                    .replace(/^-|-$/g, "");
                }
                if (!slug) return;
                if (storeRef.current.some((x) => x.slug === slug)) {
                  alert("Такой slug уже существует");
                  return;
                }
                const newProd = {
                  slug,
                  name: name.trim(),
                  shortDescription: "",
                  description: "",
                  sections: [],
                  marks: [],
                  visible: true,
                };
                const arr = [...storeRef.current, newProd];
                storeRef.current = arr;
                setActiveIdx(arr.length - 1);
                setDraft(structuredClone(newProd));
                setStatus(null);
              }}
              className={btnSecondary + " mt-2"}
            >
              + Новый продукт
            </button>
          </nav>

          <div className="space-y-6 rounded-lg border border-line p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Название</label>
                <input
                  className={inputCls}
                  value={draft.name}
                  onChange={(e) => setProduct({ name: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Слаг (латиница, kebab-case)</label>
                <input
                  className={inputCls}
                  value={draft.slug}
                  onChange={(e) => setProduct({ slug: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Короткое описание (для карточки)</label>
                <textarea
                  className={inputCls}
                  rows={2}
                  value={draft.shortDescription}
                  onChange={(e) => setProduct({ shortDescription: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Описание на странице продукта</label>
                <textarea
                  className={inputCls}
                  rows={4}
                  value={draft.description}
                  onChange={(e) => setProduct({ description: e.target.value })}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wide">Блоки на странице</h2>
                <button
                  type="button"
                  className={btnSecondary}
                  onClick={() =>
                    setProduct({ sections: [...draft.sections, { title: "Новый блок", text: "" }] })
                  }
                >
                  + Блок
                </button>
              </div>
              <div className="mt-3 space-y-3">
                {draft.sections.map((s, i) => (
                  <div key={i} className="rounded-md border border-line p-3">
                    <div className="flex gap-2">
                      <input
                        className={inputCls}
                        value={s.title}
                        onChange={(e) => setSection(i, { title: e.target.value })}
                        placeholder="Заголовок"
                      />
                      <button
                        type="button"
                        className={btnSecondary}
                        onClick={() =>
                          setProduct({ sections: draft.sections.filter((_, idx) => idx !== i) })
                        }
                      >
                        ✕
                      </button>
                    </div>
                    <textarea
                      className={`${inputCls} mt-2`}
                      rows={2}
                      value={s.text}
                      onChange={(e) => setSection(i, { text: e.target.value })}
                      placeholder="Текст блока"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wide">Марки</h2>
                <button
                  type="button"
                  className={btnSecondary}
                  onClick={() =>
                    setProduct({ marks: [...draft.marks, newMark(draft.marks.length)] })
                  }
                >
                  + Марка
                </button>
              </div>
              <div className="mt-3 space-y-4">
                {draft.marks.map((mark, i) => (
                  <div key={i} className="rounded-md border border-line p-4">
                    <div className="flex items-center justify-between gap-3">
                      <input
                        className={`${inputCls} max-w-xs font-semibold`}
                        value={mark.name}
                        onChange={(e) => setMark(i, { name: e.target.value })}
                        placeholder="Название марки"
                      />
                      <button
                        type="button"
                        className={btnSecondary}
                        onClick={() => {
                          if (window.confirm(`Удалить марку «${mark.name}»?`)) {
                            setProduct({ marks: draft.marks.filter((_, idx) => idx !== i) });
                          }
                        }}
                      >
                        Удалить марку
                      </button>
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className={labelCls}>Слаг (для PDF)</label>
                        <input
                          className={inputCls}
                          value={mark.slug}
                          onChange={(e) => setMark(i, { slug: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Цена, ₽</label>
                        <input
                          className={inputCls}
                          type="number"
                          min={0}
                          step={100}
                          value={mark.price}
                          onChange={(e) => setMark(i, { price: Number(e.target.value) })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Валюта</label>
                        <input
                          className={inputCls}
                          value={mark.priceCurrency}
                          onChange={(e) => setMark(i, { priceCurrency: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Единица</label>
                        <input
                          className={inputCls}
                          value={mark.priceUnit}
                          onChange={(e) => setMark(i, { priceUnit: e.target.value })}
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-4">
                        <label className={labelCls}>Описание марки</label>
                        <textarea
                          className={inputCls}
                          rows={2}
                          value={mark.description}
                          onChange={(e) => setMark(i, { description: e.target.value })}
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-4">
                        <label className={labelCls}>Паспорт PDF</label>
                        <div className="mt-1 flex flex-wrap items-center gap-3">
                          <label
                            className={`${btnSecondary} ${
                              uploadingMark === i ? "cursor-wait opacity-60" : "cursor-pointer"
                            }`}
                          >
                            {uploadingMark === i ? "Загружаем…" : "Загрузить файл"}
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              className="hidden"
                              disabled={uploadingMark === i}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = "";
                                uploadPdf(i, f);
                              }}
                            />
                          </label>
                          {mark.pdf ? (
                            <>
                              <a
                                href={mark.pdf}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-brand hover:underline"
                              >
                                Открыть текущий PDF
                              </a>
                              <button
                                type="button"
                                className={btnSecondary}
                                onClick={() => setMark(i, { pdf: undefined })}
                              >
                                Убрать
                              </button>
                            </>
                          ) : (
                            <span className="text-sm text-muted">Файл не загружен</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                          Характеристики
                        </p>
                        <button
                          type="button"
                          className={btnSecondary}
                          onClick={() =>
                            setMark(i, {
                              characteristics: [
                                ...mark.characteristics,
                                { name: "Новый параметр", value: "" },
                              ],
                            })
                          }
                        >
                          + Параметр
                        </button>
                      </div>
                      <div className="mt-2 space-y-2">
                        {mark.characteristics.map((c, ci) => (
                          <div key={ci} className="flex gap-2">
                            <input
                              className={inputCls}
                              value={c.name}
                              placeholder="Название"
                              onChange={(e) =>
                                setCharacteristic(i, ci, { name: e.target.value })
                              }
                            />
                            <input
                              className={`${inputCls} max-w-[140px]`}
                              value={c.value}
                              placeholder="Значение"
                              onChange={(e) =>
                                setCharacteristic(i, ci, { value: e.target.value })
                              }
                            />
                            <input
                              className={`${inputCls} max-w-[110px]`}
                              value={c.unit ?? ""}
                              placeholder="Ед."
                              onChange={(e) =>
                                setCharacteristic(i, ci, { unit: e.target.value || undefined })
                              }
                            />
                            <button
                              type="button"
                              className={btnSecondary}
                              onClick={() =>
                                setMark(i, {
                                  characteristics: mark.characteristics.filter(
                                    (_, idx) => idx !== ci,
                                  ),
                                })
                              }
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4 border-t border-line pt-4">
              <button type="button" onClick={save} disabled={saving} className={btnPrimary}>
                {saving ? "Сохраняем…" : "Сохранить продукт"}
              </button>
              <p className="text-xs text-muted">
                PDF сохраняется в{" "}
                <code className="rounded bg-surface px-1">
                  public/pdfs/{draft.slug}/
                </code>{" "}
                под именем слага марки
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!confirm("Удалить продукт '" + draft.name + "'?")) return;
                const arr = storeRef.current.filter((x) => x.slug !== draft.slug);
                storeRef.current = arr;
                if (arr.length === 0) {
                  alert("Нельзя удалить последний продукт");
                  return;
                }
                try {
                  const res = await fetch("/api/admin/products-list", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(arr),
                  });
                  const data = await res.json().catch(() => null);
                  if (!res.ok) {
                    setStatus({ type: "error", msg: data?.error ?? "Ошибка" });
                    return;
                  }
                  const newIdx = Math.max(0, activeIdx - 1);
                  setActiveIdx(newIdx);
                  setDraft(structuredClone(storeRef.current[newIdx]));
                  setStatus({ type: "ok", msg: "Продукт удалён" });
                } catch {
                  setStatus({ type: "error", msg: "Ошибка сети" });
                }
              }}
              className={btnSecondary}
            >
              Удалить продукт
            </button>
          </div>
        </div>
      ) : tab === "contacts" ? (
        <div className="mt-6 max-w-2xl space-y-6 rounded-lg border border-line p-5">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide">Компания</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className={labelCls}>Название</label>
                <input
                  className={inputCls}
                  value={siteDraft.company.name}
                  onChange={(e) =>
                    setSiteDraft({
                      ...siteDraft,
                      company: { ...siteDraft.company, name: e.target.value },
                    })
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Слоган</label>
                <input
                  className={inputCls}
                  value={siteDraft.company.tagline}
                  onChange={(e) =>
                    setSiteDraft({
                      ...siteDraft,
                      company: { ...siteDraft.company, tagline: e.target.value },
                    })
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Описание компании</label>
                <textarea
                  className={inputCls}
                  rows={4}
                  value={siteDraft.company.description}
                  onChange={(e) =>
                    setSiteDraft({
                      ...siteDraft,
                      company: { ...siteDraft.company, description: e.target.value },
                    })
                  }
                />
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide">Компания</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Телефон (для показа)</label>
                <input
                  className={inputCls}
                  value={siteDraft.contacts.phone}
                  onChange={(e) =>
                    setSiteDraft({
                      ...siteDraft,
                      contacts: { ...siteDraft.contacts, phone: e.target.value },
                    })
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Телефон (для ссылки, +7…)</label>
                <input
                  className={inputCls}
                  value={siteDraft.contacts.phoneHref}
                  onChange={(e) =>
                    setSiteDraft({
                      ...siteDraft,
                      contacts: { ...siteDraft.contacts, phoneHref: e.target.value },
                    })
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Почта</label>
                <input
                  className={inputCls}
                  value={siteDraft.contacts.email}
                  onChange={(e) =>
                    setSiteDraft({
                      ...siteDraft,
                      contacts: { ...siteDraft.contacts, email: e.target.value },
                    })
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Часы работы</label>
                <input
                  className={inputCls}
                  value={siteDraft.contacts.hours}
                  onChange={(e) =>
                    setSiteDraft({
                      ...siteDraft,
                      contacts: { ...siteDraft.contacts, hours: e.target.value },
                    })
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Адрес</label>
                <input
                  className={inputCls}
                  value={siteDraft.contacts.address}
                  onChange={(e) =>
                    setSiteDraft({
                      ...siteDraft,
                      contacts: { ...siteDraft.contacts, address: e.target.value },
                    })
                  }
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide">Партнёры</h2>
              <button
                type="button"
                className={btnSecondary}
                onClick={() =>
                  setSiteDraft({
                    ...siteDraft,
                    partners: [...siteDraft.partners, { name: "Новый партнёр", note: "" }],
                  })
                }
              >
                + Партнёр
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {siteDraft.partners.map((p, i) => (
                <div key={i} className="flex flex-wrap gap-2">
                  <input
                    className={`${inputCls} sm:flex-1`}
                    value={p.name}
                    placeholder="Название"
                    onChange={(e) => {
                      const partners = [...siteDraft.partners];
                      partners[i] = { ...partners[i], name: e.target.value };
                      setSiteDraft({ ...siteDraft, partners });
                    }}
                  />
                  <input
                    className={`${inputCls} sm:flex-1`}
                    value={p.note}
                    placeholder="Описание"
                    onChange={(e) => {
                      const partners = [...siteDraft.partners];
                      partners[i] = { ...partners[i], note: e.target.value };
                      setSiteDraft({ ...siteDraft, partners });
                    }}
                  />
                  <input
                    className={`${inputCls} sm:flex-1`}
                    value={p.logo ?? ""}
                    placeholder="Логотип (напр. /partners/name.svg)"
                    onChange={(e) => {
                      const partners = [...siteDraft.partners];
                      partners[i] = { ...partners[i], logo: e.target.value || undefined };
                      setSiteDraft({ ...siteDraft, partners });
                    }}
                  />
                  <input
                    className={`${inputCls} sm:flex-1`}
                    value={p.logoDark ?? ""}
                    placeholder="Логотип для тёмной темы (опц.)"
                    onChange={(e) => {
                      const partners = [...siteDraft.partners];
                      partners[i] = { ...partners[i], logoDark: e.target.value || undefined };
                      setSiteDraft({ ...siteDraft, partners });
                    }}
                  />
                  <button
                    type="button"
                    className={btnSecondary}
                    onClick={() =>
                      setSiteDraft({
                        ...siteDraft,
                        partners: siteDraft.partners.filter((_, idx) => idx !== i),
                      })
                    }
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 border-t border-line pt-4">
            <button type="button" onClick={saveSite} disabled={saving} className={btnPrimary}>
              {saving ? "Сохраняем…" : "Сохранить"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 max-w-3xl space-y-6 rounded-lg border border-line p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide">Документация</h2>
              <p className="text-sm text-muted">
                Список документов на странице{" "}
                <code className="rounded bg-surface px-1">/documents</code>
              </p>
            </div>
            <button
              type="button"
              className={btnSecondary}
              onClick={() => setDocsDraft((d) => [...d, newDocument(d.length)])}
            >
              + Документ
            </button>
          </div>

          <div className="space-y-4">
            {docsDraft.map((doc, i) => (
              <div key={i} className="rounded-md border border-line p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_240px]">
                  <div>
                    <label className={labelCls}>Заголовок</label>
                    <input
                      className={inputCls}
                      value={doc.title}
                      onChange={(e) => setDoc(i, { title: e.target.value })}
                      placeholder="Название документа"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Слаг (для PDF)</label>
                    <input
                      className={inputCls}
                      value={doc.slug}
                      onChange={(e) => setDoc(i, { slug: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Описание</label>
                    <textarea
                      className={inputCls}
                      rows={2}
                      value={doc.description}
                      onChange={(e) => setDoc(i, { description: e.target.value })}
                      placeholder="Небольшое описание документа"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>PDF</label>
                    <div className="mt-1 flex flex-wrap items-center gap-3">
                      <label
                        className={`${btnSecondary} ${
                          uploadingDoc === i ? "cursor-wait opacity-60" : "cursor-pointer"
                        }`}
                      >
                        {uploadingDoc === i ? "Загружаем…" : "Загрузить файл"}
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          className="hidden"
                          disabled={uploadingDoc === i}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = "";
                            uploadDocPdf(i, f);
                          }}
                        />
                      </label>
                      {doc.pdf ? (
                        <>
                          <a
                            href={doc.pdf}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-brand hover:underline"
                          >
                            Открыть текущий PDF
                          </a>
                          <button
                            type="button"
                            className={btnSecondary}
                            onClick={() => setDoc(i, { pdf: undefined })}
                          >
                            Убрать
                          </button>
                        </>
                      ) : (
                        <span className="text-sm text-muted">Файл не загружен</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    className={btnSecondary}
                    onClick={() => {
                      if (window.confirm(`Удалить документ «${doc.title}»?`)) {
                        setDocsDraft((d) => d.filter((_, idx) => idx !== i));
                      }
                    }}
                  >
                    Удалить документ
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4 border-t border-line pt-4">
            <button
              type="button"
              onClick={saveDocuments}
              disabled={saving}
              className={btnPrimary}
            >
              {saving ? "Сохраняем…" : "Сохранить документы"}
            </button>
            <p className="text-xs text-muted">
              PDF сохраняется в{" "}
              <code className="rounded bg-surface px-1">public/pdfs/documents/</code>{" "}
              под именем слага
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
