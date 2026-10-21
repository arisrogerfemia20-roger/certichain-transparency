# Phantom Wallet — CertiChain

## Perubahan
- `src/lib/phantom.ts`: deteksi `window.phantom.solana`, error koneksi, RPC Devnet dengan pemeriksaan genesis, saldo SOL.
- `src/components/certichain/WalletProvider.tsx`: state bersama, event connect/disconnect/accountChanged, pembatalan pembacaan saldo lama.
- `src/components/certichain/WalletControl.tsx`: tombol, panel public key, salin, refresh saldo, disconnect dan tautan instalasi.
- `src/components/certichain/DistributionRecorder.tsx`: pilih catatan demo dan tampilkan kebutuhan program; tidak membuat transaksi.
- `src/routes/__root.tsx`, `index.tsx`, `admin.tsx`, serta `DashboardShell.tsx`: integrasi pada halaman yang sudah ada.
- Metadata tiap halaman dilengkapi; desain utama dan fitur sertifikat dipertahankan.
- Dependency baru: **tidak ada**. `npm run dev` tetap tersedia.

## Uji di browser
1. Jalankan `npm run dev`, buka localhost:8080 dalam tab browser biasa dengan ekstensi Phantom. Jika pratinjau tertanam tidak menyediakan provider, buka situs langsung dalam tab baru.
2. Tanpa Phantom: Connect Phantom menampilkan pesan dan tautan https://phantom.app/.
3. Pasang/buka Phantom, pilih Testnet Mode → Solana Devnet untuk pengujian. Klik Connect Phantom dan setujui di ekstensi. Jangan memasukkan private key atau seed phrase ke situs.
4. Panel menampilkan public key dan saldo dari `https://api.devnet.solana.com` setelah genesis RPC diverifikasi. `DEVNET CONNECTED` menunjukkan koneksi RPC Devnet, **bukan** bukti jaringan yang dipilih dalam ekstensi, dan bukan bukti sertifikat tercatat on-chain.
5. Coba salin alamat, muat ulang saldo, ganti akun di ekstensi, disconnect dari situs dan ekstensi, serta tolak koneksi. Saldo gagal harus menampilkan pesan, bukan angka palsu.
6. Buka Admin → Catat Distribusi ke Blockchain → pilih sertifikat. Status tetap DEMO; transaksi dinonaktifkan sampai program tersedia.
7. Verifikasi CERT-001, buka daftar sertifikat, tambah sertifikat dummy, dan buka dashboard mahasiswa untuk memeriksa fitur sebelumnya.

## Konfigurasi yang masih diperlukan
Belum ada smart contract/program pencatatan di project ini. Dibutuhkan program ID yang telah di-deploy di Devnet, IDL atau schema instruksi, akun/PDA, otorisasi admin yang ditegakkan program, format ID anonim dan komitmen hash payload tanpa PII. Hash bukan enkripsi: jangan hash identitas pribadi lalu menganggapnya aman.

Setelah konfigurasi tersedia, implementasikan ringkasan payload aman → konfirmasi pengguna → validasi cluster Devnet → persetujuan Phantom → kirim → konfirmasi RPC dengan blockhash dan lastValidBlockHeight. Hanya hasil konfirmasi tanpa error boleh menghasilkan status Confirmed, signature dan tautan `https://explorer.solana.com/tx/<signature>?cluster=devnet`. Saat ini tidak ada signature, transaksi atau klaim on-chain.

Pengujian otomatis menggunakan provider/RPC uji, bukan Phantom asli. Persetujuan ekstensi dan saldo RPC langsung harus diperiksa dengan wallet pengguna di browser; jangan menganggap pengujian mock sebagai transaksi nyata.