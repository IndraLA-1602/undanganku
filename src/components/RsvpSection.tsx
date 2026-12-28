"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

interface RsvpItem {
  id: string;
  guest_name: string;
  attendance_status: "hadir" | "tidak_hadir" | "ragu";
  guest_count: number;
  message: string | null;
  created_at: string;
}

interface RsvpSectionProps {
  invitationId: string;
  defaultGuestName: string;
  primaryColor: string;
}

const STATUS_LABEL: Record<RsvpItem["attendance_status"], string> = {
  hadir: "Hadir",
  tidak_hadir: "Tidak Hadir",
  ragu: "Masih Ragu",
};

export default function RsvpSection({
  invitationId,
  defaultGuestName,
  primaryColor,
}: RsvpSectionProps) {
  const supabase = createClient();

  const [guestName, setGuestName] = useState(
    defaultGuestName === "Tamu Undangan" ? "" : defaultGuestName
  );
  const [status, setStatus] = useState<"hadir" | "tidak_hadir" | "ragu">("hadir");
  const [guestCount, setGuestCount] = useState(1);
  const [message, setMessage] = useState("");
  const [items, setItems] = useState<RsvpItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");

  const loadRsvps = useCallback(async () => {
    const { data } = await supabase
      .from("rsvps")
      .select("id, guest_name, attendance_status, guest_count, message, created_at")
      .eq("invitation_id", invitationId)
      .eq("is_visible", true)
      .order("created_at", { ascending: false });
    setItems((data as RsvpItem[]) ?? []);
  }, [invitationId, supabase]);

  useEffect(() => {
    loadRsvps();
  }, [loadRsvps]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback("");
    setSubmitting(true);

    const { error } = await supabase.from("rsvps").insert({
      invitation_id: invitationId,
      guest_name: guestName.trim(),
      attendance_status: status,
      guest_count: status === "hadir" ? guestCount : 0,
      message: message.trim() || null,
    });

    if (error) {
      setFeedback(`Gagal mengirim konfirmasi: ${error.message}`);
    } else {
      setFeedback("Terima kasih! Konfirmasi dan ucapan Anda sudah tersimpan.");
      setMessage("");
      await loadRsvps();
    }
    setSubmitting(false);
  }

  return (
    <section className="space-y-6 border-t border-slate-200 pt-6 text-left">
      <div className="text-center">
        <h2 className="text-lg font-bold text-slate-900">
          Konfirmasi Kehadiran (RSVP) & Ucapan
        </h2>
        <p className="text-xs text-slate-500">
          Silakan konfirmasi kehadiran dan kirim doa terbaik Anda.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-slate-700">
            Nama Anda
          </label>
          <input
            type="text"
            required
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Tulis nama lengkap Anda"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Kehadiran
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "hadir" | "tidak_hadir" | "ragu")
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="hadir">Hadir</option>
              <option value="ragu">Masih Ragu</option>
              <option value="tidak_hadir">Tidak Hadir</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Jumlah Tamu
            </label>
            <input
              type="number"
              min={1}
              max={10}
              disabled={status !== "hadir"}
              value={guestCount}
              onChange={(e) => setGuestCount(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Ucapan & Doa
          </label>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tulis ucapan dan doa untuk mempelai/tuan rumah..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>

        {feedback && (
          <p className="rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800">
            {feedback}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          style={{ backgroundColor: primaryColor }}
          className="w-full rounded-lg py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? "Mengirim..." : "Kirim Konfirmasi"}
        </button>
      </form>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-800">
          Ucapan Tamu ({items.length})
        </h3>
        {items.length === 0 ? (
          <p className="text-xs text-slate-500">
            Belum ada ucapan. Jadilah yang pertama mengirim doa!
          </p>
        ) : (
          <ul className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {items.map((item) => (
              <li
                key={item.id}
                className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {item.guest_name}
                  </p>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200">
                    {STATUS_LABEL[item.attendance_status]}
                    {item.attendance_status === "hadir"
                      ? ` (${item.guest_count} org)`
                      : ""}
                  </span>
                </div>
                {item.message && (
                  <p className="text-xs text-slate-600">{item.message}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
