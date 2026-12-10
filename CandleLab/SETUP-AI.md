# Cara memasang AI di CandleLab (Windows)

Untuk mulai dengan GPT, ikuti langkah 1–4. Tidak perlu memasang aplikasi ChatGPT atau mengaktifkan semua penyedia. Jika sebelumnya memakai Gemini, biarkan kunci Gemini tetap ada. CandleLab hanya memanggil penyedia yang dipilih.

## 1. Buat kunci API penyedia pilihan

**GPT (OpenAI) — mulai di sini**

1. Masuk ke [OpenAI Platform](https://platform.openai.com/), lalu pilih proyek yang ingin digunakan untuk CandleLab.
2. Periksa Billing pada akun/organisasi API. Penggunaan API ditagih terpisah dari langganan ChatGPT. Pastikan proyek memiliki kuota dan akses ke `gpt-4o-mini`.
3. Buka [API keys](https://platform.openai.com/api-keys), pilih **Create new secret key**, beri nama misalnya `CandleLab`, lalu buat dan salin kunci. Lanjut ke langkah 2 dengan nama `OPENAI_API_KEY`.

**Untuk penyedia lain**, ikuti baris yang sesuai, lalu lakukan langkah 2–4 yang sama:

| Pilihan di CandleLab | Cara mendapatkan kunci | Nama variabel Windows | Model yang diminta aplikasi |
|---|---|---|---|
| Gemini (Google) | Masuk ke [Google AI Studio](https://aistudio.google.com/apikey) → pilih/buat proyek → **Create API key** → salin. | `GEMINI_API_KEY` | `gemini-3.5-flash-lite` |
| DeepSeek Flash | Masuk ke [DeepSeek Platform](https://platform.deepseek.com/api_keys) → **API keys** → buat kunci baru → salin. Periksa saldo API. | `DEEPSEEK_API_KEY` | `deepseek-v4-flash` |
| Claude Haiku (Anthropic) | Masuk ke [Claude Console](https://console.anthropic.com/) → pilih workspace → **Settings → API keys** → buat kunci → salin. Periksa kredit API workspace. | `ANTHROPIC_API_KEY` | `claude-haiku-4-5` |
| Mistral Small | Masuk ke [Mistral Console](https://console.mistral.ai/) → pilih workspace → **API keys** → buat kunci → salin. Aktifkan akses API jika diminta. | `MISTRAL_API_KEY` | `mistral-small-latest` |

Nama tombol di situs penyedia dapat berubah. Kunci satu penyedia tidak bisa dipakai untuk penyedia lain. Jangan kirim kunci ke chat, memasukkannya ke repo, atau membagikan screenshot yang memperlihatkan nilainya. Jika bocor, cabut kunci di dashboard penyedia lalu buat pengganti.

## 2. Simpan kunci di Windows (sekali per penyedia)

1. Tutup CandleLab. Buka **Start**, cari `environment variables`, pilih **Edit environment variables for your account**. Jika yang terbuka **System Properties**, klik **Environment Variables…**.
2. Pada bagian atas **User variables / Variabel pengguna**, klik **New…**. Jangan mengubah `Path`. Jika variabel sudah ada, pilih variabel itu dan klik **Edit…**.
3. **Variable name**: masukkan nama persis dari langkah 1, misalnya `OPENAI_API_KEY`. **Variable value**: tempel kunci yang disalin, tanpa tanda kutip.
4. Klik **OK** pada setiap dialog. Buka PowerShell **baru** dari Start. Untuk memeriksa kunci GPT tanpa mencetak isinya, jalankan perintah ini (ganti nama variabel untuk penyedia lain):

```powershell
if ([string]::IsNullOrWhiteSpace($env:OPENAI_API_KEY)) { 'KUNCI TIDAK TERBACA' } else { 'KUNCI TERBACA' }
```

`KUNCI TERBACA` hanya membuktikan variabel ada, bukan bahwa kunci valid atau saldo mencukupi.

## 3. Buka CandleLab dan pilih AI

1. Buka `run_candlelab.bat` atau `dist\CandleLab.exe` dari folder `CandleLab` lewat File Explorer, bukan dari terminal yang terbuka sebelum langkah 2.
2. Saat Live berhenti, buka **Prediksi → MODE LIVE → Aturan arah Live**. Pilih misalnya **GPT (OpenAI)**.
3. Jika pilihan belum tersedia, tutup aplikasi. Dari folder repo jalankan `git pull --ff-only origin main`. Jika memakai EXE, jalankan `CandleLab\build.bat` lalu buka kembali `CandleLab\dist\CandleLab.exe`. Tidak perlu build ulang hanya karena mengganti kunci.

## 4. Uji koneksi tanpa membuka posisi

1. Biarkan **auto-click OFF**, lalu tekan **F9**. Pastikan area chart terlihat dan candle terbaca.
2. Buka log. Untuk GPT, tunggu konfirmasi pergeseran candle; Gemini, DeepSeek, Claude dan Mistral memakai bacaan OHLC langsung dalam jendela entry menit lokal.
3. Cari `Higher` atau `Lower` bersama `Tebakan GPT (OpenAI)` atau nama penyedia terpilih. Itu tanda model benar-benar menjawab. Walaupun tidak ada klik, permintaan API tetap dapat dikenai biaya. Hentikan Live setelah tes.

## AI lokal (tanpa akun, kunci, atau internet)

Pilih **Prediksi → MODE LIVE → Aturan arah Live → AI lokal**, lalu tekan **F9**. Ini model lokal berbasis contoh posisi, bukan GPT yang dijalankan offline. Saat contoh belum cukup, aplikasi memakai arah dasar.

## Jika belum berhasil

| Log atau gejala | Yang diperiksa |
|---|---|
| Kunci belum diatur atau candle kosong | Jalankan pemeriksaan langkah 2 dari PowerShell baru, pastikan nama variabel cocok dengan pilihan AI, buka ulang aplikasi dan periksa area chart. |
| HTTP 401 / 403 | Periksa apakah kunci aktif dan proyek/workspace berizin memakai model tersebut. |
| HTTP 404 | Periksa ketersediaan model pada akun API dan versi CandleLab. Tidak perlu langsung mengganti kunci. |
| HTTP 429 | Periksa batas permintaan, kuota, saldo atau billing di dashboard penyedia. |
| HTTP 503 atau jendela entry lewat | Layanan mungkin sementara sibuk atau terlambat menjawab. Tidak ada klik untuk jawaban yang terlambat. |
| Menunggu WIN/LOSS/DRAW History | Bukan masalah kunci. Pada mode yang menunggu hasil, klik sebelumnya harus cocok dengan Trading History sebelum permintaan berikutnya. |

Untuk meminta bantuan, cukup salin nama penyedia dan baris error dari log, tanpa kunci API.
