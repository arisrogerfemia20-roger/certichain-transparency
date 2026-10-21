import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { DashboardShell, Panel } from "@/components/certichain/DashboardShell";
import { CertificateTable } from "@/components/certichain/CertificateTable";
import { Input } from "@/components/ui/input";
import { useCertificates, type CertStatus } from "@/lib/certificates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/certificates")({
  head: () => ({
    meta: [
      { title: "Daftar Sertifikat — CertiChain" },
      { name: "description", content: "Daftar seluruh sertifikat bantuan pendidikan beserta statusnya." },
      { property: "og:title", content: "Daftar Sertifikat — CertiChain" },
      { property: "og:description", content: "Cari dan filter sertifikat bantuan pendidikan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CertList,
});

const filters: ("Semua" | CertStatus)[] = ["Semua", "Valid", "Pending", "Rejected"];

function CertList() {
  const { certificates } = useCertificates();
  const [q, setQ] = useState("");
  const [f, setF] = useState<(typeof filters)[number]>("Semua");
  const data = certificates.filter(
    (c) => (f === "Semua" || c.status === f) &&
      [c.id, c.recipient, c.program].some((v) => v.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <DashboardShell title="Daftar Sertifikat" subtitle="Semua sertifikat yang tercatat pada ledger simulasi.">
      <Panel>
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kode, nama, program…" className="pl-9" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {filters.map((x) => (
              <button key={x} onClick={() => setF(x)}
                className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  f === x ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>
                {x}
              </button>
            ))}
          </div>
        </div>
        <CertificateTable data={data} empty="Tidak ada sertifikat yang cocok." />
      </Panel>
    </DashboardShell>
  );
}
