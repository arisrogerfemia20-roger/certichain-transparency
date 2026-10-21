import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Clock, FileBadge } from "lucide-react";
import { DashboardShell, Panel } from "@/components/certichain/DashboardShell";
import { StatCard } from "@/components/certichain/StatCard";
import { CertificateTable } from "@/components/certichain/CertificateTable";
import { STUDENTS, useCertificates } from "@/lib/certificates";

export const Route = createFileRoute("/student")({
  head: () => ({
    meta: [
      { title: "Dashboard Mahasiswa — CertiChain" },
      { name: "description", content: "Lihat sertifikat bantuan pendidikan milik Anda." },
      { property: "og:title", content: "Dashboard Mahasiswa — CertiChain" },
      { property: "og:description", content: "Sertifikat bantuan pendidikan milik mahasiswa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Student,
});

function Student() {
  const { certificates } = useCertificates();
  const [sid, setSid] = useState(STUDENTS[0]!.id);
  const student = STUDENTS.find((s) => s.id === sid)!;
  const mine = certificates.filter((c) => c.studentId === sid);
  return (
    <DashboardShell
      title={`Halo, ${student.name}`}
      subtitle={`ID ${student.id} · Sertifikat bantuan milik Anda`}
      actions={
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Akun demo:</span>
          <select value={sid} onChange={(e) => setSid(e.target.value)} className="h-9 rounded-md border bg-card px-2 text-sm">
            {STUDENTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Sertifikat Saya" value={mine.length} icon={FileBadge} />
        <StatCard label="Valid" value={mine.filter((c) => c.status === "Valid").length} icon={CheckCircle2} tone="success" />
        <StatCard label="Dalam Proses" value={mine.filter((c) => c.status === "Pending").length} icon={Clock} tone="warning" />
      </div>
      <Panel title="Sertifikat Saya">
        <CertificateTable data={mine} empty="Anda belum memiliki sertifikat." />
      </Panel>
    </DashboardShell>
  );
}
