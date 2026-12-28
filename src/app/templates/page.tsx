"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { InvitationContent } from "@/types/invitation";

interface TemplateRow {
  id: string;
  name: string;
  slug: string;
  category: string;
  price_idr: number;
  schema_json: InvitationContent;
}

function formatRupiah(amount: number) {
  if (amount === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function TemplatesPage() {
  const router = useRouter();
  const supabase = createClient();

  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [loading, setLoading] = useState(true);
  const [usingId, setUsingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadTemplates() {
      const { data } = await supabase
        .from("templates")
        .select("id, name, slug, category, price_idr, schema_json")
        .eq("is_active", true)
        .order("price_idr", { ascending: true });
      setTemplates((data as TemplateRow[]) ?? []);
      setLoading(false);
    }
    loadTemplates();
  }, [supabase]);

  const categories = ["Semua", ...Array.from(new Set(templates.map((t) => t.category)))];
  const filtered =
    selectedCategory === "Semua"
      ? templates
      : templates.filter((t) => t.category === selectedCategory);

  async function handleUseTemplate(template: TemplateRow) {
    setMessage("");
    setUsingId(template.id);

    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      router.push("/login");
      return;
    }

    const uniqueSlug = `${template.slug}-${Math.floor(1000 + Math.random() * 9000)}`;
    const { error } = await supabase.from("invitations").insert({
      user_id: authData.user.id,
      template_id: template.id,
      title: `Undangan ${template.name}`,
      slug: uniqueSlug,
      status: "published",
      draft_json: template.schema_json,
      published_json: template.schema_json,
      published_at: new Date().toISOString(),
    });

    if (error) {
      setMessage(`Gagal memakai template: ${error.message}`);
      setUsingId(null);
      return;
    }

    router.push("/dashboard");
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Marketplace Template UndanganKu
            </h1>
            <p className="text-sm text-slate-600">
              Pilih desain favorit Anda lalu langsung jadikan undangan digital.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Kembali ke Dashboard
          </Link>
        </header>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                selectedCategory === cat
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {message && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{message}</p>
        )}

        {loading ? (
          <p className="text-slate-600">Memuat katalog template...</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-200"
              >
                <div
                  className="p-6 text-center space-y-2 border-b border-slate-100"
                  style={{ backgroundColor: tpl.schema_json.theme.backgroundColor }}
                >
                  <span className="inline-block rounded-full bg-white/80 px-3 py-0.5 text-xs font-medium text-slate-700">
                    {tpl.category}
                  </span>
                  <h2
                    className="text-2xl font-serif font-bold"
                    style={{ color: tpl.schema_json.theme.primaryColor }}
                  >
                    {tpl.schema_json.cover.coupleNames}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {tpl.schema_json.cover.subtitle}
                  </p>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900">{tpl.name}</h3>
                    <span className="text-sm font-bold text-emerald-700">
                      {formatRupiah(tpl.price_idr)}
                    </span>
                  </div>
                  <button
                    onClick={() => handleUseTemplate(tpl)}
                    disabled={usingId === tpl.id}
                    className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {usingId === tpl.id ? "Menyiapkan..." : "Gunakan Template Ini"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
