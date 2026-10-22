# CertiChain Transparency

Buat website responsive bernama CertiChain.

Tujuan:

BLOCKCHAIN DISTRIBUTION TRACKER UNTUK MENINGKATKAN TRANSPARANSI DISTRIBUSI BANTUAN PENDIDIKAN DI INDONESIA

Target pengguna:

1. Admin.

2. Mahasiswa.

3. Publik atau verifier.

Halaman:

- Landing page.

- Dashboard admin.

- Daftar sertifikat.

- Halaman verifikasi sertifikat.

- Dashboard mahasiswa.




Fitur:

- Admin dapat menambahkan sertifikat dummy.

- Mahasiswa dapat melihat sertifikat miliknya.

- Publik dapat mencari sertifikat berdasarkan kode.

- Tampilkan status valid atau tidak valid.

- Tampilkan dashboard dengan statistik sederhana.




UI:

- Gunakan desain modern dan profesional.

- Responsive untuk desktop dan mobile.

- Gunakan sidebar untuk dashboard.

- Gunakan card, tabel, badge status, dan grafik sederhana.

- Gunakan data dummy.

- Jangan menggunakan data pribadi nyata.

- Jangan meminta private key atau seed phrase.




Teknologi:

- Gunakan React dan TypeScript.

- Gunakan komponen yang reusable.

Perbaiki tampilan dashboard admin.

Perubahan:

- Gunakan sidebar di sebelah kiri.

- Tambahkan ringkasan jumlah sertifikat.

- Tambahkan grafik jumlah sertifikat per bulan.

- Buat tabel sertifikat lebih rapi.

- Tambahkan badge untuk status Valid, Pending, dan Rejected.

- Pertahankan fitur dan halaman yang sudah ada.

- Pastikan responsive di mobile.

Pada form tambah sertifikat:




- Field nama penerima wajib diisi.

- Field kode sertifikat wajib diisi.

- Kode sertifikat harus unik dalam data dummy.

- Tampilkan pesan error yang jelas.

- Jangan menghapus fitur yang sudah ada.

- Setelah berhasil, tampilkan notifikasi berhasil.


Kode sertifikat

→ Data dummy

→ Status valid

→ Hash dummy

→ Tampilan bukti verifikasi

Contoh tampilan:

Certificate ID: CERT-001

Status: Valid

Verification Hash: 0xabc123...

Network: Solana Devnet Simulation

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5fe2637f-1c6b-4255-bc3e-c41fa55d288c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
