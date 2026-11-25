// Генерирует плейсхолдер-паспорта качества (PDF) для марок, у которых
// указан путь pdf, но файл отсутствует в public/.
// Реальные паспорта просто заменяют эти файлы с теми же именами.
import { promises as fs } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");
const PRODUCTS = path.join(ROOT, "data", "products");

function escapePdfText(text) {
  return text.replace(/([\\()])/g, "\\$1");
}

function buildPdf(lines) {
  const textOps = lines
    .map(
      ([size, x, y, text]) =>
        `BT /F1 ${size} Tf ${x} ${y} Td (${escapePdfText(text)}) Tj ET`,
    )
    .join("\n");
  const content = `%PDF-1.4 placeholder\n${textOps}\n`;
  const contentBytes = Buffer.from(content, "latin1");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${contentBytes.length} >>\nstream\n${content}endstream`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefStart = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(pdf, "latin1");
}

const files = (await fs.readdir(PRODUCTS)).filter((f) => f.endsWith(".json"));
let created = 0;

for (const file of files) {
  const product = JSON.parse(await fs.readFile(path.join(PRODUCTS, file), "utf-8"));
  for (const mark of product.marks) {
    if (!mark.pdf) continue;
    const target = path.join(PUBLIC, mark.pdf.replace(/^\//, ""));
    try {
      await fs.access(target);
      continue;
    } catch {
      /* файла нет — создаём */
    }
    await fs.mkdir(path.dirname(target), { recursive: true });
    const pdf = buildPdf([
      [22, 50, 790, "VINAT"],
      [12, 50, 765, "PASSPORT OF QUALITY (placeholder)"],
      [14, 50, 720, `Product: ${product.slug}`],
      [14, 50, 700, `Mark: ${mark.slug}`],
      [11, 50, 660, "Replace this file with the real passport."],
      [11, 50, 640, `Price: ${mark.price} ${mark.priceCurrency}/${mark.priceUnit}`],
    ]);
    await fs.writeFile(target, pdf);
    created += 1;
    console.log("created:", path.join("public", mark.pdf));
  }
}

console.log(`Done. Created ${created} placeholder PDF(s).`);
