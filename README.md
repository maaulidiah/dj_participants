# Data Peserta SIMAKSI (live, Netlify)

Isi folder:
- public/index.html            tampilan (kalender, Search, Lihat Data)
- netlify/functions/simaksi.mjs  fungsi server: cek kode akses + ambil data dari Supabase
- netlify.toml                 konfigurasi

## Environment variable (isi di Netlify: Site configuration > Environment variables)
- SUPABASE_URL                  URL project Supabase (https://xxxx.supabase.co)
- SUPABASE_SERVICE_ROLE_KEY     kunci service role (Supabase: Project Settings > API keys)
- ACCESS_CODE                   kode akses untuk tim

JANGAN menulis kunci atau kode akses di file mana pun, dan jangan upload ke repo publik.
Setelah variable diisi, lakukan deploy ulang supaya terbaca.
