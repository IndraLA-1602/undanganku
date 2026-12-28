"use client";

import { useState } from "react";
import type { InvitationContent } from "@/types/invitation";

interface InvitationPreviewProps {
  content: InvitationContent;
  guestName?: string;
  children?: React.ReactNode;
}

export default function InvitationPreview({
  content,
  guestName = "Bapak Andi",
  children,
}: InvitationPreviewProps) {
  const [copiedRek, setCopiedRek] = useState(false);

  const primaryColor = content.theme?.primaryColor || "#7c2d12";
  const backgroundColor = content.theme?.backgroundColor || "#fffbeb";

  async function handleCopyRekening(accountNumber: string) {
    if (!accountNumber) return;
    await navigator.clipboard.writeText(accountNumber);
    setCopiedRek(true);
    setTimeout(() => setCopiedRek(false), 2000);
  }

  return (
    <div
      className="min-h-full w-full py-8 px-4 flex items-center justify-center transition-colors"
      style={{ backgroundColor }}
    >
      <article className="w-full max-w-lg rounded-3xl bg-white/95 p-7 shadow-lg border border-black/5 text-center space-y-6">
        {content.cover.photoUrl && (
          <div className="overflow-hidden rounded-2xl border border-black/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={content.cover.photoUrl}
              alt={content.cover.coupleNames}
              className="w-full h-56 object-cover"
            />
          </div>
        )}

        <header className="space-y-2">
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: primaryColor }}
          >
            {content.cover.subtitle}
          </p>
          <h1
            className="text-3xl sm:text-4xl font-serif font-bold"
            style={{ color: primaryColor }}
          >
            {content.cover.coupleNames}
          </h1>
        </header>

        <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200">
          <p className="text-xs text-slate-500">Kepada Yth. Bapak/Ibu/Saudara/i:</p>
          <p className="mt-1 text-base font-semibold text-slate-900">
            {guestName}
          </p>
        </div>

        <p className="text-sm leading-relaxed text-slate-700">
          {content.cover.openingMessage}
        </p>

        <section
          className="rounded-2xl p-6 text-white space-y-2"
          style={{ backgroundColor: primaryColor }}
        >
          <h2 className="text-lg font-semibold">{content.event.title}</h2>
          <p className="text-sm opacity-95">{content.event.dateText}</p>
          <p className="text-sm opacity-90">{content.event.timeText}</p>
          <div className="pt-2 border-t border-white/20 space-y-1">
            <p className="font-medium">{content.event.locationName}</p>
            <p className="text-xs opacity-90">{content.event.locationAddress}</p>
          </div>
          {content.event.mapsUrl && (
            <div className="pt-3">
              <a
                href={content.event.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-lg bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100"
              >
                Buka Lokasi di Google Maps
              </a>
            </div>
          )}
        </section>

        {content.gift?.enabled && content.gift.accountNumber && (
          <section className="rounded-2xl bg-slate-50 p-5 border border-slate-200 space-y-2">
            <h2 className="text-sm font-bold text-slate-900">Amplop Digital</h2>
            <p className="text-xs text-slate-600">
              Doa restu Anda merupakan karunia terindah. Jika berkenan memberi
              tanda kasih, dapat melalui rekening berikut:
            </p>
            <div className="rounded-xl bg-white p-4 border border-slate-200 space-y-1">
              <p className="text-xs font-semibold uppercase text-slate-500">
                {content.gift.bankName}
              </p>
              <p className="text-lg font-mono font-bold text-slate-900">
                {content.gift.accountNumber}
              </p>
              <p className="text-xs text-slate-600">
                a.n. {content.gift.accountHolder}
              </p>
              <button
                type="button"
                onClick={() => handleCopyRekening(content.gift!.accountNumber)}
                style={{ backgroundColor: primaryColor }}
                className="mt-2 rounded-lg px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
              >
                {copiedRek ? "Nomor Rekening Tersalin!" : "Salin Nomor Rekening"}
              </button>
            </div>
          </section>
        )}

        {children}

        <footer className="text-xs text-slate-400">
          Dibuat dengan UndanganKu
        </footer>
      </article>
    </div>
  );
}
