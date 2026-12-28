"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { createClient } from "@/lib/supabase/client";

interface GuestRow {
  id: string;
  name: string;
  phone: string | null;
  group_label: string | null;
  qr_token: string;
  max_guests: number;
}

interface InvitationInfo {
  id: string;
  title: string;
  slug: string;
}

interface RsvpSummary {
  hadir: number;
  ragu: number;
  tidak_hadir: number;
  totalOrangHadir: number;
}

export default function GuestsPage() {
  const params = useParams<{ id: string }>();
  const invitationId = params.id;
  const router = useRouter();
  const supabase = createClient();

  const [invitation, setInvitation] = useState<InvitationInfo | null>(null);
  const [guests, setGuests] = useState<GuestRow[]>([]);
  const [summary, setSummary] = useState<RsvpSummary>({
    hadir: 0,
    ragu: 0,
    tidak_hadir: 0,
    totalOrangHadir: 0,
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [groupLabel, setGroupLabel] = useState("Keluarga");
  const [maxGuests, setMaxGuests] = useState(2);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      router.replace("/login");
      return;
    }

    const { data: inv } = await supabase
      .from("invitations")
      .select("id, title, slug")
      .eq("id", invitationId)
      .maybeSingle();

    if (!inv) {
      router.replace("/dashboard");
      return;
    }
    setInvitation(inv);

    const { data: guestRows } = await supabase
      .from("guests")
      .select("id, name, phone, group_label, qr_token, max_guests")
      .eq("invitation_id", invitationId)
      .order("created_at", { ascending: false });
    setGuests((guestRows as GuestRow[]) ?? []);

    const { data: rsvpRows } = await supabase
      .from("rsvps")
      .select("attendance_status, guest_count")
      .eq("invitation_id", invitationId);

    const stats: RsvpSummary = {
      hadir: 0,
      ragu: 0,
      tidak_hadir: 0,
      totalOrangHadir: 0,
    };
    for (const r of rsvpRows ?? []) {
      if (r.attendance_status === "hadir") {
        stats.hadir += 1;
        stats.totalOrangHadir += r.guest_count || 1;
      } else if (r.attendance_status === "ragu") {
        stats.ragu += 1;
      } else if (r.attendance_status === "tidak_hadir") {
        stats.tidak_hadir += 1;
      }
    }
    setSummary(stats);
    setLoading(false);
  }, [invitationId, router, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await supabase.from("guests").insert({
      invitation_id: invitationId,
      name: name.trim(),
      phone: phone.trim() || null,
      group_label: groupLabel,
      max_guests: maxGuests,
    });
    setName("");
    setPhone("");
    setMaxGuests(2);
    await loadData();
    setSaving(false);
  }

  async function handleDeleteGuest(guestId: string) {
    await supabase.from("guests").delete().eq("id", guestId);
    await loadData();
  }

  function buildInviteUrl(guest: GuestRow) {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const qs = new URLSearchParams({
      to: guest.name,
      qr: guest.qr_token,
    });
    return `${origin}/u/${invitation?.slug}?${qs.toString()}`;
  }

  function buildWhatsAppUrl(guest: GuestRow) {
    const link = buildInviteUrl(guest);
    const text = `Yth. ${guest.name},\n\nDengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara ${invitation?.title}.\n\nSilakan buka undangan digital kami di sini:\n${link}\n\nTerima kasih atas doa restunya.`;
    let cleanPhone = (guest.phone || "").replace(/[^0-9]/g, "");
    if (cleanPhone.startsWith("0")) {
      cleanPhone = `62${cleanPhone.slice(1)}`;
    }
    const base = cleanPhone ? `https://wa.me/${cleanPhone}` : "https://wa.me/";
    return `${base}?text=${encodeURIComponent(text)}`;
  }

  async function handleCopyLink(guest: GuestRow) {
    await navigator.clipboard.writeText(buildInviteUrl(guest));
    setCopiedId(guest.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  if (loading || !invitation) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-600">Memuat daftar tamu...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Kelola Tamu — {invitation.title}
            </h1>
            <p className="text-sm text-slate-600">
              Buat link undangan personal, kirim via WhatsApp, dan siapkan QR Check-in.
            </p>
          </div>
            <div className="flex items-center gap-2">
            <Link
                href={`/dashboard/${invitationId}/checkin`}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
                QR Check-in
            </Link>
            <Link
                href="/dashboard"
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
                Kembali ke Dashboard
            </Link>
            </div>
        </header>

        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl bg-white p-4 border border-slate-200">
            <p className="text-xs text-slate-500">Total Daftar Tamu</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{guests.length}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 border border-slate-200">
            <p className="text-xs text-slate-500">RSVP Hadir</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {summary.hadir} ({summary.totalOrangHadir} org)
            </p>
          </div>
          <div className="rounded-2xl bg-white p-4 border border-slate-200">
            <p className="text-xs text-slate-500">Masih Ragu</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{summary.ragu}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 border border-slate-200">
            <p className="text-xs text-slate-500">Tidak Hadir</p>
            <p className="mt-1 text-2xl font-bold text-rose-600">
              {summary.tidak_hadir}
            </p>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">Tambah Tamu Baru</h2>
          <form onSubmit={handleAddGuest} className="mt-4 grid gap-4 sm:grid-cols-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama Tamu (mis. Bapak Hendra)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 sm:col-span-2"
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="No. WA (mis. 08123456789)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
            <select
              value={groupLabel}
              onChange={(e) => setGroupLabel(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="Keluarga">Keluarga</option>
              <option value="Teman">Teman</option>
              <option value="Kantor">Kantor</option>
              <option value="VIP">VIP</option>
            </select>
            <div className="flex items-center gap-2 sm:col-span-2">
              <label className="text-xs text-slate-600">Kuota orang:</label>
              <input
                type="number"
                min={1}
                max={10}
                value={maxGuests}
                onChange={(e) => setMaxGuests(Number(e.target.value))}
                className="w-20 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
              />
            </div>
            <div className="sm:col-span-2 sm:text-right">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "+ Tambah Tamu"}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            Daftar Tamu & QR Code ({guests.length})
          </h2>
          {guests.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">
              Belum ada tamu. Tambahkan nama tamu pertama Anda di atas.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200">
              {guests.map((g) => (
                <li
                  key={g.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="rounded-lg border border-slate-200 bg-white p-2">
                      <QRCodeSVG value={g.qr_token} size={64} />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{g.name}</p>
                      <p className="text-xs text-slate-500">
                        Grup: {g.group_label || "-"} • Kuota: {g.max_guests} org
                        {g.phone ? ` • WA: ${g.phone}` : ""}
                      </p>
                      <p className="mt-0.5 text-[11px] font-mono text-slate-400">
                        QR: {g.qr_token.slice(0, 12)}...
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleCopyLink(g)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      {copiedId === g.id ? "Link Tersalin!" : "Salin Link"}
                    </button>
                    <a
                      href={buildWhatsAppUrl(g)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Kirim WA
                    </a>
                    <button
                      onClick={() => handleDeleteGuest(g.id)}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                    >
                      Hapus
                    </button>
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
