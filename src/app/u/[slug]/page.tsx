import { createClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import type { InvitationContent } from "@/types/invitation";
import RsvpSection from "@/components/RsvpSection";

function getPublicSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ to?: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = getPublicSupabase();
  const { data } = await supabase
    .from("invitations")
    .select("title, meta_title")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  return {
    title: data?.meta_title || data?.title || "Undangan Digital — UndanganKu",
    description: "Anda diundang untuk menghadiri acara spesial kami.",
  };
}

export default async function PublicInvitationPage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const { to } = await searchParams;
  const guestName = to?.trim() || "Tamu Undangan";

  const supabase = getPublicSupabase();
  const { data: invitation } = await supabase
    .from("invitations")
    .select("id, title, published_json")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!invitation || !invitation.published_json) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-md rounded-2xl bg-white p-8 shadow-sm border border-slate-200">
          <h1 className="text-xl font-bold text-slate-900">
            Undangan Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Alamat undangan ini belum diterbitkan atau sudah tidak aktif.
          </p>
        </div>
      </main>
    );
  }

  const content = invitation.published_json as InvitationContent;
  const primaryColor = content.theme?.primaryColor || "#7c2d12";
  const backgroundColor = content.theme?.backgroundColor || "#fffbeb";

  return (
    <main
      className="min-h-screen py-10 px-4 flex items-center justify-center"
      style={{ backgroundColor }}
    >
      <article className="w-full max-w-lg rounded-3xl bg-white/90 p-8 shadow-lg border border-black/5 text-center space-y-8">
        <header className="space-y-2">
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: primaryColor }}
          >
            {content.cover.subtitle}
          </p>
          <h1
            className="text-4xl font-serif font-bold"
            style={{ color: primaryColor }}
          >
            {content.cover.coupleNames}
          </h1>
        </header>

        <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200">
          <p className="text-xs text-slate-500">Kepada Yth. Bapak/Ibu/Saudara/i:</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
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

        <RsvpSection
          invitationId={invitation.id}
          defaultGuestName={guestName}
          primaryColor={primaryColor}
        />

        <footer className="text-xs text-slate-400">
          Dibuat dengan UndanganKu
        </footer>
      </article>
    </main>
  );
}
