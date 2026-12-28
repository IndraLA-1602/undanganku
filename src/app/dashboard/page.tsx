"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_INVITATION_JSON } from "@/types/invitation";

interface InvitationRow {
  id: string;
  title: string;
  slug: string;
  status: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string>("");
  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadInvitations = useCallback(async () => {
    const { data } = await supabase
      .from("invitations")
      .select("id, title, slug, status")
      .order("created_at", { ascending: false });
    setInvitations(data ?? []);
  }, [supabase]);

  useEffect(() => {
    async function init() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.replace("/login");
        return;
      }
      setUserId(data.user.id);
      setEmail(data.user.email ?? "");
      await loadInvitations();
      setLoading(false);
    }
    init();
  }, [router, supabase, loadInvitations]);

  function formatSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setErrorMsg("");

    const cleanSlug = formatSlug(slug || title);
    if (!cleanSlug) {
      setErrorMsg("Alamat URL (slug) tidak valid.");
      return;
    }

    setCreating(true);
    const { error } = await supabase.from("invitations").insert({
      user_id: userId,
      title: title.trim(),
      slug: cleanSlug,
      status: "published",
      draft_json: DEFAULT_INVITATION_JSON,
      published_json: DEFAULT_INVITATION_JSON,
      published_at: new Date().toISOString(),
    });

    if (error) {
      if (error.code === "23505") {
        setErrorMsg("Alamat URL (slug) sudah dipakai, coba nama lain.");
      } else {
        setErrorMsg(`Gagal membuat undangan: ${error.message}`);
      }
    } else {
      setTitle("");
      setSlug("");
      await loadInvitations();
    }
    setCreating(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-600">Memuat dashboard...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex items-center justify-between rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Dashboard UndanganKu
            </h1>
            <p className="text-sm text-slate-600">Masuk sebagai: {email}</p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/templates"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Marketplace Template
            </Link>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Keluar
            </button>
          </div>
        </header>

        <section className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            Buat Undangan Baru
          </h2>
          <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Judul Acara
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Pernikahan Budi & Ani"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Alamat URL (Slug)
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="Contoh: budi-ani"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>
            {errorMsg && (
              <p className="sm:col-span-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {errorMsg}
              </p>
            )}
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={creating}
                className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {creating ? "Menyimpan..." : "+ Buat Undangan"}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            Daftar Undangan Anda ({invitations.length})
          </h2>
          {invitations.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">
              Belum ada undangan. Coba buat satu di formulir atas!
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200">
              {invitations.map((inv) => (
                <li
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{inv.title}</p>
                    <p className="text-xs text-slate-500">
                      Link publik: /u/{inv.slug} • Status: {inv.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/dashboard/${inv.id}/guests`}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Kelola Tamu
                    </Link>
                    <Link
                      href={`/dashboard/${inv.id}/editor`}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Edit Visual
                    </Link>
                    <Link
                      href={`/u/${inv.slug}?to=Bapak+Andi`}
                      target="_blank"
                      className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      Buka Undangan Publik
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
