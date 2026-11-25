import { promises as fs } from "fs";
import path from "path";
import type { DocumentItem, Product, SiteConfig } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const DOCUMENTS_FILE = path.join(DATA_DIR, "documents.json");

export async function getSiteConfig(): Promise<SiteConfig> {
  const raw = await fs.readFile(path.join(DATA_DIR, "site.json"), "utf-8");
  return JSON.parse(raw) as SiteConfig;
}

export async function getProducts(): Promise<Product[]> {
  try {
    const raw = await fs.readFile(PRODUCTS_FILE, "utf-8");
    const products = JSON.parse(raw) as Product[];
    products.forEach((p) => {
      if (p.visible === undefined) p.visible = true;
    });
    return products;
  } catch {
    return [];
  }
}

export async function getProduct(slug: string): Promise<Product | null> {
  try {
    const products = await getProducts();
    return products.find((p) => p.slug === slug) ?? null;
  } catch {
    return null;
  }
}

export async function saveProducts(products: Product[]): Promise<void> {
  await fs.writeFile(PRODUCTS_FILE, JSON.stringify(products, null, 2) + "\n", "utf-8");
}

export async function saveProduct(product: Product): Promise<void> {
  const products = await getProducts();
  const idx = products.findIndex((p) => p.slug === product.slug);
  if (idx >= 0) {
    products[idx] = product;
  } else {
    products.push(product);
  }
  await saveProducts(products);
}

export async function getDocuments(): Promise<DocumentItem[]> {
  try {
    const raw = await fs.readFile(DOCUMENTS_FILE, "utf-8");
    return JSON.parse(raw) as DocumentItem[];
  } catch {
    return [];
  }
}

export async function saveDocuments(documents: DocumentItem[]): Promise<void> {
  await fs.writeFile(DOCUMENTS_FILE, JSON.stringify(documents, null, 2) + "\n", "utf-8");
}
