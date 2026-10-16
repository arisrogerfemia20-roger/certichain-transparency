import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { formatDate, type Certificate } from "@/lib/certificates";
import { StatusBadge } from "./StatusBadge";

export function CertificateTable({ data, empty = "Belum ada sertifikat." }: { data: Certificate[]; empty?: string }) {
  if (!data.length) return <p className="py-10 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-3 font-medium">Kode</th>
              <th className="px-4 py-3 font-medium">Penerima</th>
              <th className="px-4 py-3 font-medium">Program Bantuan</th>
              <th className="px-4 py-3 font-medium">Tanggal</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id} className="border-b last:border-0 transition-colors hover:bg-muted/40">
                <td className="px-4 py-3 font-mono text-xs font-semibold">{c.id}</td>
                <td className="px-4 py-3">
                  <div className="font-medium">{c.recipient}</div>
                  <div className="text-xs text-muted-foreground">{c.studentId}</div>
                </td>
                <td className="px-4 py-3">
                  <div>{c.program}</div>
                  <div className="text-xs text-muted-foreground">{c.institution}</div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDate(c.issuedAt)}</td>
                <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                <td className="px-4 py-3 text-right">
                  <Link to="/verify" search={{ code: c.id }} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                    Verifikasi <ExternalLink className="h-3 w-3" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Mobile cards */}
      <ul className="divide-y md:hidden">
        {data.map((c) => (
          <li key={c.id} className="space-y-1.5 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold">{c.id}</span>
              <StatusBadge status={c.status} />
            </div>
            <p className="font-medium">{c.recipient}</p>
            <p className="text-sm text-muted-foreground">{c.program}</p>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{formatDate(c.issuedAt)}</span>
              <Link to="/verify" search={{ code: c.id }} className="font-medium text-primary">Verifikasi →</Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
