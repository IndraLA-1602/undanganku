"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.replace("/login");
        return;
      }
      setEmail(data.user.email ?? "");
      setLoading(false);
    }
    loadUser();
  }, [router, supabase]);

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
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Dashboard UndanganKu
            </h1>
            <p className="text-sm text-slate-600">Masuk sebagai: {email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Keluar
          </button>
        </header>

        <section className="mt-6 rounded-2xl bg-white p-8 text-center shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            Belum ada undangan
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Di langkah berikutnya, kita akan mengisi halaman ini dengan daftar
            undangan dan mesin publikasi pertama Anda.
          </p>
        </section>
      </div>
    </main>
  );
}
