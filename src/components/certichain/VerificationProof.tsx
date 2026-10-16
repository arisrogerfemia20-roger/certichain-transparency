import { ShieldCheck, ShieldX } from "lucide-react";
import { NETWORK, dummyHash, formatDate, type Certificate } from "@/lib/certificates";
import { StatusBadge } from "./StatusBadge";

export function VerificationProof({ cert, code }: { cert: Certificate | undefined; code: string }) {
  if (!cert) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6">
        <div className="flex items-center gap-3">
          <ShieldX className="h-8 w-8 text-destructive" />
          <div>
            <h3 className="text-lg font-semibold text-destructive">Tidak Valid</h3>
            <p className="text-sm text-muted-foreground">Sertifikat dengan kode <span className="font-mono font-semibold">{code.toUpperCase()}</span> tidak ditemukan.</p>
          </div>
        </div>
      </div>
    );
  }
  const valid = cert.status === "Valid";
  const hash = dummyHash(cert.id);
  const rows: [string, React.ReactNode][] = [
    ["Certificate ID", <span className="font-mono font-semibold">{cert.id}</span>],
    ["Status", <StatusBadge status={cert.status} />],
    ["Verification Hash", <span className="font-mono text-xs break-all">{hash.slice(0, 10)}…{hash.slice(-6)}</span>],
    ["Network", NETWORK],
    ["Penerima", cert.recipient],
    ["Program", cert.program],
    ["Institusi", cert.institution],
    ["Tanggal terbit", formatDate(cert.issuedAt)],
  ];
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-card">
      <div className={`flex items-center gap-3 p-5 ${valid ? "bg-success/10" : "bg-destructive/5"}`}>
        {valid ? <ShieldCheck className="h-9 w-9 text-success" /> : <ShieldX className="h-9 w-9 text-destructive" />}
        <div>
          <h3 className={`text-lg font-semibold ${valid ? "text-success" : "text-destructive"}`}>{valid ? "Sertifikat Valid" : "Tidak Valid"}</h3>
          <p className="text-sm text-muted-foreground">
            {valid ? "Data cocok dengan catatan pada ledger simulasi." : `Sertifikat berstatus ${cert.status}, belum dapat diverifikasi.`}
          </p>
        </div>
      </div>
      <dl className="divide-y">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[130px_1fr] gap-3 px-5 py-3 text-sm sm:grid-cols-[180px_1fr]">
            <dt className="text-muted-foreground">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t bg-muted/50 px-5 py-3 text-[11px] text-muted-foreground">Bukti verifikasi ini adalah simulasi dengan hash dummy — bukan transaksi blockchain nyata.</p>
    </div>
  );
}
