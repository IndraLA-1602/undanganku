"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_INVITATION_JSON,
  type InvitationContent,
} from "@/types/invitation";
import InvitationPreview from "@/components/InvitationPreview";

type ActiveTab = "theme" | "cover" | "event" | "gift" | "ai";

const COLOR_PRESETS = [
  { name: "Klasik Jawa", primary: "#7c2d12", bg: "#fffbeb" },
  { name: "Botanical Sage", primary: "#166534", bg: "#f0fdf4" },
  { name: "Navy Elegan", primary: "#1e3a8a", bg: "#eff6ff" },
  { name: "Rose Romantis", primary: "#be185d", bg: "#fdf2f8" },
];

async function compressImageToWebp(file: File, maxWidth = 1000): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, width, height);

  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => resolve(blob || file),
      "image/webp",
      0.8
    );
  });
}

export default function VisualEditorPage() {
  const params = useParams<{ id: string }>();
  const invitationId = params.id;
  const router = useRouter();
  const supabase = createClient();

  const [userId, setUserId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [history, setHistory] = useState<InvitationContent[]>([
    DEFAULT_INVITATION_JSON,
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<ActiveTab>("cover");
  const [viewMode, setViewMode] = useState<"mobile" | "desktop">("mobile");
  const [statusMsg, setStatusMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const content = history[historyIndex];
  const gift = content.gift ?? {
    enabled: false,
    bankName: "BCA",
    accountNumber: "",
    accountHolder: "",
  };

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) {
        router.replace("/login");
        return;
      }
      setUserId(authData.user.id);

      const { data: inv } = await supabase
        .from("invitations")
        .select("title, slug, draft_json")
        .eq("id", invitationId)
        .maybeSingle();

      if (!inv) {
        router.replace("/dashboard");
        return;
      }

      setTitle(inv.title);
      setSlug(inv.slug);
      const initial =
        (inv.draft_json as InvitationContent) || DEFAULT_INVITATION_JSON;
      setHistory([initial]);
      setHistoryIndex(0);
      setLoading(false);
    }
    load();
  }, [invitationId, router, supabase]);

  function updateContent(next: InvitationContent) {
    const trimmed = history.slice(0, historyIndex + 1);
    setHistory([...trimmed, next]);
    setHistoryIndex(trimmed.length);
  }

  function handleUndo() {
    if (historyIndex > 0) setHistoryIndex(historyIndex - 1);
  }

  function handleRedo() {
    if (historyIndex < history.length - 1) setHistoryIndex(historyIndex + 1);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !userId) return;

    setUploading(true);
    setStatusMsg("");
    try {
      const compressed = await compressImageToWebp(file);
      const filePath = `${userId}/${invitationId}-${Date.now()}.webp`;

      const { error: uploadError } = await supabase.storage
        .from("invitation-media")
        .upload(filePath, compressed, {
          contentType: "image/webp",
          upsert: true,
        });

      if (uploadError) {
        setStatusMsg(`Gagal upload foto: ${uploadError.message}`);
        setUploading(false);
        return;
      }

      const { data: urlData } = supabase.storage
        .from("invitation-media")
        .getPublicUrl(filePath);

      await supabase.from("media_assets").insert({
        user_id: userId,
        invitation_id: invitationId,
        file_url: urlData.publicUrl,
        file_type: "image",
        file_size_bytes: compressed.size,
      });

      updateContent({
        ...content,
        cover: { ...content.cover, photoUrl: urlData.publicUrl },
      });
      setStatusMsg(
        "Foto berhasil diunggah & dikompresi! Klik Terbitkan agar tampil di link publik."
      );
    } catch {
      setStatusMsg("Gagal memproses foto. Coba pilih file JPG atau PNG lain.");
    }
    setUploading(false);
  }

  async function handleSaveDraft() {
    setSaving(true);
    setStatusMsg("");
    const { error } = await supabase
      .from("invitations")
      .update({
        draft_json: content,
        updated_at: new Date().toISOString(),
      })
      .eq("id", invitationId);

    setStatusMsg(
      error ? `Gagal menyimpan draf: ${error.message}` : "Draf berhasil disimpan."
    );
    setSaving(false);
  }

  async function handlePublish() {
    setSaving(true);
    setStatusMsg("");
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("invitations")
      .update({
        draft_json: content,
        published_json: content,
        status: "published",
        published_at: now,
        updated_at: now,
      })
      .eq("id", invitationId);

    setStatusMsg(
      error
        ? `Gagal menerbitkan: ${error.message}`
        : "Undangan berhasil diterbitkan! Perubahan kini tampil di link publik."
    );
    setSaving(false);
  }

  async function handleAiGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: aiPrompt,
          coupleNames: content.cover.coupleNames,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Gagal memanggil AI.");
      } else {
        const s = data.suggestion;
        updateContent({
          ...content,
          theme: {
            primaryColor: s.primaryColor || content.theme.primaryColor,
            backgroundColor: s.backgroundColor || content.theme.backgroundColor,
          },
          cover: {
            ...content.cover,
            subtitle: s.subtitle || content.cover.subtitle,
            openingMessage: s.openingMessage || content.cover.openingMessage,
          },
        });
        setStatusMsg(
          "Saran AI diterapkan! Anda bisa klik Undo jika ingin kembali."
        );
      }
    } catch {
      setStatusMsg("Gagal terhubung ke AI Design Assistant.");
    }
    setAiLoading(false);
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-100">
        <p className="text-slate-600">Membuka Visual Editor...</p>
      </main>
    );
  }

  const tabTitle: Record<ActiveTab, string> = {
    theme: "Tema & Warna",
    cover: "Sampul, Foto & Nama",
    event: "Detail Acara & Maps",
    gift: "Amplop Digital",
    ai: "AI Design Assistant",
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            ← Dashboard
          </Link>
          <div>
            <h1 className="text-sm font-bold text-slate-900">{title}</h1>
            <p className="text-[11px] text-slate-500">/u/{slug}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleUndo}
            disabled={historyIndex === 0}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            Undo
          </button>
          <button
            onClick={handleRedo}
            disabled={historyIndex === history.length - 1}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            Redo
          </button>

          <div className="mx-1 flex rounded-lg border border-slate-300 p-0.5 bg-slate-50">
            <button
              onClick={() => setViewMode("mobile")}
              className={`rounded-md px-3 py-1 text-xs font-medium ${
                viewMode === "mobile"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600"
              }`}
            >
              Mode HP
            </button>
            <button
              onClick={() => setViewMode("desktop")}
              className={`rounded-md px-3 py-1 text-xs font-medium ${
                viewMode === "desktop"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600"
              }`}
            >
              Desktop
            </button>
          </div>

          <button
            onClick={handleSaveDraft}
            disabled={saving}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            Simpan Draf
          </button>
          <button
            onClick={handlePublish}
            disabled={saving}
            className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {saving ? "Memproses..." : "Terbitkan"}
          </button>
        </div>
      </header>

      {statusMsg && (
        <div className="bg-emerald-50 px-5 py-2 text-center text-xs font-medium text-emerald-800 border-b border-emerald-200">
          {statusMsg}{" "}
          <Link
            href={`/u/${slug}?to=Bapak+Andi`}
            target="_blank"
            className="underline font-bold ml-2"
          >
            Lihat Halaman Publik →
          </Link>
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        <aside className="lg:col-span-2 bg-white border-r border-slate-200 p-4 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Seksi Undangan
          </p>
          {(Object.keys(tabTitle) as ActiveTab[]).map((key) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`w-full text-left rounded-lg px-3 py-2 text-sm font-medium transition ${
                activeTab === key
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {tabTitle[key]}
            </button>
          ))}
        </aside>

        <section className="lg:col-span-6 p-6 flex items-start justify-center overflow-y-auto">
          <div
            className={`w-full overflow-hidden rounded-3xl shadow-xl border border-slate-300 bg-white transition-all ${
              viewMode === "mobile" ? "max-w-[390px]" : "max-w-2xl"
            }`}
          >
            <InvitationPreview content={content} guestName="Bapak Andi" />
          </div>
        </section>

        <aside className="lg:col-span-4 bg-white border-l border-slate-200 p-5 space-y-4 overflow-y-auto">
          <h2 className="text-sm font-bold text-slate-900">
            Pengaturan: {tabTitle[activeTab]}
          </h2>

          {activeTab === "theme" && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">
                  Preset Palet Cepat
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {COLOR_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      onClick={() =>
                        updateContent({
                          ...content,
                          theme: {
                            primaryColor: p.primary,
                            backgroundColor: p.bg,
                          },
                        })
                      }
                      className="flex items-center gap-2 rounded-lg border border-slate-200 p-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/10"
                        style={{ backgroundColor: p.primary }}
                      />
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Warna Utama
                  </label>
                  <input
                    type="color"
                    value={content.theme.primaryColor}
                    onChange={(e) =>
                      updateContent({
                        ...content,
                        theme: { ...content.theme, primaryColor: e.target.value },
                      })
                    }
                    className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Warna Latar
                  </label>
                  <input
                    type="color"
                    value={content.theme.backgroundColor}
                    onChange={(e) =>
                      updateContent({
                        ...content,
                        theme: {
                          ...content.theme,
                          backgroundColor: e.target.value,
                        },
                      })
                    }
                    className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-300"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "cover" && (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Foto Sampul (Otomatis Kompres WebP)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={handlePhotoUpload}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
                />
                {uploading && (
                  <p className="text-xs text-indigo-700">
                    Mengompresi & mengunggah foto...
                  </p>
                )}
                {content.cover.photoUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({
                        ...content,
                        cover: { ...content.cover, photoUrl: "" },
                      })
                    }
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Hapus Foto Sampul
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Subjudul Atas
                </label>
                <input
                  type="text"
                  value={content.cover.subtitle}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      cover: { ...content.cover, subtitle: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nama Mempelai / Acara
                </label>
                <input
                  type="text"
                  value={content.cover.coupleNames}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      cover: { ...content.cover, coupleNames: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Kalimat Pembuka
                </label>
                <textarea
                  rows={4}
                  value={content.cover.openingMessage}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      cover: {
                        ...content.cover,
                        openingMessage: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>
          )}

          {activeTab === "event" && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Judul Sesi Acara
                </label>
                <input
                  type="text"
                  value={content.event.title}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      event: { ...content.event, title: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Tanggal Acara
                </label>
                <input
                  type="text"
                  value={content.event.dateText}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      event: { ...content.event, dateText: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Waktu
                </label>
                <input
                  type="text"
                  value={content.event.timeText}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      event: { ...content.event, timeText: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nama Gedung / Lokasi
                </label>
                <input
                  type="text"
                  value={content.event.locationName}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      event: { ...content.event, locationName: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Alamat Lengkap
                </label>
                <textarea
                  rows={2}
                  value={content.event.locationAddress}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      event: {
                        ...content.event,
                        locationAddress: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Link Google Maps (Opsional)
                </label>
                <input
                  type="url"
                  value={content.event.mapsUrl || ""}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      event: { ...content.event, mapsUrl: e.target.value },
                    })
                  }
                  placeholder="https://maps.google.com/?q=Monas+Jakarta"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>
          )}

          {activeTab === "gift" && (
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gift.enabled}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      gift: { ...gift, enabled: e.target.checked },
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300"
                />
                Tampilkan Seksi Amplop Digital
              </label>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nama Bank / E-Wallet
                </label>
                <input
                  type="text"
                  value={gift.bankName}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      gift: { ...gift, bankName: e.target.value },
                    })
                  }
                  placeholder="Contoh: BCA / Mandiri / BSI / GoPay"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nomor Rekening / No. E-Wallet
                </label>
                <input
                  type="text"
                  value={gift.accountNumber}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      gift: { ...gift, accountNumber: e.target.value },
                    })
                  }
                  placeholder="Contoh: 1234567890"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Atas Nama
                </label>
                <input
                  type="text"
                  value={gift.accountHolder}
                  onChange={(e) =>
                    updateContent({
                      ...content,
                      gift: { ...gift, accountHolder: e.target.value },
                    })
                  }
                  placeholder="Contoh: Dimas Pratama"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>
          )}

          {activeTab === "ai" && (
            <form onSubmit={handleAiGenerate} className="space-y-3">
              <p className="text-xs text-slate-600">
                Ceritakan konsep acara Anda, AI akan otomatis memilihkan palet
                warna, subjudul, dan kalimat pembuka yang cocok.
              </p>
              <textarea
                rows={4}
                required
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Contoh: Pernikahan adat Sunda yang hangat, bernuansa hijau zamrud dan krem lembut, gaya bahasa santun."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {aiLoading ? "AI sedang merancang..." : "Terapkan Desain dari AI"}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
