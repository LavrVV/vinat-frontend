import Link from "next/link";
import type { Product } from "@/lib/types";

export default function ProductCard({ product }: { product: Product }) {
  const prices = product.marks.map((m) => m.price);
  const minPrice = Math.min(...prices);

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col rounded-lg border border-line bg-bg p-6 transition-colors hover:border-brand"
    >
      <h3 className="text-xl font-bold group-hover:text-brand">{product.name}</h3>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{product.shortDescription}</p>
      <div className="mt-5 flex items-end justify-between border-t border-line pt-4">
        <div>
          <p className="text-xs text-muted">Марок: {product.marks.length}</p>
          <p className="mt-1 text-lg font-semibold">
            от {minPrice.toLocaleString("ru-RU")} ₽/т
          </p>
        </div>
        <span className="text-sm font-medium text-brand">Подробнее →</span>
      </div>
    </Link>
  );
}
