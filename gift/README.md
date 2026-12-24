# ASCII Flower Gift — For Dara Asri Saimona Palach

Halaman tunggal berlatar hitam `#050505` yang menampilkan **2 buket bunga ASCII 3D** hasil porting langsung dari kedua skrip Python Anda:

1. **Tulip Bouquet** (`tulip-engine.js`) — 12 tulip dengan kertas pembungkus berlipit, pita satin, 20 daun, 40 *baby's breath*, sinar hangat, dan kelopak melayang halus.
2. **Lily of the Valley** (`lily-engine.js`) — 39 lonceng bercahaya (*glowing bells*) dengan tepi 6 lekuk, 11 tangkai *raceme*, lengkungan *pedicel*, 10 daun berlipat, 5 pita satin + simpul, sinar diagonal keemasan, debu cahaya, serbuk sari, dan 18 bintang kilau (*sparkles*).

## Fitur
- **Nama Default**: `Dara Asri Saimona Palach` (bisa diubah langsung di input bawah atau lewat URL `?to=Nama`).
- **Tanda Panah Kiri/Kanan** (`‹` / `›` atau tombol keyboard `←` / `→`) untuk berpindah halus antar buket.
- **Setting Kembang / Cahaya** (slider `0%–100%` + tombol **Auto**) untuk mengatur mekarnya kelopak tulip maupun intensitas cahaya & ayunan lonceng Lily of the Valley.
- **Redeploy** (tombol **Redeploy** atau keyboard `R`) untuk mengulang animasi tumbuh/mekar dari awal.
- **Drag** untuk memutar/menggoyangkan bunga, **Link** untuk menyalin tautan berbagi, dan **Hide UI** (`H` atau *double-click* canvas).

## Menjalankan Secara Lokal
```bash
python -m http.server 8000
```
Buka `http://localhost:8000` (atau langsung ke Lily of the Valley: `http://localhost:8000/?flower=lily`).
