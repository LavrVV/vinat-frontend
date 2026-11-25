import { cookies } from "next/headers";
import { ADMIN_COOKIE, isValidToken } from "@/lib/auth";
import { getDocuments, getProducts, getSiteConfig } from "@/lib/data";
import AdminLogin from "@/components/AdminLogin";
import AdminPanel from "@/components/AdminPanel";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const store = await cookies();
  const authed = isValidToken(store.get(ADMIN_COOKIE)?.value);

  if (!authed) {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center py-12">
        <AdminLogin />
      </div>
    );
  }

  const [products, site, documents] = await Promise.all([
    getProducts(),
    getSiteConfig(),
    getDocuments(),
  ]);

  return (
    <div className="container-page py-10">
      <AdminPanel products={products} site={site} documents={documents} />
    </div>
  );
}
