"""
Generate 1200x630 Open Graph social preview banner (assets/og-preview.png)
for WhatsApp, Facebook, and Twitter/X link previews of:
  Vana Rakshaka: Legacy of Kavantissa (3D Sri Lankan Wildlife Patrol Game)
"""

import math
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1200, 630
OUT_PATH = Path(__file__).resolve().parent.parent / "assets" / "og-preview.png"
OUT_PATH.parent.mkdir(parents=True, exist_ok=True)


def load_font(candidates, size):
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def quad_curve(p0, p1, p2, steps=24):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1 - t
        x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0]
        y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
        pts.append((x, y))
    return pts


def draw_smooth_thick_curve(draw, pts, widths, fill):
    left_side = []
    right_side = []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        if i == 0:
            dx, dy = pts[1][0] - x, pts[1][1] - y
        elif i == n - 1:
            dx, dy = x - pts[i - 1][0], y - pts[i - 1][1]
        else:
            dx, dy = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
        length = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / length, dx / length
        w = widths[i]
        left_side.append((x + nx * w, y + ny * w))
        right_side.append((x - nx * w, y - ny * w))
    poly = left_side + list(reversed(right_side))
    draw.polygon(poly, fill=fill)


def draw_majestic_tusker(draw, cx, cy):
    sil = (7, 20, 12, 255)

    # Smooth sculpted Sri Lankan Tusker torso & arched back
    draw.ellipse([cx - 88, cy - 102, cx + 128, cy + 54], fill=sil)
    # Shoulder hump
    draw.ellipse([cx - 100, cy - 114, cx + 18, cy + 28], fill=sil)
    # Tall twin-domed Asian elephant head
    draw.ellipse([cx - 134, cy - 126, cx - 22, cy - 6], fill=sil)
    draw.ellipse([cx - 120, cy - 138, cx - 54, cy - 68], fill=sil)

    # Broad sculpted ear
    draw.ellipse([cx - 64, cy - 108, cx + 22, cy + 8], fill=(12, 32, 20, 255))
    draw.arc([cx - 64, cy - 108, cx + 22, cy + 8], start=-65, end=85, fill=(240, 192, 90, 145), width=3)

    # Four natural sturdy tapered legs (4-leg stance!)
    legs = [
        (cx - 72, cy + 10, cx - 78, cy + 138, 22, 18),  # Front near
        (cx - 28, cy + 15, cx - 22, cy + 136, 20, 16),  # Front far
        (cx + 42, cy + 12, cx + 38, cy + 138, 22, 18),  # Hind near
        (cx + 88, cy + 8, cx + 96, cy + 136, 23, 18),   # Hind far
    ]
    for x0, y0, x1, y1, w0, w1 in legs:
        pts = quad_curve((x0, y0), ((x0 + x1) * 0.5, (y0 + y1) * 0.5), (x1, y1), 10)
        ws = [w0 + (w1 - w0) * (i / 10) for i in range(11)]
        draw_smooth_thick_curve(draw, pts, ws, sil)

    # Graceful curved tail
    tail_pts = quad_curve((cx + 122, cy - 18), (cx + 148, cy + 18), (cx + 138, cy + 72), 14)
    tail_ws = [5.5 - 3.0 * (i / 14) for i in range(15)]
    draw_smooth_thick_curve(draw, tail_pts, tail_ws, sil)

    # Majestic sweeping trunk curved gently forward & up!
    trunk_pts = (
        quad_curve((cx - 114, cy - 52), (cx - 134, cy + 32), (cx - 178, cy + 36), 18)
        + quad_curve((cx - 178, cy + 36), (cx - 210, cy + 34), (cx - 208, cy - 8), 12)[1:]
    )
    n_t = len(trunk_pts)
    trunk_ws = [24 * (1 - 0.68 * (i / (n_t - 1))) for i in range(n_t)]
    draw_smooth_thick_curve(draw, trunk_pts, trunk_ws, sil)

    # Smooth Sweeping Creamy-Ivory Curved Tusks!
    tusk_pts_far = quad_curve((cx - 108, cy - 32), (cx - 172, cy - 4), (cx - 232, cy - 56), 22)
    tusk_ws_far = [11 * (1 - 0.92 * (i / 22)) for i in range(23)]
    draw_smooth_thick_curve(draw, tusk_pts_far, tusk_ws_far, (232, 214, 168, 240))

    tusk_pts_near = quad_curve((cx - 102, cy - 26), (cx - 166, cy + 4), (cx - 224, cy - 48), 22)
    tusk_ws_near = [12 * (1 - 0.92 * (i / 22)) for i in range(23)]
    draw_smooth_thick_curve(draw, tusk_pts_near, tusk_ws_near, (255, 246, 218, 255))


def main():
    img = Image.new("RGB", (W, H), (8, 24, 15))
    draw = ImageDraw.Draw(img, "RGBA")

    # 1. Golden-Hour Sri Lankan Sanctuary Sky Gradient
    for y in range(H):
        t = y / H
        if t < 0.56:
            k = t / 0.56
            r = int(12 + (162 - 12) * k)
            g = int(40 + (104 - 40) * k)
            b = int(32 + (44 - 32) * k)
        else:
            k = (t - 0.56) / 0.44
            r = int(162 * (1 - k) + 9 * k)
            g = int(104 * (1 - k) + 26 * k)
            b = int(44 * (1 - k) + 16 * k)
        draw.line([(0, y), (W, y)], fill=(r, g, b))

    # 2. Glowing Sunset Sun Halo behind Tusker
    sun_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sun_layer, "RGBA")
    sx, sy = 900, 295
    for rad, alpha in [(270, 40), (210, 62), (155, 98), (112, 168), (76, 242)]:
        sd.ellipse([sx - rad, sy - rad, sx + rad, sy + rad], fill=(255, 208, 96, alpha))
    sun_layer = sun_layer.filter(ImageFilter.GaussianBlur(14))
    img = Image.alpha_composite(img.convert("RGBA"), sun_layer)
    draw = ImageDraw.Draw(img, "RGBA")

    # 3. Smooth Distant Dry-Zone Hills & Wewa Reflection Strip
    hill_pts = [(0, 445)]
    for x in range(0, W + 16, 16):
        hy = 398 + math.sin(x * 0.0075) * 30 + math.cos(x * 0.017) * 12
        hill_pts.append((x, hy))
    hill_pts += [(W, H), (0, H)]
    draw.polygon(hill_pts, fill=(12, 34, 20, 238))

    # Wewa Water Mirror Strip
    draw.rectangle([0, 452, W, 514], fill=(18, 58, 62, 195))
    for i in range(13):
        wy = 458 + i * 4
        span = 175 - i * 9
        draw.line([(sx - span, wy), (sx + span, wy)], fill=(255, 224, 130, 145 - i * 9), width=2)

    # 4. Sculpted Smooth Tusker Kavantissa Silhouette
    draw_majestic_tusker(draw, 910, 346)

    # 5. Soft Foreground Jungle Canopy & Grass Horizon Silhouette
    foliage = [(0, H), (0, 522)]
    for x in range(0, W + 14, 14):
        fy = 544 - abs(math.sin(x * 0.021)) * 34 - abs(math.cos(x * 0.052)) * 16
        foliage.append((x, fy))
    foliage += [(W, 522), (W, H)]
    draw.polygon(foliage, fill=(5, 16, 10, 255))

    # 6. Ornamental Gold Double Border Frame
    draw.rectangle([24, 24, W - 24, H - 24], outline=(240, 192, 90, 225), width=5)
    draw.rectangle([38, 38, W - 38, H - 38], outline=(240, 192, 90, 95), width=2)

    # 7. Crisp Left-Side Hero Typography
    en_bold = [
        r"C:\Windows\Fonts\segoeuib.ttf",
        r"C:\Windows\Fonts\arialbd.ttf",
        r"C:\Windows\Fonts\calibrib.ttf",
    ]
    f_tag = load_font(en_bold, 21)
    f_title = load_font(en_bold, 66)
    f_sub = load_font(en_bold, 33)
    f_body = load_font(en_bold, 22)
    f_cta = load_font(en_bold, 25)

    draw.rounded_rectangle([72, 72, 520, 116], radius=22, fill=(18, 62, 36, 228), outline=(240, 192, 90, 200), width=2)
    draw.text((296, 94), "SRI LANKA 3D WILDLIFE PATROL GAME", font=f_tag, fill=(246, 206, 106, 255), anchor="mm")

    draw.text((74, 148), "VANA RAKSHAKA", font=f_title, fill=(255, 255, 255, 255))
    draw.text((74, 228), "LEGACY OF KAVANTISSA", font=f_sub, fill=(244, 198, 92, 255))
    draw.text((74, 290), "3D Sri Lankan Sanctuary · 4x4 Jeep · Wildlife Rescue", font=f_body, fill=(214, 238, 218, 245))

    bullets = [
        "4x4 DWC Patrol Jeep  |  TPV & FPV Camera",
        "Ali-Wedi Deterrent & Anti-Logging Rescue",
        "Save Kavantissa the Majestic Tusker",
    ]
    for i, b in enumerate(bullets):
        draw.text((88, 348 + i * 38), f"•  {b}", font=f_body, fill=(235, 246, 236, 238))

    draw.rounded_rectangle([72, 486, 492, 546], radius=30, fill=(44, 134, 76, 248), outline=(252, 212, 108, 255), width=3)
    draw.text((282, 516), "PLAY FREE ON MOBILE & PC", font=f_cta, fill=(255, 255, 255, 255), anchor="mm")

    img.convert("RGB").save(OUT_PATH, "PNG", optimize=True)
    print(f"Generated polished {OUT_PATH} ({W}x{H})")


if __name__ == "__main__":
    main()
