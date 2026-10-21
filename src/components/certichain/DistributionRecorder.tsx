import { useState } from "react";
import { FileUp, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCertificates } from "@/lib/certificates";
import { useWallet } from "./WalletProvider";

// No deployed program or instruction schema exists. Never manufacture a transaction.
export function DistributionRecorder() {
  const { certificates } = useCertificates();
  const { address } = useWallet();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const certificate = certificates.find((item) => item.id === selected);
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}><FileUp className="h-4 w-4" />Catat Distribusi ke Blockchain</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg">
        <DialogHeader><DialogTitle>Catat Distribusi ke Blockchain</DialogTitle><DialogDescription>DEMO / SIMULATION · Belum ada catatan distribusi on-chain.</DialogDescription></DialogHeader>
        <label className="space-y-2 text-sm"><span>Pilih distribusi bantuan</span><select className="h-10 w-full min-w-0 rounded-md border bg-card px-3" value={selected} onChange={(event) => setSelected(event.target.value)}><option value="">Pilih sertifikat</option>{certificates.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.program}</option>)}</select></label>
        {certificate && <dl className="space-y-2 text-sm"><div className="flex justify-between gap-2"><dt>Kode lokal (demo)</dt><dd className="font-mono">{certificate.id}</dd></div><div className="flex justify-between gap-2"><dt>Status lokal</dt><dd>{certificate.status}</dd></div><div><dt className="text-muted-foreground">Rencana data on-chain</dt><dd>ID distribusi anonim dan hash payload aman, tanpa nama atau identitas penerima. Belum dibuat atau dikirim; hash bukan enkripsi.</dd></div></dl>}
        <div className="flex gap-2 text-sm text-warning-foreground"><ShieldAlert className="h-5 w-5 shrink-0" /><p>Program pencatatan Solana Devnet belum dikonfigurasi. Tidak ada transaksi yang dikirim atau ditandatangani.</p></div>
        <p className="text-xs text-muted-foreground">Diperlukan program ID Devnet yang telah di-deploy, IDL atau format instruksi, akun program/PDA, aturan admin berwenang, serta payload anonim. Jaringan harus diverifikasi sebelum persetujuan dan status Confirmed harus berasal dari konfirmasi RPC.</p>
        {!address && <p className="text-sm text-muted-foreground">Wallet belum terhubung. Connect Phantom tersedia di bagian kanan atas.</p>}
        <Button disabled>Menunggu konfigurasi program Devnet</Button>
      </DialogContent>
    </Dialog>
  </>;
}