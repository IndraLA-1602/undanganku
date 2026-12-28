export const instant = false;

import { createClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import type { InvitationContent } from "@/types/invitation";
import InvitationPreview from "@/components/InvitationPreview";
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

  return (
    <main className="min-h-screen">
      <InvitationPreview content={content} guestName={guestName}>
        <RsvpSection
          invitationId={invitation.id}
          defaultGuestName={guestName}
          primaryColor={primaryColor}
        />
      </InvitationPreview>
    </main>
  );
}
