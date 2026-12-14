"""API resmi; angka OHLC visual dan hasil arah terverifikasi, tanpa gambar atau identitas posisi."""
from datetime import datetime
from decimal import Decimal
import json
import os
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener
from .model import CloseSignal

GPT = 'GPT (OpenAI)'
GEMINI = 'Gemini (Google)'
DEEPSEEK = 'DeepSeek Flash'
CLAUDE = 'Claude Haiku (Anthropic)'
MISTRAL = 'Mistral Small'
DIRECT = (GEMINI, DEEPSEEK, CLAUDE, MISTRAL)
ONLINE = (GPT, *DIRECT)

def parse_method(value):
    if not isinstance(value, str) or not value.strip():
        return '', 'nama metode kosong (kolom kedua)'
    if not value.isprintable():
        return '', 'nama metode mengandung baris baru atau karakter kontrol'
    value = value.strip()
    for wrapper in ('**', '`', '"'):
        if value.startswith(wrapper) and value.endswith(wrapper):
            value = value[len(wrapper):-len(wrapper)].strip()
    label = ' '.join(value.upper().translate(str.maketrans({'_':' ', '–':'-', '—':'-'})).split())
    if len(label) > 80:
        return '', 'nama metode melebihi 80 karakter'
    if not any(c.isalpha() for c in label):
        return '', 'nama metode harus memuat huruf'
    bad = next((c for c in label if not c.isalnum() and c not in ' -/().'), None)
    if bad:
        return '', f'nama metode mengandung karakter yang tidak didukung (U+{ord(bad):04X})'
    return label, ''


def method_label(value):
    return parse_method(value)[0]

KEYS = {GPT: 'OPENAI_API_KEY', GEMINI: 'GEMINI_API_KEY', DEEPSEEK: 'DEEPSEEK_API_KEY',
        CLAUDE: 'ANTHROPIC_API_KEY', MISTRAL: 'MISTRAL_API_KEY'}
CHAT = {GPT: ('https://api.openai.com/v1/chat/completions', 'gpt-4o-mini'),
        DEEPSEEK: ('https://api.deepseek.com/chat/completions', 'deepseek-v4-flash'),
        MISTRAL: ('https://api.mistral.ai/v1/chat/completions', 'mistral-small-latest')}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def snapshot(bars):
    return tuple((b.open, b.high, b.low, b.close) for b in bars[-10:])


def candle_counts(ohlc):
    green = sum(close > opening for opening, _, _, close in ohlc)
    red = sum(close < opening for opening, _, _, close in ohlc)
    return f'{len(ohlc)} candle: {green} hijau, {red} merah, {len(ohlc)-green-red} doji'


def wait_for_result(rows, session, auto_click, history_region):
    """Jangan pakai antrean pencocokan: kedaluwarsa bukan hasil broker."""
    for row in reversed(rows):
        if row.session == session and row.online_click_time:
            if row.broker_score not in (-1, 0, 1):
                return f'AI menunggu WIN/LOSS/DRAW History untuk klik {row.online_click_time}.'
            break
    if auto_click and not history_region:
        return 'AI: kalibrasi Trading History sebelum klik otomatis.'
    return ''


def loss_warning(streak):
    return (f'Saat ini {streak} LOSS beruntun. Jika posisi berikutnya salah, '
            f'itu menjadi LOSS ke-{streak + 1}. Bedakan bukti harga dari dugaan; rentetan ini tidak menentukan arah berikutnya.')


def verified_loss_streak(rows, session):
    count = 0
    for row in reversed(rows):
        if row.session != session or not row.online_click_time:
            continue
        if row.broker_score != -1:
            break
        count += 1
    return count


def observations_comparable(row):
    bars = row.online_ohlc
    prediction = bars[-1] if bars and row.online_forming else ()
    a, b = row.click_sample, row.expiry_sample
    return bool(prediction and len(bars) >= 2 and a and b and tuple(bars[-2]) == tuple(a[2]) == tuple(b[2])
            and prediction[0] == a[1][0] == b[1][0])


def observation_log(row):
    """Ringkasan bersama untuk log dan permintaan Gemini: bandingkan hanya frame yang memiliki acuan sama."""
    bars = row.online_ohlc
    prediction = bars[-1] if bars and row.online_forming else ()
    parts = [f'Gemini • klik {row.online_click_time} • OHLC layar (bukan harga broker)']
    parts.append(f'prediksi {row.stamp}: {json.dumps(prediction)}' if prediction else 'prediksi tidak tersedia')
    for name, sample in (('dekat klik', row.click_sample), ('menjelang expiry', row.expiry_sample)):
        if sample:
            stamp = datetime.fromtimestamp(sample[0]).strftime('%H:%M:%S.%f')[:-3]
            parts.append(f'{name} {stamp}: {json.dumps(sample[1])}')
        else:
            parts.append(f'{name} tidak tersedia')
    a, b = row.click_sample, row.expiry_sample
    if observations_comparable(row):
        def movement(old, new):
            return 'naik' if new > old else 'turun' if new < old else 'tetap'
        parts.append(f'acuan cocok; close prediksi→klik {movement(prediction[3], a[1][3])}, '
                     f'klik→expiry {movement(a[1][3], b[1][3])}')
    else:
        parts.append('tiga bacaan tidak dapat dibandingkan (data kurang atau acuan berbeda)')
    return ' • '.join(parts) + ' • ' + quote_log(row)


def quote_log(row):
    parts = []
    quotes = (row.prediction_quote, row.click_quote, row.expiry_quote)
    parts.append('Harga tampilan OCR (bukan harga eksekusi): ' + '; '.join(
        f'{name} {datetime.fromtimestamp(q[0]):%H:%M:%S.%f}={q[1]}' if q else f'{name} tidak tersedia'
        for name, q in zip(('prediksi', 'klik', 'expiry'), quotes)))
    for name, first, last in zip(('prediksi→klik', 'klik→expiry'), quotes, quotes[1:]):
        if first and last:
            delta = Decimal(last[1]) - Decimal(first[1])
            parts.append(f'OCR {name} {delta:+f}')
        else:
            parts.append(f'OCR {name} tidak tersedia')
    if row.broker_score in (-1, 0, 1) and row.direction in (-1, 1) and row.click_quote and row.expiry_quote:
        change = Decimal(row.expiry_quote[1]) - Decimal(row.click_quote[1])
        observed = ((change > 0) - (change < 0)) * row.direction
        if observed != row.broker_score:
            parts.append('Arah perubahan OCR tidak sesuai hasil History; gunakan hasil History, '
                         'bukan selisih OCR, untuk menilai tebakan.')
    return ' • '.join(parts)


def verified_feedback(rows, provider, session):
    """Bekukan hasil milik penyedia ini saja; tanpa nominal atau ID sesi."""
    items = []
    for row in reversed(rows):
        if provider == GEMINI and row.session != session:
            continue
        if (row.session.rpartition(' • ')[2] != provider or row.direction not in (-1, 1)
                or row.broker_score not in (-1, 0, 1)):
            continue
        side = 'HIGHER' if row.direction == 1 else 'LOWER'
        outcome = {1: 'BENAR (WIN)', -1: 'SALAH (LOSS)', 0: 'SERI (DRAW)'}[row.broker_score]
        label = f'{side}: {outcome}'
        if row.online_ohlc and provider != GEMINI:
            state = 'berjalan' if row.online_forming else 'tertutup'
            delay = (f', jeda data-ke-klik {row.click_delay_seconds:.1f} detik'
                     if row.click_delay_seconds is not None else '')
            label = f'OHLC sebelum tebakan {json.dumps(row.online_ohlc)}, terakhir {state}{delay} → {label}'
        if provider in DIRECT and row.online_click_time:
            label = f'Chart dibaca {row.stamp}, klik {row.online_click_time}; {label}'
        if provider == GEMINI and row.online_click_time:
            label = f'{quote_log(row)}; jangan simpulkan penyebab hasil dari pengamatan layar; {label}'
        if provider == GEMINI and method_label(row.online_method):
            label = f'Metode {row.online_method}; {label}'
        items.append(label)
        if len(items) == 5:
            break
    return tuple(reversed(items))


def predict(provider, bars, forming, timeout, feedback=(), capture_time=None, entry_limit=30, samples=(), loss_streak=0, display_price=""):
    if provider not in ONLINE:
        raise ValueError('Penyedia tidak dikenal')
    var = KEYS[provider]
    key = os.environ.get(var, '').strip()
    if provider == GEMINI and not display_price:
        return CloseSignal(reason="Harga OCR tidak tersedia; tanpa klik.")
    if not key or (provider != GEMINI and not bars):
        return CloseSignal(reason=f'{provider}: {var} belum diatur atau candle kosong.')
    review = provider == GEMINI and bool(feedback) and feedback[-1].endswith('SALAH (LOSS)')
    if provider == GEMINI:
        prompt = 'Pilih arah harga sampai akhir menit entry berdasarkan harga tampilan OCR bertimestamp.'
        if capture_time:
            prompt += f' Saat pembacaan tersisa sekitar {60-int(capture_time[-2:])} detik sampai expiry.'
    else:
        ohlc = snapshot(bars)
        prompt = ('Pilih arah harga sampai akhir menit entry. Jawab tepat HIGHER atau LOWER. '
                  'Data OHLC visual berurutan dari lama ke baru. Candle terakhir '
                  + ('masih berjalan: ' if forming else 'sudah tertutup: ')
                  + json.dumps(ohlc) + "\nJumlah pada data OHLC tersebut: " + candle_counts(ohlc))
    if provider == GEMINI and loss_streak:
        prompt += '\n' + loss_warning(loss_streak)
    if review:
        prompt += ('\nSetelah LOSS, putuskan sendiri apakah metode tetap sesuai atau perlu diganti. Bandingkan contoh yang salah dengan harga sekarang. '
                   'Jangan sertakan penjelasan dalam jawaban.')
    if provider in DIRECT:
        prompt += '\nTentukan sendiri metode untuk memilih arah.'
        if capture_time:
            prompt += f' Jam baca chart saat ini: {capture_time}.'
    if feedback:
        prompt += ('\nHasil terverifikasi tebakanmu sebelumnya (lama ke baru): ' + '; '.join(feedback)
                   + ('. Bandingkan kondisi sebelum WIN/LOSS dengan candle sekarang; jangan otomatis membalik setelah LOSS.'
                      if provider == GPT else '.'))
    if provider == GEMINI:
        prompt += ('\nIni tebakan arah binary option (opsi biner) berdurasi 1 menit (M1). '
                   'Expiry adalah akhir menit entry, bukan 60 detik setelah klik. '
                   'Gunakan horizon 60 - detik klik: jika klik pada detik 15, tersisa 45 detik hingga expiry. '
                   'Prediksi perubahan harga hanya selama sisa waktu tersebut. '
                   'HIGHER berarti harga pada akhir menit entry lebih tinggi daripada harga saat entry; '
                   'LOWER berarti lebih rendah. '
                   'Pada opsi biner satu menit, arah harga dapat tampak acak. Pola singkat pada '
                   'harga bisa muncul secara kebetulan. Dalam memilih strategi, prioritaskan risiko '
                   'salah tebak beruntun: targetmu adalah menghindari 4 LOSS berturut-turut. '
                   'Setelah 3 LOSS berturut-turut yang terverifikasi, evaluasi kembali bukti harga '
                   'terbaru sebelum memilih arah berikutnya. Rentetan LOSS '
                   'tidak berarti WIN berikutnya lebih mungkin. Keputusan arah sepenuhnya milikmu '
                   'berdasarkan data yang tersedia.')
        prompt += '\nHarga tampilan OCR saat bacaan ini (bukan harga eksekusi broker): ' + (display_price or 'tidak tersedia') + '.'
        if samples:
            prompt += ('\nHarga tampilan berurutan, '
                       '[jam baca, harga]: ' + json.dumps(samples) + '.')
        prompt += (' Nilai dua selang waktu: dari bacaan terakhir sampai detik klik, lalu dari klik sampai expiry. '
                   'Harga saat klik belum diketahui; jangan gunakan harga saat chart dibaca sebagai harga entry. '
                   'Ketidakpastian itu normal. Jika bacaan cukup, pilih arah, metode, dan detik klik tanpa menunggu kepastian. '
                   'Minta BACA_BARU hanya untuk memeriksa perubahan harga berjalan yang bisa mengubah keputusanmu. '
                   'Kamu boleh meminta lagi selama jendela entry masih terbuka.')
        last = feedback[-1] if feedback else ''
        previous = method_label(last[7:].partition(';')[0]) if last.startswith('Metode ') else ''
        if previous and review:
            prompt += f' Prediksimu dengan metode {previous} SALAH.'
        elif previous:
            prompt += f' Pertahankan metode {previous} pada chart baru.'
        prompt += (' Untuk setiap jawaban arah, tambahkan pemisah | dan nama metode yang digunakan. Kolom METODE wajib diisi dengan nama pilihanmu sendiri, maksimal 80 karakter, mengandung huruf; gunakan huruf, angka, dan spasi tanpa Markdown. '
                   f'Jawab hanya BACA_BARU, HIGHER|METODE|DETIK atau LOWER|METODE|DETIK. Pilih detik klik berupa bilangan bulat 1 sampai {entry_limit} '
                   'sejak awal menit lokal, bukan jeda sejak jawaban. Gunakan urutan harga tampilan, '
                   'perhatikan jam baca dan sisakan waktu untuk jawaban tiba. Namai sendiri metode secara konsisten.')
    headers = {'Content-Type': 'application/json'}
    if provider in CHAT:
        url, model = CHAT[provider]
        headers['Authorization'] = 'Bearer ' + key
        body = {'model': model, 'messages': [{'role': 'user', 'content': prompt}]}
    elif provider == CLAUDE:
        url = 'https://api.anthropic.com/v1/messages'
        headers.update({'x-api-key': key, 'anthropic-version': '2023-06-01'})
        body = {'model': 'claude-haiku-4-5', 'max_tokens': 32,
                'messages': [{'role': 'user', 'content': prompt}]}
    else:
        url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'
        headers['x-goog-api-key'] = key
        body = {'contents': [{'parts': [{'text': prompt}]}]}
    try:
        req = Request(url, json.dumps(body).encode(), headers)
        with build_opener(NoRedirect()).open(req, timeout=timeout) as response:
            data = json.load(response)
        if provider in CHAT:
            text = data['choices'][0]['message']['content']
        elif provider == CLAUDE:
            text = ''.join(p['text'] for p in data['content'] if p['type'] == 'text')
        else:
            text = ''.join(p['text'] for p in data['candidates'][0]['content']['parts'] if not p.get('thought'))
        token = text.strip().upper()
        if provider == GEMINI and token == 'BACA_BARU':
            return CloseSignal(reason="Gemini meminta bacaan baru.", signal_type="gemini_baca_baru")
        method = ''
        suffix = ''
        second = None
        if provider == GEMINI:
            if token.count('|') != 2:
                return CloseSignal(reason='Gemini: format harus BACA_BARU atau ARAH|METODE|DETIK; tanpa klik.')
            token, method, timing = (part.strip() for part in token.split('|'))
            if token not in ('HIGHER', 'LOWER'):
                return CloseSignal(reason='Gemini: arah bukan HIGHER atau LOWER; tanpa klik.')
            if not timing.isascii() or not timing.isdecimal() or not 1 <= int(timing) <= min(30, entry_limit):
                return CloseSignal(reason='Gemini: detik entry tidak valid; tanpa klik.')
            second = int(timing)
            method, issue = parse_method(method)
            if issue:
                return CloseSignal(reason=f'Gemini: {issue}; tanpa klik.')
            if previous and not review and method != previous:
                return CloseSignal(reason='Gemini: metode berubah setelah WIN/DRAW; tanpa klik.')
            suffix = f' • metode {method} • target detik {second}'
        direction = {'HIGHER': 1, 'LOWER': -1}[token]
        return CloseSignal(direction, f'Tebakan {provider}{suffix}', online_method=method, entry_second=second)
    except HTTPError as exc:
        return CloseSignal(reason=f'{provider}: HTTP {exc.code}; periksa kunci, model dan kuota.')
    except (URLError, OSError, ValueError, KeyError, IndexError, TypeError, AttributeError):
        return CloseSignal(reason=f'{provider}: jaringan atau jawaban tidak valid; tanpa klik.')
