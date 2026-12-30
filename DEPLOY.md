# Pemilihan RT — deploy

## Struktur
- `backend/` — Express + `node:sqlite` (port 5577), juga menyajikan `frontend/dist`
- `frontend/` — React + Vite + Tailwind
- `ecosystem.config.js` — konfigurasi PM2 (satu proses: API + web)

## Deploy ke server

```bash
git clone https://github.com/lipmus/Pemilihan-RT.git
cd Pemilihan-RT

cd backend && npm ci --omit=dev && cd ..
cd frontend && npm ci && npm run build && cd ..

cd frontend && npm run build   # dipakai backend sebagai static

pm2 start ecosystem.config.js
pm2 save
pm2 logs pemilihan-rt-api
```

Buka `http://<ip-server>:5577`, login admin di `/admin`.
Login pertama kali otomatis membuat akun admin.

## Environment
| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | `5577` | port backend |
| `SECRET` | turunan kata sandi default | **ganti di produksi** — dipakai untuk tanda tangan token admin |

Set di PM2: `pm2 start ecosystem.config.js --env production` lalu tambahkan `SECRET` di blok `env` pada `ecosystem.config.js`.

## Lokasi data (tidak ikut git)
- `backend/data/pemilihan.db` — database SQLite (event, calon, kode, suara)
- `backend/uploads/` — foto calon

Backup keduanya: `cp -r backend/data backend/uploads /path/backup/`

## Update versi
```bash
git pull
cd frontend && npm run build && cd ..
pm2 restart pemilihan-rt-api
```
