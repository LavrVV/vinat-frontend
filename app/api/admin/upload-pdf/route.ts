import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isValidToken } from "@/lib/auth";

export const runtime = "nodejs";

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_BYTES = 25 * 1024 * 1024;

export async function POST(req: Request) {
  const store = await cookies();
  if (!isValidToken(store.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Некорректная форма" }, { status: 400 });
  }

  const file = form.get("file");
  const folder = String(form.get("folder") ?? "");
  const fileSlug = String(form.get("fileSlug") ?? "");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Файл не передан" }, { status: 400 });
  }
  if (!SLUG_RE.test(folder) || !SLUG_RE.test(fileSlug)) {
    return NextResponse.json(
      { error: "Некорректная папка или имя файла" },
      { status: 400 },
    );
  }
  if (file.type && file.type !== "application/pdf") {
    return NextResponse.json({ error: "Нужен файл PDF" }, { status: 400 });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length === 0) {
    return NextResponse.json({ error: "Пустой файл" }, { status: 400 });
  }
  if (buf.length > MAX_BYTES) {
    return NextResponse.json({ error: "Файл больше 25 МБ" }, { status: 400 });
  }
  if (!buf.subarray(0, 1024).includes("%PDF-")) {
    return NextResponse.json({ error: "Файл не похож на PDF" }, { status: 400 });
  }

  const rel = path.join("pdfs", folder, `${fileSlug}.pdf`);
  const target = path.join(process.cwd(), "public", rel);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buf);

  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true, path: `/${rel.split(path.sep).join("/")}` });
}
