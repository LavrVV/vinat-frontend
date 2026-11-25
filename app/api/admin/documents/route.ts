import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isValidToken } from "@/lib/auth";
import { saveDocuments } from "@/lib/data";
import { isValidDocuments } from "@/lib/validate";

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

  if (!isValidDocuments(body)) {
    return NextResponse.json(
      { error: "Некорректные данные документов: проверьте поля и слаги" },
      { status: 400 },
    );
  }

  await saveDocuments(body);
  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true });
}
