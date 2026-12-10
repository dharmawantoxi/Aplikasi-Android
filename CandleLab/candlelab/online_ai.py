"""API resmi; angka OHLC visual dan hasil arah terverifikasi, tanpa gambar atau identitas posisi."""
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
def method_label(value):
    # Validasi bentuk label untuk jurnal/prompt, bukan daftar strategi.
    if not isinstance(value, str) or not value.isprintable():
        return ''
    label = ' '.join(value.upper().split())
    return label if (0 < len(label) <= 80 and any(c.isalpha() for c in label)
                     and all(c.isalnum() or c in ' -/().' for c in label)) else ''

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
        if row.online_ohlc:
            state = 'berjalan' if row.online_forming else 'tertutup'
            delay = (f', jeda data-ke-klik {row.click_delay_seconds:.1f} detik'
                     if row.click_delay_seconds is not None else '')
            label = f'OHLC sebelum tebakan {json.dumps(row.online_ohlc)}, terakhir {state}{delay} → {label}'
        if provider in DIRECT and row.online_click_time:
            label = f'Chart dibaca {row.stamp}, klik {row.online_click_time}; {label}'
        if provider == GEMINI and method_label(row.online_method):
            label = f'Metode {row.online_method}; {label}'
        items.append(label)
        if len(items) == 5:
            break
    return tuple(reversed(items))


class GeminiWait:
    def __init__(self):
        self.start = None
        self.count = 0

    def record(self, answer, now):
        if answer.signal_type == 'gemini_tunggu':
            if self.start is None:
                self.start = now
            self.count = 1

    def summary(self, now):
        seconds = int(max(0, now - self.start)) if self.start is not None else 0
        return f'{self.count} keputusan TUNGGU; {seconds//60} menit {seconds%60} detik sejak TUNGGU pertama'


def predict(provider, bars, forming, timeout, feedback=(), capture_time=None, wait_summary=None, waited=False):
    if provider not in ONLINE:
        raise ValueError('Penyedia tidak dikenal')
    var = KEYS[provider]
    key = os.environ.get(var, '').strip()
    if not key or not bars:
        return CloseSignal(reason=f'{provider}: {var} belum diatur atau candle kosong.')
    review = provider == GEMINI and bool(feedback) and feedback[-1].endswith('SALAH (LOSS)')
    resume = review and waited
    review = review and not waited
    instruction = ('Tinjau tebakan terakhir yang salah: nilai kembali asumsi arah sebelumnya '
                   'dan apakah OHLC saat ini cukup mendukung keputusan baru. Tidak wajib masuk tiap menit. '
                   'Jika bukti lemah, bertentangan, atau belum yakin, jawab tepat TUNGGU. '
                   'Hanya jika setelah evaluasi yakin, jawab tepat YAKIN HIGHER atau YAKIN LOWER. '
                   if review else 'Jawab tepat HIGHER atau LOWER. ')
    prompt = ('Pilih arah harga sampai akhir menit entry. ' + instruction +
              'Data OHLC visual berurutan dari lama ke baru. Candle terakhir '
              + ('masih berjalan: ' if forming else 'sudah tertutup: ')
              + json.dumps(snapshot(bars)))
    if review or resume:
        prompt += ('\nGanti strategi analisis setelah LOSS. Bandingkan contoh yang salah dengan OHLC sekarang. '
                   'Ganti metode, bukan sekadar membalik arah; arah akhir tetap mengikuti bukti terbaru. '
                   'Jangan sertakan penjelasan dalam jawaban.')
    if resume:
        prompt += ('\nSatu kesempatan menunggu sudah digunakan. Tinjau LOSS terakhir dan OHLC terbaru, '
                   'pilih arah relatif lebih kuat. Jawab tepat HIGHER atau LOWER, bukan klaim yakin.')
        if wait_summary:
            prompt += f' Status: {wait_summary}.'
    if review and wait_summary:
        prompt += (f'\nStatus menunggu sesi ini: {wait_summary}. Evaluasi chart terbaru sekarang. '
                   'Jawab segera jika bukti sudah cukup; jangan menunda hanya karena keputusan sebelumnya. '
                   'Lama menunggu bukan bukti arah. Jika belum yakin, tetap pilih TUNGGU.')
    if provider in DIRECT:
        prompt += '\nTentukan sendiri metode untuk memilih arah.'
        if capture_time:
            prompt += f' Jam baca chart saat ini: {capture_time}.'
    if feedback:
        prompt += ('\nHasil terverifikasi tebakanmu sebelumnya (lama ke baru): ' + '; '.join(feedback)
                   + ('. Bandingkan kondisi sebelum WIN/LOSS dengan candle sekarang; jangan otomatis membalik setelah LOSS.'
                      if provider == GPT else '.'))
    if provider == GEMINI:
        last = feedback[-1] if feedback else ''
        previous = method_label(last[7:].partition(';')[0]) if last.startswith('Metode ') else ''
        if previous and (review or resume):
            prompt += f' Prediksimu dengan metode {previous} SALAH. Gunakan metode lain.'
        elif previous:
            prompt += f' Pertahankan metode {previous} pada chart baru, bukan arah lamanya.'
        prompt += (' Untuk setiap jawaban arah, tambahkan pemisah | dan nama metode yang digunakan. '
                   'Format: KEPUTUSAN|METODE. Pilih dan namai sendiri strategi dengan label singkat yang konsisten.')
        if review:
            prompt += ' Jika menunggu, jawab TUNGGU saja.'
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
        method = ''
        suffix = ''
        if provider == GEMINI and not (review and token == 'TUNGGU'):
            token, _, method = (part.strip() for part in token.partition('|'))
            method = method_label(method)
            if not method or (previous and (method == previous) == (review or resume)):
                return CloseSignal(reason='Jawaban Gemini tidak sesuai format atau aturan metode; tanpa klik.')
            suffix = f' • metode {method}'
        if review:
            if token == 'TUNGGU':
                return CloseSignal(reason='Gemini memilih TUNGGU setelah LOSS; tanpa klik.', signal_type='gemini_tunggu')
            if token not in ('YAKIN HIGHER', 'YAKIN LOWER'):
                return CloseSignal(reason='Jawaban Gemini tidak sesuai format setelah LOSS; tanpa klik.')
            return CloseSignal(1 if token == 'YAKIN HIGHER' else -1,
                               f'Tebakan {provider} • arah dikonfirmasi setelah evaluasi LOSS.{suffix}', online_method=method)
        if resume and token not in ('HIGHER', 'LOWER'):
            return CloseSignal(reason='Gemini: arah normal setelah satu TUNGGU tidak valid; tanpa klik.')
        direction = {'HIGHER': 1, 'LOWER': -1}[token]
        if resume:
            return CloseSignal(direction, f'Tebakan {provider} • arah normal setelah satu TUNGGU; LOSS disertakan.{suffix}', online_method=method)
        return CloseSignal(direction, f'Tebakan {provider}{suffix}', online_method=method)
    except HTTPError as exc:
        return CloseSignal(reason=f'{provider}: HTTP {exc.code}; periksa kunci, model dan kuota.')
    except (URLError, OSError, ValueError, KeyError, IndexError, TypeError, AttributeError):
        return CloseSignal(reason=f'{provider}: jaringan atau jawaban tidak valid; tanpa klik.')
