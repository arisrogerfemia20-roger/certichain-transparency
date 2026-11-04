import { useState } from "react";
import { CheckCircle2, ExternalLink, FileUp, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCertificates } from "@/lib/certificates";
import { useWallet } from "./WalletProvider";
import { useDistribution } from "./DistributionProvider";
import { MEMO_PROGRAM, type DistributionStatus } from "@/lib/distribution";

export function DistributionRecorder() {
  const { certificates } = useCertificates();
  const { address } = useWallet();
  const flow = useDistribution();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const [status, setStatus] = useState<DistributionStatus>("Pending");
  const certificate = certificates.find((item) => item.id === selected);
  const busy = ["preparing", "signing", "sending", "confirming"].includes(flow.phase);
  const locked = busy || flow.phase === "pending" || flow.phase === "ready";
  const summary = flow.prepared;
  const phaseLabel = { preparing: "Memeriksa Devnet dan biaya…", signing: "Menunggu persetujuan Phantom…", sending: "Mengirim transaksi…", confirming: "Menunggu konfirmasi RPC…" };
  const statusLabel = { idle: "Belum ada transaksi", preparing: "Menyiapkan transaksi", ready: "Disiapkan — belum ditandatangani", signing: "Menunggu persetujuan Phantom", sending: "Ditandatangani — mengirim ke Devnet", confirming: "Terkirim — menunggu konfirmasi Devnet", pending: "Terkirim — konfirmasi belum tersedia", confirmed: "Terkonfirmasi di Devnet", error: "Gagal — tidak terkonfirmasi" };
  return <>
    <div className="flex flex-col items-start gap-1"><Button variant="outline" onClick={() => setOpen(true)}><FileUp className="h-4 w-4" />Catat Distribusi ke Blockchain</Button>{flow.phase !== "idle" && <span role="status" aria-live="polite" className="text-xs text-muted-foreground">{statusLabel[flow.phase]}</span>}</div>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85dvh] max-w-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>Catat Distribusi ke Blockchain</DialogTitle><DialogDescription>Solana Memo · Transaksi Devnet nyata dengan sumber data DEMO.</DialogDescription></DialogHeader>
        <div role="status" aria-live="polite" className="flex items-center gap-2 border-b pb-3 text-sm font-medium">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : flow.phase === "confirmed" ? <CheckCircle2 className="h-4 w-4 text-success" /> : <RefreshCw className="h-4 w-4 text-muted-foreground" />}Status transaksi: {statusLabel[flow.phase]}</div>
        <div className="flex gap-2 text-sm text-warning-foreground"><ShieldAlert className="h-5 w-5 shrink-0" /><p>Memo adalah pernyataan publik, bukan smart contract khusus CertiChain atau bukti bantuan benar-benar diterima. Alamat penandatangan terlihat publik; hash bukan enkripsi.</p></div>
        <label className="space-y-2 text-sm"><span>Pilih distribusi bantuan (lokal)</span><select aria-label="Pilih distribusi bantuan" disabled={locked} className="h-10 w-full min-w-0 rounded-md border bg-card px-3" value={selected} onChange={(event) => { setSelected(event.target.value); flow.reset(); }}><option value="">Pilih sertifikat</option>{certificates.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.program}</option>)}</select></label>
        {certificate && <p className="text-xs text-muted-foreground">{certificate.id} · Status sertifikat lokal: {certificate.status}. Kode, nama, institusi dan identitas penerima tidak dikirim.</p>}
        <label className="space-y-2 text-sm"><span>Status distribusi yang dinyatakan</span><select aria-label="Status distribusi" disabled={locked} className="h-10 w-full rounded-md border bg-card px-3" value={status} onChange={(event) => { setStatus(event.target.value as DistributionStatus); flow.reset(); }}><option value="Pending">Pending — Menunggu</option><option value="Distributed">Distributed — Dinyatakan disalurkan</option><option value="Cancelled">Cancelled — Dibatalkan</option></select></label>
        {summary && <dl className="space-y-2 border-y py-3 text-sm">
          <div><dt className="font-medium">Ringkasan Memo publik</dt><dd className="text-xs text-muted-foreground">ID acak baru; hash SHA-256 atas versi, aplikasi, sumber demo, ID, status dan timestamp di bawah. Timestamp berasal dari perangkat, bukan waktu blok.</dd></div>
          <div><dt className="text-muted-foreground">ID distribusi anonim</dt><dd className="break-all font-mono text-xs">{summary.declaration.distributionId}</dd></div>
          <div><dt className="text-muted-foreground">Status / sumber</dt><dd>{summary.declaration.status} / DEMO</dd></div>
          <div><dt className="text-muted-foreground">Timestamp (UTC)</dt><dd className="break-all font-mono text-xs">{summary.declaration.timestamp}</dd></div>
          <div><dt className="text-muted-foreground">Hash payload</dt><dd className="break-all font-mono text-xs">{summary.declaration.payloadHash}</dd></div>
          <div><dt className="text-muted-foreground">Penandatangan</dt><dd className="break-all font-mono text-xs">{summary.address}</dd></div>
          <div><dt className="text-muted-foreground">Program Memo resmi</dt><dd className="break-all font-mono text-xs">{MEMO_PROGRAM}</dd></div>
          <div><dt className="text-muted-foreground">Estimasi biaya jaringan</dt><dd>{summary.fee / 1_000_000_000} SOL Devnet · Tidak ada transfer bantuan.</dd></div>
          <div><dt className="text-muted-foreground">Batas total biaya yang disetujui</dt><dd>{summary.maxFee / 1_000_000_000} SOL Devnet, termasuk biaya prioritas Phantom. Transaksi di atas batas ini tidak dikirim.</dd></div>
        </dl>}
        {!address && <p className="text-sm text-muted-foreground">Hubungkan Phantom di kanan atas dan gunakan Solana Devnet untuk pengujian.</p>}
        {flow.error && <p role="alert" className="text-sm text-destructive">{flow.error}</p>}
        {busy ? <Button disabled><Loader2 className="h-4 w-4 animate-spin" />{phaseLabel[flow.phase as keyof typeof phaseLabel]}</Button> : flow.phase === "pending" ? <><p className="text-sm text-muted-foreground">Belum dikonfirmasi. Jangan tutup tab atau muat ulang; periksa transaksi yang sama tanpa mengirim ulang.</p><Button onClick={() => void flow.recheck()}><RefreshCw className="h-4 w-4" />Periksa konfirmasi</Button></> : flow.phase === "ready" ? <div className="flex flex-wrap gap-2"><Button disabled={address !== summary?.address} onClick={() => void flow.send()}><FileUp className="h-4 w-4" />Setujui & kirim via Phantom</Button><Button variant="outline" onClick={flow.reset}>Siapkan ulang</Button></div> : <Button disabled={!address || !certificate} onClick={() => void flow.prepare(status)}><FileUp className="h-4 w-4" />Siapkan transaksi Memo Devnet</Button>}
        {flow.receipts.length > 0 && <section className="space-y-3 border-t pt-3"><h3 className="flex items-center gap-2 text-sm font-medium text-success"><CheckCircle2 className="h-4 w-4" />Catatan on-chain terkonfirmasi</h3>{flow.receipts.map((receipt) => <div key={receipt.signature} className="space-y-1 text-xs"><p className="break-all font-mono">{receipt.declaration.distributionId}</p><p>{receipt.declaration.status} · Sumber DEMO · Confirmed (Devnet)</p><p>Konfirmasi diperiksa (UTC): {receipt.confirmedAt}</p><p>Biaya aktual: {receipt.fee / 1_000_000_000} SOL Devnet</p><p className="break-all font-mono">{receipt.signature}</p><Button asChild size="sm" variant="outline"><a href={`https://explorer.solana.com/tx/${receipt.signature}?cluster=devnet`} target="_blank" rel="noopener noreferrer">Solana Explorer Devnet<ExternalLink className="h-3 w-3" /></a></Button></div>)}<p className="text-xs text-muted-foreground">Daftar sesi ini tidak disimpan setelah muat ulang. Transaksi tetap di Devnet; simpan tautan Explorer. Status sertifikat demo tidak berubah.</p></section>}
      </DialogContent>
    </Dialog>
  </>;
}