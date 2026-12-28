"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Html5Qrcode } from "html5-qrcode";
import { createClient } from "@/lib/supabase/client";

interface CheckinItem {
  id: string;
  checked_in_at: string;
  guests: { name: string; group_label: string | null } | null;
}

export default function CheckinPage() {
  const params = useParams<{ id: string }>();
  const invitationId = params.id;
  const router = useRouter();
  const supabase = createClient();

  const [title, setTitle] = useState("");
  const [manualToken, setManualToken] = useState("");
  const [checkins, setCheckins] = useState<CheckinItem[]>([]);
  const [statusBox, setStatusBox] = useState<{
    type: "success" | "warn" | "error";
    text: string;
  } | null>(null);
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const loadData = useCallback(async () => {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      router.replace("/login");
      return;
    }

    const { data: inv } = await supabase
      .from("invitations")
      .select("title")
      .eq("id", invitationId)
      .maybeSingle();
    if (!inv) {
      router.replace("/dashboard");
      return;
    }
    setTitle(inv.title);

    const { data: rows } = await supabase
      .from("checkins")
      .select("id, checked_in_at, guests(name, group_label)")
      .eq("invitation_id", invitationId)
      .order("checked_in_at", { ascending: false });

    setCheckins((rows as unknown as CheckinItem[]) ?? []);
  }, [invitationId, router, supabase]);

  useEffect(() => {
    loadData();
    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [loadData]);

  const processQrToken = useCallback(
    async (rawToken: string) => {
      const token = rawToken.trim();
      if (!token) return;

      const { data: guest } = await supabase
        .from("guests")
        .select("id, name, group_label")
        .eq("invitation_id", invitationId)
        .eq("qr_token", token)
        .maybeSingle();

      if (!guest) {
        setStatusBox({
          type: "error",
          text: "Kode QR tidak dikenali untuk undangan ini.",
        });
        return;
      }

      const { error } = await supabase.from("checkins").insert({
        invitation_id: invitationId,
        guest_id: guest.id,
        checked_in_by: "Panitia",
        actual_guest_count: 1,
      });

      if (error) {
        if (error.code === "23505") {
          setStatusBox({
            type: "warn",
            text: `${guest.name} sudah pernah check-in sebelumnya.`,
          });
        } else {
          setStatusBox({
            type: "error",
            text: `Gagal mencatat check-in: ${error.message}`,
          });
        }
        return;
      }

      setStatusBox({
        type: "success",
        text: `Check-in berhasil! Selamat datang, ${guest.name} (${guest.group_label || "Tamu"}).`,
      });
      setManualToken("");
      await loadData();
    },
    [invitationId, loadData, supabase]
  );

  async function toggleCamera() {
    if (scanning && scannerRef.current) {
      await scannerRef.current.stop().catch(() => {});
      setScanning(false);
      return;
    }

    try {
      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;
      setScanning(true);
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          await scanner.stop().catch(() => {});
          setScanning(false);
          await processQrToken(decodedText);
        },
        () => {}
      );
    } catch {
      setScanning(false);
      setStatusBox({
        type: "error",
        text: "Kamera tidak dapat diakses. Gunakan kolom input kode QR di bawah.",
      });
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              QR Check-in — {title}
            </h1>
            <p className="text-sm text-slate-600">
              Pindai QR Code tamu lewat kamera atau masukkan kode QR secara manual.
            </p>
          </div>
          <Link
            href={`/dashboard/${invitationId}/guests`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Kembali ke Daftar Tamu
          </Link>
        </header>

        {statusBox && (
          <div
            className={`rounded-2xl p-4 text-sm font-medium border ${
              statusBox.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : statusBox.type === "warn"
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-rose-50 text-rose-800 border-rose-200"
            }`}
          >
            {statusBox.text}
          </div>
        )}

        <section className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Scanner Kamera
            </h2>
            <button
              onClick={toggleCamera}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {scanning ? "Hentikan Kamera" : "Mulai Scan Kamera"}
            </button>
          </div>
          <div
            id="qr-reader"
            className="overflow-hidden rounded-xl bg-slate-100 min-h-[40px]"
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              processQrToken(manualToken);
            }}
            className="pt-4 border-t border-slate-200 flex gap-2"
          >
            <input
              type="text"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              placeholder="Atau tempel kode qr_token tamu di sini..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Check-in
            </button>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Tamu Sudah Hadir ({checkins.length})
          </h2>
          {checkins.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">
              Belum ada tamu yang melakukan check-in.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-200">
              {checkins.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {item.guests?.name || "Tamu"}
                    </p>
                    <p className="text-xs text-slate-500">
                      Grup: {item.guests?.group_label || "-"}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500">
                    {new Date(item.checked_in_at).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    WIB
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
