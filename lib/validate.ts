import type {
  Characteristic,
  DocumentItem,
  Mark,
  Product,
  ProductSection,
  SiteConfig,
} from "./types";

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

function isString(x: unknown): x is string {
  return typeof x === "string";
}

function isNumber(x: unknown): x is number {
  return typeof x === "number" && Number.isFinite(x) && !isNaN(x);
}

export function isValidCharacteristic(x: unknown): x is Characteristic {
  return (
    isRecord(x) &&
    isString(x.name) &&
    x.name.trim() !== "" &&
    isString(x.value) &&
    (x.unit === undefined || isString(x.unit))
  );
}

export function isValidMark(x: unknown): x is Mark {
  return (
    isRecord(x) &&
    isString(x.slug) &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.slug) &&
    isString(x.name) &&
    x.name.trim() !== "" &&
    isString(x.description) &&
    isNumber(x.price) &&
    x.price >= 0 &&
    isString(x.priceCurrency) &&
    isString(x.priceUnit) &&
    Array.isArray(x.characteristics) &&
    x.characteristics.every(isValidCharacteristic) &&
    (x.pdf === undefined || isString(x.pdf))
  );
}

export function isValidSection(x: unknown): x is ProductSection {
  return isRecord(x) && isString(x.title) && isString(x.text);
}

export function isValidProduct(x: unknown): x is Product {
  return (
    isRecord(x) &&
    isString(x.slug) &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.slug) &&
    isString(x.name) &&
    x.name.trim() !== "" &&
    isString(x.shortDescription) &&
    isString(x.description) &&
    Array.isArray(x.sections) &&
    x.sections.every(isValidSection) &&
    Array.isArray(x.marks) &&
    x.marks.every(isValidMark) &&
    hasUniqueMarkSlugs(x.marks) &&
    (x.visible === undefined || typeof x.visible === "boolean")
  );
}

function hasUniqueMarkSlugs(marks: unknown[]): boolean {
  const slugs = marks
    .filter(isRecord)
    .map((m) => m.slug)
    .filter(isString);
  return new Set(slugs).size === slugs.length;
}

export function isValidDocument(x: unknown): x is DocumentItem {
  return (
    isRecord(x) &&
    isString(x.slug) &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.slug) &&
    isString(x.title) &&
    x.title.trim() !== "" &&
    isString(x.description) &&
    (x.pdf === undefined || isString(x.pdf))
  );
}

export function isValidDocuments(x: unknown): x is DocumentItem[] {
  if (!Array.isArray(x) || !x.every(isValidDocument)) return false;
  const items = x as DocumentItem[];
  return new Set(items.map((d) => d.slug)).size === items.length;
}

export function isValidSite(x: unknown): x is SiteConfig {
  if (!isRecord(x)) return false;
  const { company, contacts, partners } = x;
  return (
    isRecord(company) &&
    isString(company.name) &&
    isString(company.tagline) &&
    isString(company.description) &&
    isRecord(contacts) &&
    isString(contacts.phone) &&
    isString(contacts.phoneHref) &&
    isString(contacts.email) &&
    isString(contacts.address) &&
    isString(contacts.hours) &&
    Array.isArray(partners) &&
    partners.every(
      (p) =>
        isRecord(p) &&
        isString(p.name) &&
        isString(p.note) &&
        (p.logo === undefined || isString(p.logo)) &&
        (p.logoDark === undefined || isString(p.logoDark)),
    )
  );
}
