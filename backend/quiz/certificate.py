"""Natija sertifikati (PDF, A4 albom).

Ko‘rinishi admin panelda tahrirlanadigan maket (CertificateTemplate.layout) asosida chiziladi:
har bir element joyi (x, y — sahifaning yuqori-chap burchagidan, punktda), ko‘rinishi va matni.
Maket bo‘sh bo‘lsa — DEFAULT_ELEMENTS (avvalgi standart dizayn).
"""

import base64
import copy
import io
import json
import math
from functools import lru_cache
from pathlib import Path

from django.conf import settings
from django.utils import timezone
from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

BASE = Path(__file__).resolve().parent
FONTS = BASE / "fonts"

INK = HexColor("#1B2A41")
ACCENT = HexColor("#E4572E")
TEAL = HexColor("#2A7F8F")
SOFT = HexColor("#9AB3C2")
PANEL = HexColor("#F4F1EA")
PAGE = HexColor("#FBFAF7")
LINE = HexColor("#D6D0C4")
MUTED = HexColor("#7A8291")
WHITE = HexColor("#FFFFFF")


@lru_cache(maxsize=1)
def register_fonts():
    for name, file in [
        ("Inter", "Inter-Regular.ttf"),
        ("Inter-Medium", "Inter-Medium.ttf"),
        ("Inter-SemiBold", "Inter-SemiBold.ttf"),
        ("Inter-Bold", "Inter-Bold.ttf"),
    ]:
        pdfmetrics.registerFont(TTFont(name, str(FONTS / file)))
    return True


@lru_cache(maxsize=2)
def texts(lang):
    with open(BASE / "i18n" / f"{lang}.json", encoding="utf-8") as fh:
        return json.load(fh)


def format_date(dt, lang):
    t = texts(lang)
    dt = timezone.localtime(dt)
    return t["date_format"].format(day=dt.day, month=t["months"][dt.month - 1], year=dt.year)


def star(c, cx, cy, r_out, r_in, points, rotation=-90):
    path = c.beginPath()
    for i in range(points * 2):
        r = r_out if i % 2 == 0 else r_in
        a = math.radians(rotation + i * 180 / points)
        x, y = cx + r * math.cos(a), cy - r * math.sin(a)
        if i == 0:
            path.moveTo(x, y)
        else:
            path.lineTo(x, y)
    path.close()
    return path


def triangle(c, cx, cy, size):
    h = size * math.sqrt(3) / 2
    path = c.beginPath()
    path.moveTo(cx, cy + h * 2 / 3)
    path.lineTo(cx - size / 2, cy - h / 3)
    path.lineTo(cx + size / 2, cy - h / 3)
    path.close()
    return path


def fit_font_size(text, font, max_size, max_width, min_size=18):
    size = max_size
    while size > min_size and pdfmetrics.stringWidth(text, font, size) > max_width:
        size -= 1
    return size


PAGE_W, PAGE_H = landscape(A4)

# Element turlari: nomi (admin uchun), standart joyi va o‘lchami.
BUILTIN = {
    "brand": {"label": "Brend (logo va nom)", "x": 84, "y": 78, "w": 220, "h": 26, "text": True},
    "title": {"label": "Sarlavha", "x": 84, "y": 122, "w": 460, "h": 44, "text": True, "size": 40},
    "subtitle": {"label": "Kichik sarlavha", "x": 84, "y": 172, "w": 460, "h": 16, "text": True, "size": 13},
    "recipient": {"label": "Ishtirokchi ismi", "x": 84, "y": 222, "w": 538, "h": 72, "text": True},
    "score": {"label": "Ball", "x": 84, "y": 310, "w": 170, "h": 66},
    "percent": {"label": "Foiz", "x": 268, "y": 310, "w": 170, "h": 66},
    "level": {"label": "Daraja", "x": 452, "y": 310, "w": 170, "h": 66},
    "categories": {"label": "Yo‘nalishlar (3 ta chiziq)", "x": 84, "y": 404, "w": 538, "h": 28},
    "date": {"label": "Sana", "x": 84, "y": 482, "w": 180, "h": 32},
    "answered": {"label": "Javob berilgan savollar", "x": 284, "y": 482, "w": 180, "h": 32},
    "code": {"label": "Tekshiruv kodi", "x": 484, "y": 482, "w": 180, "h": 32},
    "qr": {"label": "QR kod", "x": 686, "y": 437, "w": 92, "h": 92},
    "footer": {"label": "Pastki izoh", "x": 84, "y": 529, "w": 520, "h": 12, "text": True},
    "decor_stars": {"label": "Bezak: yulduzlar", "x": 662, "y": 66, "w": 125, "h": 90},
    "decor_circle": {"label": "Bezak: aylana", "x": 704, "y": 282, "w": 52, "h": 52},
}
LANGS = ("uz", "ru", "en")
MAX_ELEMENTS = 40
MAX_IMAGE_BYTES = 700_000


def default_layout():
    return {
        "accent": "#E4572E",
        "elements": [
            {"id": key, "type": key, "x": spec["x"], "y": spec["y"], "visible": True} for key, spec in BUILTIN.items()
        ],
    }


def _num(v, lo, hi, default):
    try:
        v = float(v)
    except (TypeError, ValueError):
        return default
    return max(lo, min(hi, v))


def _hex(v, default):
    v = str(v or "").strip()
    if len(v) == 7 and v.startswith("#"):
        try:
            int(v[1:], 16)
            return v.upper()
        except ValueError:
            pass
    return default


def normalize_layout(raw):
    """Admin yuborgan maketni tekshiradi va tozalaydi. Noto‘g‘ri qiymatlar standartga qaytadi."""
    raw = raw if isinstance(raw, dict) else {}
    out = {"accent": _hex(raw.get("accent"), "#E4572E"), "elements": []}
    seen = set()
    for el in (raw.get("elements") or [])[:MAX_ELEMENTS]:
        if not isinstance(el, dict):
            continue
        typ = el.get("type")
        if typ not in BUILTIN and typ not in ("text", "image"):
            continue
        eid = str(el.get("id") or typ)[:40]
        if eid in seen or (typ in BUILTIN and eid != typ):
            continue
        seen.add(eid)
        spec = BUILTIN.get(typ, {})
        item = {
            "id": eid,
            "type": typ,
            "x": round(_num(el.get("x"), -50, PAGE_W, spec.get("x", 84)), 1),
            "y": round(_num(el.get("y"), -50, PAGE_H, spec.get("y", 84)), 1),
            "visible": bool(el.get("visible", True)),
        }
        if typ == "text" or spec.get("text"):
            txt = el.get("text") if isinstance(el.get("text"), dict) else {}
            item["text"] = {lang: str(txt.get(lang) or "")[:300] for lang in LANGS}
        if typ == "text" or "size" in spec:
            item["size"] = round(_num(el.get("size"), 6, 80, spec.get("size", 14)), 1)
        if typ == "text":
            item["bold"] = bool(el.get("bold"))
            item["color"] = _hex(el.get("color"), "#1B2A41")
            item["align"] = el.get("align") if el.get("align") in ("left", "center", "right") else "left"
            item["w"] = round(_num(el.get("w"), 20, PAGE_W, 300), 1)
        if typ == "image":
            src = str(el.get("src") or "")
            if not src.startswith("data:image/") or len(src) > MAX_IMAGE_BYTES * 4 // 3 + 100:
                continue
            item["src"] = src
            item["w"] = round(_num(el.get("w"), 10, PAGE_W, 120), 1)
            item["h"] = round(_num(el.get("h"), 10, PAGE_H, 60), 1)
            item["opacity"] = round(_num(el.get("opacity"), 0.05, 1, 1), 2)
        out["elements"].append(item)
    # Yangi qo‘shilgan (maketda yo‘q) standart elementlar — yashirin emas, standart joyida
    for key, spec in BUILTIN.items():
        if key not in seen:
            out["elements"].append({"id": key, "type": key, "x": spec["x"], "y": spec["y"], "visible": False})
    return out


def current_layout():
    from .models import CertificateTemplate

    tpl = CertificateTemplate.objects.filter(pk=1).first()
    if not tpl or not tpl.layout:
        return default_layout()
    return normalize_layout(tpl.layout)


def verify_url(result):
    code = (result.get("verify_code") or "").replace("-", "")
    return f"{settings.PUBLIC_URL}/verify/{code}"


class Painter:
    """Bitta sertifikat sahifasini maket bo‘yicha chizadi."""

    def __init__(self, c, result, lang, accent):
        self.c, self.result, self.lang, self.t = c, result, lang, texts(lang)
        self.accent = HexColor(accent)

    def Y(self, el, off):
        return PAGE_H - (el["y"] + off)

    def text_of(self, el, key):
        own = (el.get("text") or {}).get(self.lang, "").strip()
        return own or self.t[key]

    # --- elementlar ---
    def brand(self, el):
        c, x = self.c, el["x"]
        c.setFillColor(INK)
        c.roundRect(x, self.Y(el, 26), 26, 26, 7, stroke=0, fill=1)
        c.setFillColor(WHITE)
        c.setFont("Inter-Bold", 15)
        c.drawCentredString(x + 13, self.Y(el, 18), "?")
        c.setFillColor(INK)
        c.setFont("Inter-SemiBold", 10.5)
        c.drawString(x + 36, self.Y(el, 17), self.text_of(el, "brand"))

    def title(self, el):
        size = el.get("size", 40)
        self.c.setFillColor(INK)
        self.c.setFont("Inter-Bold", size)
        self.c.drawString(el["x"], self.Y(el, size * 0.95), self.text_of(el, "title"))

    def subtitle(self, el):
        size = el.get("size", 13)
        self.c.setFillColor(MUTED)
        self.c.setFont("Inter", size)
        self.c.drawString(el["x"], self.Y(el, size * 0.92), self.text_of(el, "subtitle"))

    def recipient(self, el):
        c, x, width = self.c, el["x"], BUILTIN["recipient"]["w"]
        c.setFillColor(MUTED)
        c.setFont("Inter-Medium", 11)
        c.drawString(x, self.Y(el, 10), self.text_of(el, "awarded_to").upper())
        name = self.result["full_name"]
        size = fit_font_size(name, "Inter-Bold", 34, width)
        c.setFillColor(INK)
        c.setFont("Inter-Bold", size)
        c.drawString(x, self.Y(el, 52), name)
        c.setStrokeColor(LINE)
        c.line(x, self.Y(el, 68), x + width, self.Y(el, 68))

    def _stat(self, el, label, value, highlight=False):
        c, x, bw, bh = self.c, el["x"], 170, 66
        y = self.Y(el, bh)
        c.setFillColor(self.accent if highlight else PANEL)
        c.setStrokeColor(self.accent if highlight else LINE)
        c.roundRect(x, y, bw, bh, 14, stroke=1, fill=1)
        c.setFillColor(WHITE if highlight else MUTED)
        c.setFont("Inter-Medium", 9.5)
        c.drawString(x + 16, y + bh - 21, label.upper())
        c.setFillColor(WHITE if highlight else INK)
        vsize = fit_font_size(value, "Inter-Bold", 24, bw - 32, min_size=12)
        c.setFont("Inter-Bold", vsize)
        c.drawString(x + 16, y + 16, value)

    def score(self, el):
        r = self.result
        self._stat(el, self.t["score"], f"{r['total_score'] or 0} / {r['max_score']}")

    def percent(self, el):
        self._stat(el, self.t["percent"], f"{self.result['percent']:.0f}%")

    def level(self, el):
        level = self.result.get("level") or {}
        self._stat(el, self.t["level"], level.get(f"name_{self.lang}") or "—", highlight=True)

    def categories(self, el):
        cats = self.result.get("categories") or []
        if not cats:
            return
        c, row_w, col_gap = self.c, BUILTIN["categories"]["w"], 22
        col_w = (row_w - col_gap * (len(cats) - 1)) / len(cats)
        cy = self.Y(el, 24)
        for i, cat in enumerate(cats):
            x = el["x"] + i * (col_w + col_gap)
            c.setFillColor(INK)
            label = cat[f"name_{self.lang}"]
            c.setFont("Inter-Medium", fit_font_size(label, "Inter-Medium", 9.5, col_w - 34, min_size=7))
            c.drawString(x, cy + 10, label)
            c.setFont("Inter-SemiBold", 9.5)
            c.drawRightString(x + col_w, cy + 10, f"{cat['percent']:.0f}%")
            c.setFillColor(PANEL)
            c.roundRect(x, cy, col_w, 4, 2, stroke=0, fill=1)
            c.setFillColor(TEAL)
            c.roundRect(x, cy, max(4, col_w * cat["percent"] / 100), 4, 2, stroke=0, fill=1)

    def _info(self, el, label, value):
        c = self.c
        c.setFillColor(MUTED)
        c.setFont("Inter-Medium", 9.5)
        c.drawString(el["x"], self.Y(el, 9), label.upper())
        c.setFillColor(INK)
        c.setFont("Inter-SemiBold", 13)
        c.drawString(el["x"], self.Y(el, 29), value)

    def date(self, el):
        self._info(el, self.t["date"], format_date(self.result.get("finished_at") or timezone.now(), self.lang))

    def answered(self, el):
        r = self.result
        self._info(el, self.t["answered"], f"{r['answered_count']} / {r['total_questions']}")

    def code(self, el):
        r = self.result
        self._info(el, self.t["certificate_id"], r.get("verify_code") or r["attempt_id"][:8].upper())

    def qr(self, el):
        """QR kod: skaner qilinganda serverdagi haqiqiy ma’lumot ochiladi."""
        c, size = self.c, 92
        x, y = el["x"], self.Y(el, size)
        widget = QrCodeWidget(verify_url(self.result), barLevel="M")
        x0, y0, x1, y1 = widget.getBounds()
        drawing = Drawing(size, size, transform=[size / (x1 - x0), 0, 0, size / (y1 - y0), 0, 0])
        widget.barFillColor = INK
        drawing.add(widget)
        c.setFillColor(WHITE)
        c.setStrokeColor(LINE)
        c.roundRect(x - 6, y - 6, size + 12, size + 12, 10, stroke=1, fill=1)
        renderPDF.draw(drawing, c, x, y)
        c.setFillColor(MUTED)
        c.setFont("Inter-Medium", 7.5)
        lines = simpleSplit(self.t["scan_to_verify"], "Inter-Medium", 7.5, size + 12)
        for i, line in enumerate(reversed(lines)):
            c.drawRightString(x + size + 6, y + size + 14 + i * 10, line)

    def footer(self, el):
        size = el.get("size", 8.5)
        self.c.setFillColor(MUTED)
        self.c.setFont("Inter", size)
        self.c.drawString(el["x"], self.Y(el, 8), self.text_of(el, "footer").format(count=self.result["total_questions"]))

    def decor_stars(self, el):
        c, x, top = self.c, el["x"], el["y"]
        c.setFillColor(INK)
        c.drawPath(star(c, x + 60, PAGE_H - (top + 26), 20, 8, 4), stroke=0, fill=1)
        c.setFillColor(SOFT)
        c.drawPath(star(c, x + 102, PAGE_H - (top + 54), 13, 6, 5), stroke=0, fill=1)
        c.setFillColor(TEAL)
        c.drawPath(triangle(c, x + 24, PAGE_H - (top + 70), 22), stroke=0, fill=1)

    def decor_circle(self, el):
        c, cx, cy = self.c, el["x"] + 26, self.Y(el, 26)
        c.setStrokeColor(SOFT)
        c.setLineWidth(1.5)
        c.circle(cx, cy, 26, stroke=1, fill=0)
        c.setFillColor(self.accent)
        c.circle(cx, cy, 6, stroke=0, fill=1)
        c.setLineWidth(1)

    def text(self, el):
        content = (el.get("text") or {}).get(self.lang, "").strip() or (el.get("text") or {}).get("uz", "").strip()
        if not content:
            return
        content = content.format_map(_SafeVars(self.result, self.lang))
        size, font = el.get("size", 14), "Inter-Bold" if el.get("bold") else "Inter"
        self.c.setFillColor(HexColor(el.get("color", "#1B2A41")))
        self.c.setFont(font, size)
        width = el.get("w", 300)
        for i, line in enumerate(simpleSplit(content, font, size, width)):
            y = self.Y(el, size * 0.95 + i * size * 1.25)
            if el.get("align") == "center":
                self.c.drawCentredString(el["x"] + width / 2, y, line)
            elif el.get("align") == "right":
                self.c.drawRightString(el["x"] + width, y, line)
            else:
                self.c.drawString(el["x"], y, line)

    def image(self, el):
        try:
            data = base64.b64decode(el["src"].split(",", 1)[1])
            img = ImageReader(io.BytesIO(data))
        except Exception:  # buzilgan rasm butun sertifikatni buzmasin
            return
        self.c.saveState()
        if el.get("opacity", 1) < 1:
            self.c.setFillAlpha(el["opacity"])
        self.c.drawImage(img, el["x"], self.Y(el, el["h"]), el["w"], el["h"], mask="auto", preserveAspectRatio=True, anchor="c")
        self.c.restoreState()


class _SafeVars(dict):
    """Matnda {name}, {score}, {percent}, {level}, {date} kabi o‘zgaruvchilar ishlatish mumkin."""

    def __init__(self, result, lang):
        level = (result.get("level") or {}).get(f"name_{lang}") or ""
        super().__init__(
            name=result.get("full_name", ""),
            score=result.get("total_score") or 0,
            max=result.get("max_score", ""),
            percent=f"{result.get('percent', 0):.0f}",
            level=level,
            date=format_date(result.get("finished_at") or timezone.now(), lang),
            code=result.get("verify_code") or "",
        )

    def __missing__(self, key):
        return "{" + key + "}"


def render_certificate(result, lang="uz", layout=None):
    register_fonts()
    layout = normalize_layout(layout) if layout is not None else current_layout()
    t = texts(lang)
    w, h = PAGE_W, PAGE_H
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(w, h))
    c.setTitle(f"{t['title']} — {result['full_name']}")
    c.setAuthor(t["brand"])

    # Fon va panel (ramka)
    c.setFillColor(PAGE)
    c.rect(0, 0, w, h, stroke=0, fill=1)
    margin = 28
    c.setFillColor(PANEL)
    c.setStrokeColor(LINE)
    c.setLineWidth(1)
    c.roundRect(margin, margin, w - 2 * margin, h - 2 * margin, 18, stroke=1, fill=1)
    c.setFillColor(WHITE)
    c.roundRect(margin + 14, margin + 14, w - 2 * margin - 28, h - 2 * margin - 28, 14, stroke=1, fill=1)

    painter = Painter(c, result, lang, layout["accent"])
    for el in layout["elements"]:
        if el.get("visible", True):
            getattr(painter, el["type"])(el)

    c.showPage()
    c.save()
    return buf.getvalue()


def sample_result(lang="uz"):
    """Admin ko‘rinishi uchun namunaviy natija."""
    from .models import CATEGORY_NAMES, ScoreLevel

    level = ScoreLevel.for_percent(86) if hasattr(ScoreLevel, "for_percent") else None
    level_payload = (
        {f"name_{k}": v for k, v in level.names().items()} if level else {"name_uz": "Yuqori", "name_ru": "Высокий", "name_en": "High"}
    )
    cats = [
        {**{f"name_{code}": name for code, name in CATEGORY_NAMES[key].items()}, "percent": p}
        for key, p in (("numeric", 92), ("pattern", 84), ("spatial", 78))
    ]
    return {
        "attempt_id": "00000000-0000-0000-0000-000000000000",
        "full_name": "Abdulloh Karimov",
        "finished_at": timezone.now(),
        "total_score": 121,
        "max_score": 140,
        "percent": 86.0,
        "level": level_payload,
        "categories": cats,
        "answered_count": 20,
        "total_questions": 20,
        "verify_code": "AB12-CD34",
    }
