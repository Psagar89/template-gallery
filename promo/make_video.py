#!/usr/bin/env python3
"""TemplateGallery promo video: PIL slides (1080x1920) -> ffmpeg slideshow.
Slides use Hinglish (Latin) text so DejaVu renders cleanly."""
import os, subprocess, textwrap
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter

BASE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(BASE, "img"); SLIDES = os.path.join(BASE, "slides")
os.makedirs(IMG, exist_ok=True); os.makedirs(SLIDES, exist_ok=True)
FONTDIR = "/data/user/0/ai.antigem/files/usr/share/fonts/TTF"
def font(name, size): return ImageFont.truetype(os.path.join(FONTDIR, name), size)
BOLD = "DejaVuSans-Bold.ttf"; REG = "DejaVuSans.ttf"

IMAGES = {
 "temple_hero": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fa/Evening_ganga_aarti_at_varanasi_ghat_UP.jpg/1920px-Evening_ganga_aarti_at_varanasi_ghat_UP.jpg",
 "restaurant": "photo-1517248135467-4c7edcad34c4",
 "gym": "photo-1534438327276-14e5300c3a48",
 "salon": "photo-1560066984-138dadb4c035",
 "fashion": "photo-1483985988355-763728e1935b",
 "bakery": "photo-1578985545062-69928b1d9587",
 "jewellery": "photo-1515562141207-7a88fb7ce338",
 "wedding": "photo-1519741497674-611481863552",
 "clinic": "photo-1559839734-2b71ea197ec2",
 "mandir": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/Morning_Aarti_at_Assi_Ghat%2C_Varanasi_1.jpg/1920px-Morning_Aarti_at_Assi_Ghat%2C_Varanasi_1.jpg",
}
W, H = 1080, 1920

def download():
    for name, pid in IMAGES.items():
        out = os.path.join(IMG, name + ".jpg")
        if os.path.exists(out) and os.path.getsize(out) > 10000: continue
        url = pid if pid.startswith("http") else f"https://images.unsplash.com/{pid}?auto=format&fit=crop&w=1200&q=80"
        subprocess.run(["curl", "-sL", url, "-o", out], check=True)
        print("downloaded", name, os.path.getsize(out))

def cover(im, w=W, h=H):
    return ImageOps.fit(im.convert("RGB"), (w, h), Image.LANCZOS)

def darken_gradient(im):
    overlay = Image.new("L", (1, H))
    for y in range(H):
        # dark at bottom (for text), light at top third
        t = y / H
        overlay.putpixel((0, y), int(40 + 185 * max(0.0, (t - 0.45) / 0.55)))
    alpha = overlay.resize((W, H))
    black = Image.new("RGB", (W, H), (5, 5, 12))
    return Image.composite(black, im, alpha)

def pill(draw, cx, y, text, fill, fg=(255, 255, 255)):
    f = font(BOLD, 34)
    tw = draw.textlength(text, font=f)
    x0, x1 = cx - tw / 2 - 30, cx + tw / 2 + 30
    draw.rounded_rectangle([x0, y, x1, y + 58], 29, fill=fill)
    draw.text((cx - tw / 2, y + 9), text, font=f, fill=fg)
    return y + 58

def wrapped(draw, text, f, cx, y, max_w, fill, lh=1.12, align="center"):
    words, lines, line = text.split(), [], ""
    for wd in words:
        t = (line + " " + wd).strip()
        if draw.textlength(t, font=f) <= max_w: line = t
        else: lines.append(line); line = wd
    if line: lines.append(line)
    for ln in lines:
        tw = draw.textlength(ln, font=f)
        x = cx - tw / 2 if align == "center" else 0
        draw.text((x, y), ln, font=f, fill=fill)
        y += int(f.size * lh)
    return y

def slide(i, img_name, pill_text, accent, title, sub, credit=""):
    im = cover(Image.open(os.path.join(IMG, img_name + ".jpg")))
    im = darken_gradient(im)
    d = ImageDraw.Draw(im)
    y = pill(d, W // 2, 90, pill_text, accent)
    y = H - 480
    d.rectangle([70, y - 18, 190, y - 6], fill=accent)
    y += 22
    y = wrapped(d, title, font(BOLD, 84), W // 2, y, W - 140, (255, 255, 255))
    y += 18
    wrapped(d, sub, font(REG, 40), W // 2, y, W - 160, (235, 235, 245))
    d.text((W // 2 - d.textlength("TemplateGallery  •  20 Live Demos", font=font(BOLD, 30)) / 2, H - 110),
           "TemplateGallery  •  20 Live Demos", font=font(BOLD, 30), fill=accent)
    if credit:
        cf = font(REG, 21)
        d.text((W - d.textlength(credit, font=cf) - 24, H - 52), credit, font=cf, fill=(190, 190, 205))
    out = os.path.join(SLIDES, f"slide{i:02d}.png")
    im.save(out); print("slide", out)

def outro():
    im = Image.new("RGB", (W, H), (10, 8, 22))
    d = ImageDraw.Draw(im)
    # dotted pattern
    for yy in range(20, H, 46):
        for xx in range(20, W, 46):
            d.ellipse([xx, yy, xx + 7, yy + 7], fill=(52, 48, 92))
    y = 300
    for line, col in [("DEMO DEKHO", (255, 255, 255)), ("PASAND KARO", (183, 139, 255)), ("LIVE KARWAO", (255, 138, 92))]:
        tw = d.textlength(line, font=font(BOLD, 110))
        d.text(((W - tw) / 2, y), line, font=font(BOLD, 110), fill=col); y += 145
    y += 60
    y = wrapped(d, "Apke business ke liye ready website — naam, photo aur number ke saath, 2–3 din mein live.",
                font(REG, 42), W // 2, y, W - 180, (210, 210, 230))
    y += 90
    box = "psagar89.github.io/template-gallery"
    f = font(BOLD, 44); tw = d.textlength(box, font=f)
    d.rounded_rectangle([(W - tw) / 2 - 36, y, (W + tw) / 2 + 36, y + 84], 42, outline=(183, 139, 255), width=4)
    d.text(((W - tw) / 2, y + 18), box, font=f, fill=(255, 255, 255)); y += 150
    wa = "WhatsApp: 88299-24189"
    f2 = font(BOLD, 58); tw2 = d.textlength(wa, font=f2)
    d.rounded_rectangle([(W - tw2) / 2 - 40, y, (W + tw2) / 2 + 40, y + 104], 52, fill=(34, 197, 94))
    d.text(((W - tw2) / 2, y + 22), wa, font=f2, fill=(5, 46, 22))
    out = os.path.join(SLIDES, "slide99.png"); im.save(out); print("slide", out)

def music():
    """Soft pentatonic pluck loop (synthesized, copyright-free), 33 s."""
    try:
        import numpy as np, wave, struct
        sr = 44100; dur = 34.0; n = int(sr * dur)
        buf = np.zeros(n)
        notes = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 440.0, 392.0]  # C major pent-ish
        step = sr // 2  # beat every 0.5 s
        for beat in range(int(dur * 2)):
            f0 = notes[beat % len(notes)] * (2 if (beat // 8) % 2 else 1)
            t = np.arange(0, int(sr * 0.45)) / sr
            env = np.exp(-t * 6) * 0.5
            tone = (np.sin(2 * np.pi * f0 * t) + 0.4 * np.sin(2 * np.pi * f0 * 2 * t)) * env
            s = beat * step
            end = min(n, s + len(tone)); buf[s:end] += tone[:end - s]
            # soft bass root every 8 beats
            if beat % 8 == 0:
                tb = np.arange(0, int(sr * 1.8)) / sr
                bass = np.sin(2 * np.pi * 130.8 * tb) * np.exp(-tb * 1.6) * 0.35
                e2 = min(n, s + len(bass)); buf[s:e2] += bass[:e2 - s]
        buf = np.clip(buf, -0.9, 0.9)
        out = os.path.join(BASE, "music.wav")
        with wave.open(out, "wb") as wf:
            wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(sr)
            wf.writeframes(struct.pack("<" + "h" * n, *[int(x * 32767) for x in buf]))
        print("music", out)
        return out
    except Exception as e:
        print("music skipped:", e); return None

SLIDES_DATA = [
 ("temple_hero", "TEMPLATE GALLERY", (230, 126, 34), "APKE BUSINESS KE LIYE WEBSITE", "20 Live Demos taiyaar hain — pehle dekho, phir pasand karo", "Photo: Rahulsinghxl, CC BY-SA 4.0, Wikimedia Commons"),
 ("restaurant", "RESTAURANT", (220, 70, 40), "Restaurant & Dhaba", "QR Menu · Table Order · GST Bill"),
 ("gym", "FITNESS", (190, 220, 30), "Gym & Fitness", "Plans · BMI Calculator · Free Trial"),
 ("salon", "SALON & SPA", (209, 91, 122), "Salon & Spa", "Price List · Slot Booking"),
 ("fashion", "FASHION SHOP", (228, 83, 47), "Kapdon Ki Dukaan", "Online Shop · Cart · Cash on Delivery"),
 ("bakery", "BAKERY", (196, 106, 27), "Bakery & Cake Shop", "Fresh Menu · Cake Order WhatsApp Par"),
 ("jewellery", "JEWELLERY", (201, 164, 92), "Jewellery Showroom", "Gold Rate Calculator · BIS Hallmark"),
 ("wedding", "WEDDING", (194, 112, 138), "Wedding Planner", "Packages · Date WhatsApp Par Check Karo"),
 ("clinic", "CLINIC", (14, 159, 138), "Clinic & Doctor", "Token Booking · Fees · OPD Timings"),
 ("mandir", "MANDIR • TEMPLE", (232, 125, 30), "Mandir / Temple", "Live Aarti Status · Darshan · Daan", "Photo: Rangan Datta Wiki, CC BY-SA 4.0, Wikimedia Commons"),
]
if __name__ == "__main__":
    download()
    for i, row in enumerate(SLIDES_DATA, 1):
        slide(i, row[0], row[1], row[2], row[3], row[4], row[5] if len(row) > 5 else "")
    outro()
    music()
    print("slides done:", len(SLIDES_DATA) + 1)
