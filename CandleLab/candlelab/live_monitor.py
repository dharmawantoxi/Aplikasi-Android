"""Worker tangkapan layar berkala tanpa menyentuh Tkinter dari background thread.

Urutan satu siklus penting agar CandleLab tidak memotret dirinya sendiri:

1. Worker mengirim ``MonitorEvent(ready=True)`` lalu menunggu.
2. UI (thread utama) menyembunyikan jendela, memberi tahu ``release()``.
3. Worker menunggu ``CAPTURE_DELAY`` supaya window manager selesai
   menggambar, baru menangkap dan mendeteksi.
4. UI menampilkan kembali jendela saat event hasil diterima.
"""
from __future__ import annotations

from dataclasses import dataclass
import queue
import threading
import time
from typing import Callable, Optional

from .broker_timer import candle_timer_area, read_inline, find_timer, read_timer, timer_engine
from .screen_capture import capture_region
from .live_price import inspect_price
from .vision import VisionResult, detect_candles

# Jeda setelah UI menyembunyikan jendela sebelum piksel diambil.
CAPTURE_DELAY = 0.12


@dataclass
class MonitorEvent:
    generation: int
    result: Optional[VisionResult] = None
    error: str = ""
    elapsed: float = 0.0
    ready: bool = False
    captured: float = 0.0
    timer: str = ""
    display_price: str = ""
    price_reason: str = ""


class LiveScreenMonitor:
    """Satu worker daemon; antrean dibatasi agar UI selalu membaca hasil terbaru."""

    def __init__(
        self,
        events: queue.Queue,
        region: tuple[int, int, int, int],
        generation: int,
        interval: float = 2.0,
        capture_fn: Callable = capture_region,
        detect_fn: Callable = detect_candles,
        capture_delay: float = CAPTURE_DELAY,
        timer_region=None, timer_search=None, price_enabled=False,
    ):
        if interval < 0.5:
            raise ValueError("Interval live minimal 0,5 detik.")
        self.price_enabled = price_enabled
        self.timer_region = timer_region
        self.timer_search = timer_search
        self.next_search = 0.0
        self.located = None
        self.timer_thread = None
        self.events = events
        self.region = region
        self.generation = generation
        self.interval = interval
        self.capture_fn = capture_fn
        self.detect_fn = detect_fn
        self.capture_delay = max(0.0, capture_delay)
        self.stop_event = threading.Event()
        self.ready_event = threading.Event()
        self.thread: Optional[threading.Thread] = None

    @property
    def running(self) -> bool:
        return bool(self.thread and self.thread.is_alive() and not self.stop_event.is_set())

    def start(self) -> None:
        if self.thread and self.thread.is_alive():
            raise RuntimeError("Monitor live sudah berjalan.")
        self.thread = threading.Thread(
            target=self._run, name=f"CandleLabLive-{self.generation}", daemon=True,
        )
        self.thread.start()

    def stop(self) -> None:
        self.stop_event.set()
        # Lepaskan worker yang sedang menunggu agar thread bisa berhenti.
        self.ready_event.set()

    def release(self) -> None:
        """Dipanggil UI setelah jendela disembunyikan; worker boleh menangkap."""
        self.ready_event.set()

    def _emit(self, event: MonitorEvent) -> None:
        try:
            self.events.put_nowait(event)
        except queue.Full:
            try:
                self.events.get_nowait()
            except queue.Empty:
                pass
            try:
                self.events.put_nowait(event)
            except queue.Full:
                pass

    def _wait_for_ui(self) -> bool:
        """Minta UI menyembunyikan jendela; False bila monitor dihentikan."""
        self.ready_event.clear()
        self._emit(MonitorEvent(self.generation, ready=True))
        while not self.stop_event.is_set():
            if self.ready_event.wait(timeout=0.5):
                return not self.stop_event.is_set()
        return False

    def _timer_sample(self, area=None):
        stamp = time.time()
        try:
            region = self.timer_region or self.located
            value = "PURCHASE TIME belum ditemukan"
            if region:
                value = read_timer(self.capture_fn(region))
                if not value[:1].isdigit():
                    region = self.located = None
            if not region and area:
                exe = timer_engine()
                if exe:
                    stamp = time.time()
                    value, _ = read_inline(self.capture_fn(area), exe, area)
                    value = value or "tidak terbaca di candle"
                else:
                    value = "Tesseract belum terpasang"
            if not region and not value[:1].isdigit() and self.timer_search and time.monotonic() >= self.next_search:
                self.next_search = time.monotonic() + 12
                exe = timer_engine()
                if exe:
                    box = find_timer(self.capture_fn(self.timer_search), exe)
                    if box:
                        x,y = self.timer_search[:2]
                        self.located = (box[0]+x,box[1]+y,box[2]+x,box[3]+y)
                        stamp = time.time()
                        value = read_timer(self.capture_fn(self.located))
                else:
                    value = "Tesseract belum terpasang"
        except Exception:
            self.located = None
            value = "tidak terbaca"
        if not self.stop_event.is_set():
            self._emit(MonitorEvent(self.generation, captured=stamp, timer=value))

    def _run(self) -> None:
        while not self.stop_event.is_set():
            started = time.monotonic()
            if not self._wait_for_ui():
                break
            # Beri window manager waktu menghapus jendela dari layar.
            if self.capture_delay and self.stop_event.wait(self.capture_delay):
                break
            try:
                captured = time.time()
                image = self.capture_fn(self.region)
                result = self.detect_fn(image)
                if (self.timer_region or self.timer_search) and not (self.timer_thread and self.timer_thread.is_alive()):
                    area = None
                    if self.timer_search:
                        scale = (image.width/result.annotated_image.width, image.height/result.annotated_image.height)
                        area = candle_timer_area(result.detections, self.region[:2], scale, self.timer_search)
                    self.timer_thread = threading.Thread(target=self._timer_sample, args=(area,), daemon=True)
                    self.timer_thread.start()
                quote, reason = inspect_price(image) if self.price_enabled else ("", "")
                elapsed = time.monotonic() - started
                self._emit(MonitorEvent(self.generation, result=result, elapsed=elapsed, captured=captured, display_price=quote, price_reason=reason))
            except Exception as exc:
                # GUI menampilkan error dan menghentikan sesi; worker tidak memanggil Tk.
                self._emit(MonitorEvent(self.generation, error=str(exc)))
                self.stop_event.set()
                break
            remaining = max(0.05, self.interval - (time.monotonic() - started))
            self.stop_event.wait(remaining)
