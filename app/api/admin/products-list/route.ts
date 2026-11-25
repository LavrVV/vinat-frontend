import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isValidToken } from "@/lib/auth";
import { saveProducts, getProducts } from "@/lib/data";
import { isValidProduct } from "@/lib/validate";

export async function GET() {
  const store = await cookies();
  if (!isValidToken(store.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }
  const products = await getProducts();
  return NextResponse.json({ products });
}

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

  if (!Array.isArray(body)) {
    return NextResponse.json({ error: "Ожидается массив продуктов" }, { status: 400 });
  }

  if (!body.every(isValidProduct)) {
    return NextResponse.json({ error: "Некорректные данные продукта" }, { status: 400 });
  }

  await saveProducts(body);
  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true });
}
