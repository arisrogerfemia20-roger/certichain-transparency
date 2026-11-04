# Phantom Wallet dan Memo MVP — CertiChain

## Pilihan mekanisme
MVP menggunakan **program Solana Memo resmi**, bukan program distribusi khusus. Memo menyimpan deklarasi publik dalam instruksi transaksi dan log program, tetapi tidak memverifikasi kelayakan, kebenaran bantuan, penerimaan dana, atau kewenangan admin. Dashboard admin tetap halaman demo tanpa login atau otorisasi on-chain. Tidak ada transfer SOL bantuan: SOL Devnet hanya untuk biaya jaringan.

Tidak perlu deployment, IDL, PDA atau API key untuk Memo. Program resmi: `MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`; sumber: https://www.solana-program.com/docs/memo dan https://github.com/solana-program/memo/blob/main/clients/js-legacy/src/index.ts . Aplikasi memverifikasi program executable melalui RPC sebelum mengaktifkan persetujuan transaksi.

## File pada perubahan MVP
- `src/lib/phantom.ts`: tipe opsional `signTransaction`, koneksi lama tidak diubah.
- `src/lib/distribution.ts` (baru): payload aman, hashing, instruksi Memo UTF-8, biaya, genesis Devnet, blockhash/expiry, validasi transaksi bertanda tangan, kirim dan polling konfirmasi.
- `src/components/certichain/DistributionProvider.tsx` (baru): state ringkasan, transaksi menunggu, dan receipt terkonfirmasi lintas halaman/modal.
- `src/components/certichain/DistributionRecorder.tsx`: pilihan distribusi lokal/status, ringkasan, persetujuan Phantom, error, periksa ulang konfirmasi, signature dan Explorer setelah konfirmasi.
- `src/routes/__root.tsx`: provider distribusi di dalam provider Phantom yang sudah ada.
- `src/test/distribution.test.ts`, `src/test/distribution-provider.test.tsx` (baru), `src/test/setup.ts`: tes transaksi, privasi, error, dan state konfirmasi.
- `package.json`, `bun.lock`: dependency baru `@solana/web3.js`, `bs58`, `buffer`.
- `AGENTS.md`, `roadmap.md`, `PHANTOM.md`: aturan arsitektur, checklist dan dokumentasi.

Halaman, desain dashboard, WalletProvider, WalletControl, data sertifikat dan verifikasi dummy dipertahankan. Metadata setiap halaman telah diperiksa, tidak perlu perubahan.

## Konfigurasi dan keamanan
- RPC: `https://api.devnet.solana.com`; genesis wajib `EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG`.
- Tidak ada konfigurasi rahasia yang harus diisi. Perlu Phantom dengan kemampuan signTransaction, tab browser HTTPS/localhost, RPC tersedia, program executable, dan saldo Devnet cukup untuk biaya aktual.
- Pilih Solana Devnet di Phantom. `DEVNET CONNECTED` memverifikasi RPC, bukan jaringan yang dipilih di ekstensi.
- Ringkasan menggunakan ID acak UUID baru, status Pending/Distributed/Cancelled yang dinyatakan pengguna, timestamp UTC perangkat, sumber `demo`, versi, nama aplikasi, dan SHA-256 atas field aman tersebut. Timestamp bukan waktu blok dan hash bukan enkripsi.
- Tidak ada kode sertifikat, nama penerima, student ID, institusi, atau hash atas PII dalam Memo. Alamat penandatangan tetap publik di Solana. MVP bukan pengunggah dokumen bantuan atau komitmen dokumen pribadi.
- Wallet menandatangani transaksi lengkap; aplikasi memvalidasi Memo persis, payer, blockhash dan signature. Phantom boleh menambah hanya instruksi Compute Budget limit/price yang dikenal; transfer, perubahan Memo, signature tidak valid dan instruksi lain ditolak. Biaya aktual diperiksa kembali sebelum pengiriman dan tidak boleh melewati batas total yang ditampilkan sebelum persetujuan (minimal 0,0001 SOL Devnet). Saldo harus mencukupi batas saat persiapan. Byte bertanda tangan dikirim hanya ke RPC Devnet dengan preflight.
- Status transaksi tampil di dashboard dan modal: siap, menunggu Phantom, mengirim, menunggu konfirmasi, belum pasti, terkonfirmasi, atau gagal. Receipt memuat biaya aktual dan waktu pemeriksaan konfirmasi perangkat (bukan waktu blok).
- Konfirmasi memakai signature transaksi asli dan lastValidBlockHeight dari blockhash yang disiapkan. Receipt hanya dibuat setelah status `confirmed` atau `finalized` dan `err: null`. Respons kirim saja tidak dianggap sukses.
- RPC timeout setelah pengiriman bersifat ambigu: simpan signature dalam memori, blokir transaksi baru, gunakan Periksa konfirmasi tanpa mengirim ulang. Kegagalan on-chain dan expiry tanpa status ditampilkan sebagai gagal, bukan Confirmed.
- Menutup modal atau berpindah halaman dalam aplikasi tidak menghilangkan transaksi yang berjalan. Muat ulang/menutup tab menghapus daftar receipt dan tracking sesi; simpan tautan Explorer setelah berhasil. Tidak ada penyimpanan kredensial, private key atau recovery phrase.
- Semua sumber data sertifikat tetap DEMO. Memo yang terkonfirmasi adalah transaksi nyata **Devnet**, bukan bantuan produksi dan tidak mengubah status verifikasi sertifikat dummy.

## Menjalankan dan pengujian manual
1. Instal dependency (`npm install` atau `bun install`), jalankan `npm run dev` seperti sebelumnya.
2. Buka aplikasi langsung dalam tab browser dengan Phantom jika provider tidak tersedia di pratinjau tertanam. Hubungkan Phantom dan gunakan Solana Devnet.
3. Sediakan SOL Devnet untuk biaya jaringan, bukan SOL Mainnet. Buka Admin → Catat Distribusi ke Blockchain.
4. Pilih sertifikat lokal dan status distribusi. Klik **Siapkan transaksi Memo Devnet**. Tidak ada permintaan tanda tangan pada langkah ini.
5. Periksa ID acak, status, timestamp UTC, hash, alamat, program Memo dan biaya. Klik **Setujui & kirim via Phantom**, lalu periksa dan setujui di ekstensi.
6. Tunggu konfirmasi RPC. Hanya sesudah Confirmed muncul signature dan tautan Explorer `?cluster=devnet`. Buka Explorer, periksa sukses, program Memo dan JSON UTF-8; pastikan tidak ada PII.
7. Uji tolak tanda tangan: tidak ada receipt atau tautan baru. Uji saldo kurang, RPC putus, wallet berubah, blockhash kedaluwarsa, dan transaksi gagal. Bila status belum pasti, Periksa konfirmasi tanpa mengirim ulang.
8. Tutup/buka modal atau navigasi ke halaman lain saat proses berjalan. Kembali ke admin untuk melihat hasil sesi yang sama.
9. Verifikasi CERT-001, tambah sertifikat dummy, buka daftar sertifikat/mahasiswa, salin alamat, refresh saldo dan disconnect untuk regresi.

Tes: `bunx vitest run src/test/distribution.test.ts src/test/distribution-provider.test.tsx src/test/phantom.test.ts src/test/wallet-provider.test.tsx src/test/app-routing.test.tsx`.

Perbaikan kompatibilitas Phantom: 28 tes lulus, termasuk transaksi hasil decode wallet (payer menjadi writable secara global), penambahan biaya prioritas, penolakan transfer tambahan, signature kosong, duplikasi Compute Budget, dan batas biaya. Pemeriksaan browser dengan provider/RPC uji mencapai status Terkonfirmasi, biaya aktual, dan Explorer hanya setelah konfirmasi; tidak ada page error. Tidak ada dependency atau konfigurasi rahasia baru. Ini belum membuktikan transaksi pada ekstensi Phantom pengguna.

Pengujian browser menggunakan provider/RPC **uji**, termasuk tanda tangan kriptografis valid dengan key sementara di memori, bukan ekstensi Phantom nyata atau transaksi Devnet live. Ringkasan, penolakan, receipt setelah konfirmasi uji, Explorer, layout 390px, dan verifikasi CERT-001 diperiksa tanpa page error. Persetujuan Phantom asli dan pengiriman Devnet live masih perlu pengujian pengguna; tidak ada signature nyata yang diklaim dari tes.

## Perbaikan "Signature atau isi transaksi tidak valid"
Teks pesan itu sudah tidak ada pada kode saat ini (berasal dari versi sebelumnya). Akar masalah yang ditemukan di kode: validasi membaca objek yang dikembalikan Phantom secara langsung (`instruction.data.toString("utf8")`, `readUInt32LE`, `verifySignatures()` milik objek itu). Objek tersebut dibuat oleh SDK internal Phantom, sehingga bentuk data/kelasnya tidak dijamin sama dengan `@solana/web3.js` aplikasi; perbandingan Memo bisa gagal walau transaksi benar. Biaya juga dihitung dari message yang disusun ulang, bukan byte yang ditandatangani.
- Sekarang byte bertanda tangan Phantom di-serialize lalu di-decode ulang dengan `Transaction.from` milik aplikasi (legacy; VersionedTransaction ditolak dengan alasan jelas). Message tidak diubah setelah ditandatangani.
- Diperiksa: tepat satu penandatangan, fee payer = wallet terhubung, blockhash = ringkasan, Memo persis, hanya Compute Budget yang dikenal, signature ed25519 milik fee payer atas byte message (bukan signMessage). Setiap kegagalan menampilkan alasan teknis spesifik.
- Biaya dihitung dari message persis yang ditandatangani. Penolakan preflight RPC (saldo kurang, blockhash tidak ditemukan, simulasi gagal) ditandai Gagal karena tidak diteruskan; error jaringan tetap "belum pasti" dan diperiksa ulang tanpa kirim ulang.
- Status: Disiapkan → Ditandatangani → Terkirim → Terkonfirmasi, atau Gagal. Signature/Explorer hanya setelah Terkonfirmasi.
- Phantom tidak menyediakan API untuk membaca jaringan yang dipilih di ekstensi; aplikasi memverifikasi genesis RPC Devnet, dan blockhash Devnet membuat transaksi hanya valid di Devnet.

## Jika kelak membutuhkan program khusus
Gunakan program khusus jika perlu status tersimpan dalam akun/PDA, otorisasi admin yang ditegakkan program, aturan anti-duplikasi, validasi atau perubahan status resmi. Memo tidak menggantikannya.

Langkah: spesifikasikan instruksi/accounts/otoritas/payload aman → implementasikan Rust/Anchor dan tes lokal → build program → konfigurasi CLI ke Devnet dan siapkan SOL Devnet deployment → deploy artifact sendiri → verifikasi akun executable dan owner melalui Devnet RPC → masukkan **Program ID hasil deployment** beserta IDL/schema, PDA, signer dan aturan otorisasi → implementasikan client terpisah dan tes transaksi/konfirmasi. Jangan memasukkan deployment key atau recovery phrase ke CertiChain. Belum ada program khusus di-deploy atau Program ID khusus tersedia.