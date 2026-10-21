import { useState } from "react";
import { Copy, ExternalLink, Loader2, LogOut, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { shortAddress } from "@/lib/phantom";
import { useWallet } from "./WalletProvider";

function PhantomIcon() {
  return <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true"><path d="M12 2a9 9 0 0 0-9 9v9c0 1 1 1.5 1.8.8L8 18l3 3 3-3 3 3 4-4v-6a9 9 0 0 0-9-9Zm-3 7a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm6 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z" /></svg>;
}

export function NetworkStatus() {
  const { address, balanceState } = useWallet();
  const connected = !!address && balanceState === "ready";
  return <span className="inline-flex items-center gap-2 text-xs"><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${connected ? "bg-success" : "bg-warning"}`} />{connected ? "DEVNET CONNECTED" : "DEMO / SIMULATION"}</span>;
}

export function WalletControl() {
  const wallet = useWallet();
  const [open, setOpen] = useState(false);
  const copy = async () => {
    if (!wallet.address) return;
    try { await navigator.clipboard.writeText(wallet.address); toast.success("Alamat wallet disalin."); }
    catch { toast.error("Alamat gagal disalin. Salin alamat yang ditampilkan secara manual."); }
  };
  return <>
    <Button size="sm" className="shrink-0 bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90" disabled={wallet.connecting} onClick={() => { setOpen(true); if (!wallet.address) void wallet.connect(); }}>
      {wallet.connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <PhantomIcon />}
      {wallet.address ? shortAddress(wallet.address) : wallet.connecting ? "Menghubungkan…" : "Connect Phantom"}
    </Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><PhantomIcon /> Phantom Wallet</DialogTitle><DialogDescription>Solana Devnet · Sertifikat tetap data DEMO / SIMULATION.</DialogDescription></DialogHeader>
        {wallet.address ? <>
          <dl className="space-y-4 text-sm">
            <div><dt className="text-muted-foreground">Status wallet</dt><dd className="font-medium text-success">Terhubung ke Phantom</dd></div>
            <div><dt className="text-muted-foreground">Public key</dt><dd className="mt-1 break-all font-mono text-xs" data-testid="wallet-address">{wallet.address}</dd></div>
            <div><dt className="text-muted-foreground">Saldo SOL Devnet</dt><dd aria-live="polite" className="mt-1 font-medium">{wallet.balanceState === "loading" ? "Memuat saldo…" : wallet.balanceState === "ready" && wallet.balance !== null ? `${wallet.balance.toLocaleString("en-US", { maximumFractionDigits: 9 })} SOL` : wallet.balanceError || "Saldo belum tersedia."}</dd></div>
            <div><dt className="text-muted-foreground">Jaringan RPC</dt><dd className="mt-1"><NetworkStatus /></dd><dd className="mt-1 text-xs text-muted-foreground">Solana Devnet. Jaringan yang dipilih di ekstensi Phantom tidak dapat dibaca melalui koneksi ini.</dd></div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={copy}><Copy className="h-4 w-4" /> Salin alamat</Button>
            <Button variant="outline" size="sm" onClick={wallet.refresh} disabled={wallet.balanceState === "loading"}><RefreshCw className="h-4 w-4" /> Muat saldo</Button>
            <Button variant="outline" size="sm" onClick={() => void wallet.disconnect()}><LogOut className="h-4 w-4" /> Disconnect</Button>
          </div>
        </> : <>
          <p className="text-sm text-muted-foreground">Setujui koneksi di Phantom untuk melihat public key dan saldo Devnet.</p>
          <Button disabled={wallet.connecting} onClick={() => void wallet.connect()}><PhantomIcon />{wallet.connecting ? "Menunggu persetujuan…" : "Connect Phantom"}</Button>
        </>}
        {wallet.error && <p role="alert" className="text-sm text-destructive">{wallet.error}</p>}
        {wallet.missing && <Button asChild variant="outline"><a href="https://phantom.app/" target="_blank" rel="noopener noreferrer">Pasang Phantom <ExternalLink className="h-4 w-4" /></a></Button>}
      </DialogContent>
    </Dialog>
  </>;
}