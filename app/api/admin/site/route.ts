import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isValidToken } from "@/lib/auth";
import { isValidSite } from "@/lib/validate";

export async function POST(req: Request) {
  const store = await cookies();
  if (!isValidToken(store.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  if (!isValidSite(body)) {
    return NextResponse.json({ error: "Некорректные данные сайта" }, { status: 400 });
  }

  const file = path.join(process.cwd(), "data", "site.json");
  await fs.writeFile(file, JSON.stringify(body, null, 2) + "\n", "utf-8");
  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true });
}
