"use client";

import type { InvitationContent } from "@/types/invitation";

interface InvitationPreviewProps {
  content: InvitationContent;
  guestName?: string;
}

export default function InvitationPreview({
  content,
  guestName = "Bapak Andi",
}: InvitationPreviewProps) {
  const primaryColor = content.theme?.primaryColor || "#7c2d12";
  const backgroundColor = content.theme?.backgroundColor || "#fffbeb";

  return (
    <div
      className="min-h-full w-full py-8 px-4 flex items-center justify-center transition-colors"
      style={{ backgroundColor }}
    >
      <article className="w-full max-w-lg rounded-3xl bg-white/95 p-7 shadow-lg border border-black/5 text-center space-y-6">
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
          <div className="pt-2 border-t border-white/20">
            <p className="font-medium">{content.event.locationName}</p>
            <p className="text-xs opacity-90">{content.event.locationAddress}</p>
          </div>
        </section>

        <footer className="text-xs text-slate-400">
          Dibuat dengan UndanganKu
        </footer>
      </article>
    </div>
  );
}
