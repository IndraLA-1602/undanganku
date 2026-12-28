"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_INVITATION_JSON } from "@/types/invitation";

interface TemplateRow {
  id: string;
  name: string;
  slug: string;
  category: string;
  price_idr: number;
  is_active: boolean;
}

interface OrderRow {
  id: string;
  item_type: string;
  amount_idr: number;
  payment_status: string;
  created_at: string;
}

function formatRupiah(amount: number) {
  if (amount === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ users: 0, invitations: 0, templates: 0, orders: 0 });
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Pernikahan");
  const [priceIdr, setPriceIdr] = useState(0);
  const [primaryColor, setPrimaryColor] = useState("#0f766e");
  const [bgColor, setBgColor] = useState("#f0fdfa");
  const [sampleNames, setSampleNames] = useState("Arif & Nadia");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const loadAdminData = useCallback(async () => {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      router.replace("/login");
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (profile?.role !== "admin") {
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    setIsAdmin(true);

    const [usersRes, invRes, tplRes, ordRes] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("invitations").select("id", { count: "exact", head: true }),
      supabase
        .from("templates")
        .select("id, name, slug, category, price_idr, is_active")
        .order("created_at", { ascending: false }),
      supabase
        .from("orders")
        .select("id, item_type, amount_idr, payment_status, created_at")
        .order("created_at", { ascending: false }),
    ]);

    const tplList = (tplRes.data as TemplateRow[]) ?? [];
    const ordList = (ordRes.data as OrderRow[]) ?? [];

    setTemplates(tplList);
    setOrders(ordList);
    setStats({
      users: usersRes.count ?? 0,
      invitations: invRes.count ?? 0,
      templates: tplList.length,
      orders: ordList.length,
    });
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  async function handleAddTemplate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setSaving(true);

    const slug = `${name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")}-${Math.floor(100 + Math.random() * 900)}`;

    const schemaJson = {
      ...DEFAULT_INVITATION_JSON,
      theme: { primaryColor, backgroundColor: bgColor },
      cover: {
        ...DEFAULT_INVITATION_JSON.cover,
        subtitle: `Undangan ${category}`,
        coupleNames: sampleNames.trim() || "Nama Acara",
      },
    };

    const { error } = await supabase.from("templates").insert({
      name: name.trim(),
      slug,
      category,
      price_idr: Number(priceIdr) || 0,
      is_active: true,
      schema_json: schemaJson,
    });

    if (error) {
      setMsg(`Gagal menambah template: ${error.message}`);
    } else {
      setMsg("Template baru berhasil ditambahkan ke Marketplace!");
      setName("");
      setPriceIdr(0);
      await loadAdminData();
    }
    setSaving(false);
  }

  async function toggleTemplateActive(tpl: TemplateRow) {
    await supabase
      .from("templates")
      .update({ is_active: !tpl.is_active })
      .eq("id", tpl.id);
    await loadAdminData();
  }

  async function markOrderPaid(orderId: string) {
    await supabase
      .from("orders")
      .update({
        payment_status: "paid",
        paid_at: new Date().toISOString(),
      })
      .eq("id", orderId);
    await loadAdminData();
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-600">Memuat Admin Dashboard...</p>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-md rounded-2xl bg-white p-8 shadow-sm border border-slate-200 space-y-3">
          <h1 className="text-xl font-bold text-slate-900">Akses Khusus Admin</h1>
          <p className="text-sm text-slate-600">
            Akun Anda belum memiliki peran admin. Jalankan skrip SQL di Supabase terlebih dahulu.
          </p>
          <Link
            href="/dashboard"
            className="inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Admin Dashboard UndanganKu
            </h1>
            <p className="text-sm text-slate-600">
              Kelola katalog marketplace template, statistik platform, dan transaksi Rupiah.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/templates"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Lihat Marketplace
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Dashboard Pengguna
            </Link>
          </div>
        </header>

        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl bg-white p-4 border border-slate-200">
            <p className="text-xs text-slate-500">Total Pengguna</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.users}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 border border-slate-200">
            <p className="text-xs text-slate-500">Total Undangan</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.invitations}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 border border-slate-200">
            <p className="text-xs text-slate-500">Template Marketplace</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.templates}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 border border-slate-200">
            <p className="text-xs text-slate-500">Transaksi Masuk</p>
            <p className="mt-1 text-2xl font-bold text-indigo-700">{stats.orders}</p>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            Tambah Template Marketplace Baru
          </h2>
          <form onSubmit={handleAddTemplate} className="mt-4 grid gap-4 sm:grid-cols-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama Template (mis. Emerald Islami)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="Pernikahan">Pernikahan</option>
              <option value="Ulang Tahun">Ulang Tahun</option>
              <option value="Khitanan">Khitanan</option>
              <option value="Aqiqah">Aqiqah</option>
            </select>
            <input
              type="number"
              min={0}
              step={1000}
              value={priceIdr}
              onChange={(e) => setPriceIdr(Number(e.target.value))}
              placeholder="Harga (Rp), 0 = Gratis"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
            <input
              type="text"
              value={sampleNames}
              onChange={(e) => setSampleNames(e.target.value)}
              placeholder="Nama Contoh di Preview"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
            <div className="flex items-center gap-3">
              <label className="text-xs text-slate-600">Utama</label>
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded border border-slate-300"
              />
              <label className="text-xs text-slate-600">Latar</label>
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded border border-slate-300"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "+ Tambah Template"}
            </button>
          </form>
          {msg && (
            <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">
              {msg}
            </p>
          )}
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            Daftar Template ({templates.length})
          </h2>
          <ul className="mt-3 divide-y divide-slate-200">
            {templates.map((tpl) => (
              <li
                key={tpl.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{tpl.name}</p>
                  <p className="text-xs text-slate-500">
                    {tpl.category} • {formatRupiah(tpl.price_idr)} •{" "}
                    {tpl.is_active ? "Aktif" : "Nonaktif"}
                  </p>
                </div>
                <button
                  onClick={() => toggleTemplateActive(tpl)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    tpl.is_active
                      ? "border border-slate-300 text-slate-700 hover:bg-slate-100"
                      : "bg-emerald-600 text-white hover:bg-emerald-700"
                  }`}
                >
                  {tpl.is_active ? "Nonaktifkan" : "Aktifkan"}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            Verifikasi Transaksi Rupiah ({orders.length})
          </h2>
          {orders.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">
              Belum ada transaksi masuk.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-200">
              {orders.map((ord) => (
                <li
                  key={ord.id}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {ord.item_type.toUpperCase()} — {formatRupiah(ord.amount_idr)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Status: {ord.payment_status}
                    </p>
                  </div>
                  {ord.payment_status !== "paid" && (
                    <button
                      onClick={() => markOrderPaid(ord.id)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Tandai Lunas
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
