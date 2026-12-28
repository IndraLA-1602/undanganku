import Link from "next/link";

const FEATURES = [
  {
    title: "Marketplace Template",
    desc: "Pilih berbagai tema pernikahan, khitanan, hingga ulang tahun dalam Rupiah.",
  },
  {
    title: "Visual Invitation Editor",
    desc: "Atur warna, teks, dan detail acara dengan pratinjau langsung Mode HP & Desktop.",
  },
  {
    title: "AI Design Assistant",
    desc: "Minta bantuan AI merancang palet warna dan kalimat undangan berbahasa Indonesia.",
  },
  {
    title: "Guest Management & WA",
    desc: "Kelola daftar tamu dan kirim link undangan personal langsung ke WhatsApp.",
  },
  {
    title: "RSVP & Buku Ucapan",
    desc: "Tamu dapat mengonfirmasi kehadiran dan mengirim doa langsung dari undangan.",
  },
  {
    title: "QR Code Check-in",
    desc: "Setiap tamu mendapat QR unik yang bisa dipindai panitia langsung dari browser HP.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-5xl px-6 py-4 flex items-center justify-between">
          <span className="text-lg font-bold tracking-tight">UndanganKu</span>
          <nav className="flex items-center gap-3">
            <Link
              href="/templates"
              className="text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              Template
            </Link>
            <Link
              href="/dashboard"
              className="text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              Dashboard
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Masuk / Daftar
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-16 text-center space-y-6">
        <span className="inline-block rounded-full bg-amber-100 px-4 py-1 text-xs font-semibold text-amber-900">
          Platform Undangan Digital Indonesia
        </span>
        <h1 className="mx-auto max-w-3xl text-4xl sm:text-5xl font-bold tracking-tight text-slate-900">
          Buat & Kelola Undangan Digital Modern dalam Hitungan Menit
        </h1>
        <p className="mx-auto max-w-2xl text-base text-slate-600">
          Dilengkapi Visual Editor, AI Design Assistant, Manajemen Tamu, RSVP,
          dan QR Check-in — siap dibagikan ke WhatsApp dan tampil rapi di semua HP.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/login"
            className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Mulai Buat Undangan Gratis
          </Link>
          <Link
            href="/templates"
            className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            Lihat Marketplace Template
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-20">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-2"
            >
              <h2 className="text-base font-bold text-slate-900">{f.title}</h2>
              <p className="text-sm text-slate-600">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} UndanganKu — Dibangun dari nol dengan Next.js & Supabase.
      </footer>
    </main>
  );
}
