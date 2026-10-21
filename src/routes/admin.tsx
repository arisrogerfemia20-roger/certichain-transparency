import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Clock, FileBadge, XCircle } from "lucide-react";
import { DashboardShell, Panel } from "@/components/certichain/DashboardShell";
import { StatCard } from "@/components/certichain/StatCard";
import { MonthlyChart } from "@/components/certichain/MonthlyChart";
import { CertificateTable } from "@/components/certichain/CertificateTable";
import { AddCertificateForm } from "@/components/certichain/AddCertificateForm";
import { useCertificates } from "@/lib/certificates";
import { DistributionRecorder } from "@/components/certichain/DistributionRecorder";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Dashboard Admin — CertiChain" },
      { name: "description", content: "Kelola dan pantau sertifikat bantuan pendidikan di CertiChain." },
      { property: "og:title", content: "Dashboard Admin — CertiChain" },
      { property: "og:description", content: "Statistik dan pengelolaan sertifikat bantuan pendidikan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const { certificates } = useCertificates();
  const count = (s: string) => certificates.filter((c) => c.status === s).length;
  return (
    <DashboardShell title="Dashboard Admin" subtitle="Ringkasan distribusi sertifikat bantuan pendidikan (data dummy)." actions={<DistributionRecorder />}>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Sertifikat" value={certificates.length} icon={FileBadge} hint="Seluruh catatan" />
        <StatCard label="Valid" value={count("Valid")} icon={CheckCircle2} tone="success" hint="Terverifikasi" />
        <StatCard label="Pending" value={count("Pending")} icon={Clock} tone="warning" hint="Menunggu review" />
        <StatCard label="Rejected" value={count("Rejected")} icon={XCircle} tone="destructive" hint="Ditolak" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Sertifikat per Bulan" description="Tahun 2026, dikelompokkan per status" className="lg:col-span-2">
          <div className="p-4"><MonthlyChart data={certificates} /></div>
        </Panel>
        <Panel title="Tambah Sertifikat" description="Buat sertifikat dummy baru">
          <div className="p-5"><AddCertificateForm /></div>
        </Panel>
      </div>
      <Panel title="Sertifikat Terbaru" description={`${certificates.length} catatan`}>
        <CertificateTable data={certificates.slice(0, 8)} />
      </Panel>
    </DashboardShell>
  );
}
