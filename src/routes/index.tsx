import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Eye, FileCheck2, GraduationCap, ShieldCheck, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/certichain/Logo";
import { StatusBadge } from "@/components/certichain/StatusBadge";
import { dummyHash, NETWORK, useCertificates } from "@/lib/certificates";
import { NetworkStatus, WalletControl } from "@/components/certichain/WalletControl";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CertiChain — Transparansi Distribusi Bantuan Pendidikan" },
      { name: "description", content: "Blockchain distribution tracker untuk transparansi distribusi bantuan pendidikan di Indonesia." },
      { property: "og:title", content: "CertiChain — Transparansi Bantuan Pendidikan" },
      { property: "og:description", content: "Lacak dan verifikasi sertifikat bantuan pendidikan secara transparan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const roles = [
  { icon: UserCog, title: "Admin", desc: "Menerbitkan dan memantau sertifikat bantuan beserta statistiknya.", to: "/admin" },
  { icon: GraduationCap, title: "Mahasiswa", desc: "Melihat seluruh sertifikat bantuan yang diterima.", to: "/student" },
  { icon: Eye, title: "Publik / Verifier", desc: "Memeriksa keaslian sertifikat cukup dengan kode.", to: "/verify" },
] as const;

function Landing() {
  const { certificates } = useCertificates();
  const valid = certificates.filter((c) => c.status === "Valid").length;
  const hash = dummyHash("CERT-001");
  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden bg-hero text-ink-foreground">
        <div className="absolute inset-0 grid-lines" />
        <div className="relative mx-auto max-w-6xl px-5">
           <nav className="flex min-h-16 flex-wrap items-center justify-between gap-3 py-3">
            <Logo dark />
             <div className="flex flex-wrap items-center gap-1 text-sm">
               <Link to="/certificates" className="rounded-md px-2 py-2 opacity-80 hover:opacity-100 sm:px-3">Sertifikat</Link>
               <Link to="/verify" className="rounded-md px-2 py-2 opacity-80 hover:opacity-100 sm:px-3">Verifikasi</Link>
               <WalletControl />
            </div>
          </nav>
          <div className="grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-ink-foreground/20 px-3 py-1 text-xs">
                 <NetworkStatus />
              </span>
              <h1 className="mt-5 text-4xl font-bold leading-tight md:text-6xl">
                Bantuan pendidikan yang <span className="text-sidebar-primary">bisa dilacak</span> siapa saja.
              </h1>
              <p className="mt-5 max-w-lg text-base opacity-80 md:text-lg">
                Blockchain distribution tracker untuk meningkatkan transparansi distribusi bantuan pendidikan di Indonesia.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90">
                  <Link to="/verify">Verifikasi Sertifikat <ArrowRight className="h-4 w-4" /></Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="border-ink-foreground/30 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground">
                  <Link to="/admin">Dashboard Admin</Link>
                </Button>
              </div>
            </div>
            <div className="rounded-2xl border border-ink-foreground/15 bg-ink-foreground/5 p-6 font-mono text-sm backdrop-blur">
              <div className="mb-4 flex items-center gap-2 text-xs opacity-70"><ShieldCheck className="h-4 w-4" /> Bukti verifikasi</div>
              {[
                ["Certificate ID", "CERT-001"],
                ["Status", <StatusBadge key="s" status="Valid" className="bg-card" />],
                ["Verification Hash", `${hash.slice(0, 10)}…`],
                ["Network", NETWORK],
              ].map(([k, v], i) => (
                <div key={i} className="flex items-center justify-between gap-4 border-b border-ink-foreground/10 py-3 last:border-0">
                  <span className="opacity-60">{k}</span><span className="text-right">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-3 gap-4 px-5 py-10 text-center">
        {[["Sertifikat tercatat", certificates.length], ["Terverifikasi valid", valid], ["Institusi (dummy)", 3]].map(([l, v]) => (
          <div key={l as string}><p className="font-display text-3xl font-bold text-primary md:text-4xl">{v}</p><p className="text-xs text-muted-foreground md:text-sm">{l}</p></div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <h2 className="text-2xl font-bold md:text-3xl">Satu catatan, tiga peran</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {roles.map((r) => (
            <Link key={r.title} to={r.to} className="group rounded-xl border bg-card p-6 shadow-card transition-all hover:-translate-y-0.5 hover:border-primary">
              <r.icon className="h-8 w-8 text-primary" />
              <h3 className="mt-4 text-lg font-semibold">{r.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{r.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">Buka <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
            </Link>
          ))}
        </div>
        <div className="mt-10 flex items-start gap-3 rounded-xl border bg-accent/50 p-5 text-sm">
          <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <p>Semua data di CertiChain adalah <b>data dummy</b> untuk simulasi. Kami <b>tidak pernah</b> meminta private key atau seed phrase.</p>
        </div>
      </section>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">© 2026 CertiChain · Simulasi edukasi</footer>
    </div>
  );
}
