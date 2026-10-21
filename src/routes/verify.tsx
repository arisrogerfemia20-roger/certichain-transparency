import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { z } from "zod";
import { DashboardShell, Panel } from "@/components/certichain/DashboardShell";
import { VerificationProof } from "@/components/certichain/VerificationProof";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCertificates } from "@/lib/certificates";

export const Route = createFileRoute("/verify")({
  validateSearch: z.object({ code: z.string().max(40).optional() }),
  head: () => ({
    meta: [
      { title: "Verifikasi Sertifikat — CertiChain" },
      { name: "description", content: "Cek keaslian sertifikat bantuan pendidikan berdasarkan kode." },
      { property: "og:title", content: "Verifikasi Sertifikat — CertiChain" },
      { property: "og:description", content: "Masukkan kode sertifikat untuk melihat bukti verifikasi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Verify,
});

function Verify() {
  const { code } = Route.useSearch();
  const navigate = useNavigate({ from: "/verify" });
  const { find } = useCertificates();
  const [q, setQ] = useState(code ?? "");
  const [err, setErr] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return setErr("Masukkan kode sertifikat terlebih dahulu.");
    setErr("");
    navigate({ search: { code: q.trim().toUpperCase() } });
  };

  return (
    <DashboardShell title="Verifikasi Sertifikat" subtitle="Untuk publik & verifier — tanpa login, tanpa private key.">
      <Panel>
        <form onSubmit={submit} className="flex flex-col gap-2 p-5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Contoh: CERT-001" className="pl-9 font-mono" />
          </div>
          <Button type="submit">Verifikasi</Button>
        </form>
        {err && <p className="px-5 pb-4 text-xs font-medium text-destructive">{err}</p>}
        <p className="px-5 pb-4 text-xs text-muted-foreground">Coba: CERT-001 (valid), CERT-003 (pending), CERT-005 (rejected), CERT-999 (tidak ada).</p>
      </Panel>
      {code && <VerificationProof cert={find(code)} code={code} />}
    </DashboardShell>
  );
}
