import os
import struct
import zlib
import math

def write_png(filename, width, height, rgba_buffer):
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

    raw = bytearray()
    for y in range(height):
        raw.append(0) # filter type 0 (None)
        row_offset = y * width * 4
        raw.extend(rgba_buffer[row_offset:row_offset + width * 4])

    ihdr = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), 9)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', idat) + chunk(b'IEND', b'')
    with open(filename, 'wb') as f:
        f.write(png)

class Canvas:
    def __init__(self, width, height, bg_color=(0, 0, 0, 0)):
        self.width = width
        self.height = height
        self.buf = bytearray(bg_color * (width * height))

    def set_pixel(self, x, y, color):
        if 0 <= x < self.width and 0 <= y < self.height:
            offset = (y * self.width + x) * 4
            sr, sg, sb, sa = color
            if sa == 255:
                self.buf[offset] = sr
                self.buf[offset+1] = sg
                self.buf[offset+2] = sb
                self.buf[offset+3] = 255
            elif sa > 0:
                dr = self.buf[offset]
                dg = self.buf[offset+1]
                db = self.buf[offset+2]
                da = self.buf[offset+3]
                alpha = sa / 255.0
                out_a = alpha + (da / 255.0) * (1.0 - alpha)
                if out_a > 0:
                    out_r = int((sr * alpha + dr * (da / 255.0) * (1.0 - alpha)) / out_a)
                    out_g = int((sg * alpha + dg * (da / 255.0) * (1.0 - alpha)) / out_a)
                    out_b = int((sb * alpha + db * (da / 255.0) * (1.0 - alpha)) / out_a)
                    self.buf[offset] = min(255, max(0, out_r))
                    self.buf[offset+1] = min(255, max(0, out_g))
                    self.buf[offset+2] = min(255, max(0, out_b))
                    self.buf[offset+3] = min(255, max(0, int(out_a * 255)))

    def fill_rect(self, x0, y0, w, h, color):
        x1 = max(0, min(self.width, x0 + w))
        y1 = max(0, min(self.height, y0 + h))
        x0 = max(0, min(self.width, x0))
        y0 = max(0, min(self.height, y0))
        for y in range(y0, y1):
            for x in range(x0, x1):
                self.set_pixel(x, y, color)

    def fill_rounded_rect(self, x0, y0, w, h, r, color):
        x1 = x0 + w
        y1 = y0 + h
        for y in range(max(0, y0), min(self.height, y1)):
            for x in range(max(0, x0), min(self.width, x1)):
                # check corners
                dx = 0
                dy = 0
                if x < x0 + r and y < y0 + r:
                    dx = x - (x0 + r)
                    dy = y - (y0 + r)
                elif x >= x1 - r and y < y0 + r:
                    dx = x - (x1 - r - 1)
                    dy = y - (y0 + r)
                elif x < x0 + r and y >= y1 - r:
                    dx = x - (x0 + r)
                    dy = y - (y1 - r - 1)
                elif x >= x1 - r and y >= y1 - r:
                    dx = x - (x1 - r - 1)
                    dy = y - (y1 - r - 1)
                
                dist_sq = dx*dx + dy*dy
                if dx == 0 and dy == 0:
                    self.set_pixel(x, y, color)
                elif dist_sq <= (r - 0.5) ** 2:
                    self.set_pixel(x, y, color)
                elif dist_sq <= (r + 0.5) ** 2:
                    dist = math.sqrt(dist_sq)
                    alpha_factor = max(0.0, min(1.0, (r + 0.5 - dist)))
                    c = (color[0], color[1], color[2], int(color[3] * alpha_factor))
                    self.set_pixel(x, y, c)

    def stroke_rounded_rect(self, x0, y0, w, h, r, stroke_w, color):
        # Outer - inner
        inner_r = max(0, r - stroke_w)
        for y in range(max(0, y0), min(self.height, y0 + h)):
            for x in range(max(0, x0), min(self.width, x0 + w)):
                # Check outer
                dx = 0
                dy = 0
                if x < x0 + r and y < y0 + r:
                    dx = x - (x0 + r)
                    dy = y - (y0 + r)
                elif x >= x0 + w - r and y < y0 + r:
                    dx = x - (x0 + w - r - 1)
                    dy = y - (y0 + r)
                elif x < x0 + r and y >= y0 + h - r:
                    dx = x - (x0 + r)
                    dy = y - (y0 + h - r - 1)
                elif x >= x0 + w - r and y >= y0 + h - r:
                    dx = x - (x0 + w - r - 1)
                    dy = y - (y0 + h - r - 1)
                dist_outer = math.sqrt(dx*dx + dy*dy) if (dx or dy) else 0

                # Check inner
                in_x0 = x0 + stroke_w
                in_y0 = y0 + stroke_w
                in_w = w - 2 * stroke_w
                in_h = h - 2 * stroke_w
                is_inside = (in_x0 <= x < in_x0 + in_w) and (in_y0 <= y < in_y0 + in_h)
                if is_inside and inner_r > 0:
                    idx = 0
                    idy = 0
                    if x < in_x0 + inner_r and y < in_y0 + inner_r:
                        idx = x - (in_x0 + inner_r)
                        idy = y - (in_y0 + inner_r)
                    elif x >= in_x0 + in_w - inner_r and y < in_y0 + inner_r:
                        idx = x - (in_x0 + in_w - inner_r - 1)
                        idy = y - (in_y0 + inner_r)
                    elif x < in_x0 + inner_r and y >= in_y0 + in_h - inner_r:
                        idx = x - (in_x0 + inner_r)
                        idy = y - (in_y0 + in_h - inner_r - 1)
                    elif x >= in_x0 + in_w - inner_r and y >= in_y0 + in_h - inner_r:
                        idx = x - (in_x0 + in_w - inner_r - 1)
                        idy = y - (in_y0 + in_h - inner_r - 1)
                    dist_inner = math.sqrt(idx*idx + idy*idy) if (idx or idy) else 0
                    if dist_inner < inner_r:
                        continue # inner hole

                if dist_outer <= r:
                    self.set_pixel(x, y, color)

    def fill_circle(self, cx, cy, r, color):
        for y in range(max(0, int(cy - r - 1)), min(self.height, int(cy + r + 2))):
            for x in range(max(0, int(cx - r - 1)), min(self.width, int(cx + r + 2))):
                dist = math.sqrt((x - cx)**2 + (y - cy)**2)
                if dist <= r - 0.5:
                    self.set_pixel(x, y, color)
                elif dist <= r + 0.5:
                    alpha_factor = max(0.0, min(1.0, r + 0.5 - dist))
                    c = (color[0], color[1], color[2], int(color[3] * alpha_factor))
                    self.set_pixel(x, y, c)

# Nishan palette constants
NAVY = (15, 26, 54, 255)       # #0F1A36
ALABASTER = (248, 246, 241, 255) # #F8F6F1
CARD_BG = (253, 252, 249, 255) # #FDFCF9
AMBER = (217, 155, 0, 255)     # #D99B00
AMBER_BG = (245, 233, 192, 255) # #F5E9C0
SLATE = (197, 204, 217, 255)   # #C5CCD9
TEXT_MUTED = (74, 85, 104, 255)# #4A5568
RED_ACCENT = (180, 62, 47, 255)# #B43E2F

def draw_document_emblem(canvas, cx, cy, scale=1.0, show_brackets=True):
    # Base dimensions at scale 1.0
    pw = int(540 * scale)
    ph = int(680 * scale)
    px = cx - pw // 2
    py = cy - ph // 2
    r = int(24 * scale)

    # Document drop card / border
    canvas.fill_rounded_rect(px, py, pw, ph, r, ALABASTER)
    canvas.stroke_rounded_rect(px, py, pw, ph, r, max(2, int(3 * scale)), SLATE)

    # Header bar
    canvas.fill_rounded_rect(px + int(48 * scale), py + int(56 * scale), int(220 * scale), int(28 * scale), int(6 * scale), NAVY)
    canvas.fill_rounded_rect(px + int(48 * scale), py + int(96 * scale), int(140 * scale), int(16 * scale), int(4 * scale), TEXT_MUTED)

    # Horizontal divider
    canvas.fill_rect(px + int(48 * scale), py + int(136 * scale), pw - int(96 * scale), max(1, int(3 * scale)), SLATE)

    # Row 1 (Normal)
    canvas.fill_rounded_rect(px + int(48 * scale), py + int(168 * scale), int(180 * scale), int(18 * scale), int(4 * scale), SLATE)
    canvas.fill_rounded_rect(px + int(290 * scale), py + int(168 * scale), int(70 * scale), int(18 * scale), int(4 * scale), NAVY)
    canvas.fill_rounded_rect(px + int(390 * scale), py + int(168 * scale), int(100 * scale), int(18 * scale), int(4 * scale), TEXT_MUTED)

    # Row 2 (Normal)
    canvas.fill_rounded_rect(px + int(48 * scale), py + int(214 * scale), int(150 * scale), int(18 * scale), int(4 * scale), SLATE)
    canvas.fill_rounded_rect(px + int(290 * scale), py + int(214 * scale), int(80 * scale), int(18 * scale), int(4 * scale), NAVY)
    canvas.fill_rounded_rect(px + int(390 * scale), py + int(214 * scale), int(90 * scale), int(18 * scale), int(4 * scale), TEXT_MUTED)

    # Row 3 - EVIDENCE HIGHLIGHT BOX (The signature Nishaan feature)
    box_x = px + int(32 * scale)
    box_y = py + int(260 * scale)
    box_w = pw - int(64 * scale)
    box_h = int(120 * scale)
    box_r = int(12 * scale)
    canvas.fill_rounded_rect(box_x, box_y, box_w, box_h, box_r, AMBER_BG)
    canvas.stroke_rounded_rect(box_x, box_y, box_w, box_h, box_r, max(2, int(8 * scale)), AMBER)

    # Highlighted row content inside box
    canvas.fill_rounded_rect(box_x + int(20 * scale), box_y + int(32 * scale), int(190 * scale), int(26 * scale), int(6 * scale), NAVY)
    canvas.fill_rounded_rect(box_x + int(240 * scale), box_y + int(32 * scale), int(90 * scale), int(26 * scale), int(6 * scale), RED_ACCENT)
    canvas.fill_rounded_rect(box_x + int(350 * scale), box_y + int(36 * scale), int(100 * scale), int(18 * scale), int(4 * scale), TEXT_MUTED)
    # Secondary safe guidance subtitle inside box
    canvas.fill_rounded_rect(box_x + int(20 * scale), box_y + int(76 * scale), int(260 * scale), int(16 * scale), int(4 * scale), TEXT_MUTED)

    # Numbered Index Tag "1" on top-right corner of highlight box
    tag_r = int(22 * scale)
    tag_cx = box_x + box_w - int(12 * scale)
    tag_cy = box_y - int(2 * scale)
    canvas.fill_circle(tag_cx, tag_cy, tag_r, AMBER)
    # Number "1" inside tag
    t1_w = max(2, int(5 * scale))
    t1_h = int(22 * scale)
    canvas.fill_rect(tag_cx - t1_w // 2, tag_cy - t1_h // 2, t1_w, t1_h, NAVY)
    canvas.fill_rect(tag_cx - int(7 * scale), tag_cy - t1_h // 2, int(7 * scale), t1_w, NAVY)
    canvas.fill_rect(tag_cx - int(8 * scale), tag_cy + t1_h // 2 - t1_w, int(16 * scale), t1_w, NAVY)

    # Row 4 (Normal)
    canvas.fill_rounded_rect(px + int(48 * scale), py + int(410 * scale), int(170 * scale), int(18 * scale), int(4 * scale), SLATE)
    canvas.fill_rounded_rect(px + int(290 * scale), py + int(410 * scale), int(60 * scale), int(18 * scale), int(4 * scale), NAVY)
    canvas.fill_rounded_rect(px + int(390 * scale), py + int(410 * scale), int(95 * scale), int(18 * scale), int(4 * scale), TEXT_MUTED)

    # Row 5 (Normal)
    canvas.fill_rounded_rect(px + int(48 * scale), py + int(456 * scale), int(140 * scale), int(18 * scale), int(4 * scale), SLATE)
    canvas.fill_rounded_rect(px + int(290 * scale), py + int(456 * scale), int(75 * scale), int(18 * scale), int(4 * scale), NAVY)
    canvas.fill_rounded_rect(px + int(390 * scale), py + int(456 * scale), int(110 * scale), int(18 * scale), int(4 * scale), TEXT_MUTED)

    # Row 6 (Normal)
    canvas.fill_rounded_rect(px + int(48 * scale), py + int(502 * scale), int(160 * scale), int(18 * scale), int(4 * scale), SLATE)
    canvas.fill_rounded_rect(px + int(290 * scale), py + int(502 * scale), int(70 * scale), int(18 * scale), int(4 * scale), NAVY)
    canvas.fill_rounded_rect(px + int(390 * scale), py + int(502 * scale), int(85 * scale), int(18 * scale), int(4 * scale), TEXT_MUTED)

    # Footer note on document
    canvas.fill_rounded_rect(px + int(48 * scale), py + int(580 * scale), int(280 * scale), int(14 * scale), int(3 * scale), SLATE)

    if show_brackets:
        # Camera / viewfinder corner brackets in Amber
        blen = int(54 * scale)
        bthick = max(3, int(8 * scale))
        pad = int(24 * scale)
        bx0 = px - pad
        by0 = py - pad
        bx1 = px + pw + pad
        by1 = py + ph + pad

        # Top-Left
        canvas.fill_rect(bx0, by0, blen, bthick, AMBER)
        canvas.fill_rect(bx0, by0, bthick, blen, AMBER)
        # Top-Right
        canvas.fill_rect(bx1 - blen, by0, blen, bthick, AMBER)
        canvas.fill_rect(bx1 - bthick, by0, bthick, blen, AMBER)
        # Bottom-Left
        canvas.fill_rect(bx0, by1 - bthick, blen, bthick, AMBER)
        canvas.fill_rect(bx0, by1 - blen, bthick, blen, AMBER)
        # Bottom-Right
        canvas.fill_rect(bx1 - blen, by1 - bthick, blen, bthick, AMBER)
        canvas.fill_rect(bx1 - bthick, by1 - blen, bthick, blen, AMBER)

def generate_all():
    assets_dir = '/Users/pramikaranjith/nishaan/Nishaan/assets'
    os.makedirs(assets_dir, exist_ok=True)

    print("Generating assets/icon.png (1024x1024)...")
    icon = Canvas(1024, 1024, NAVY)
    draw_document_emblem(icon, 512, 512, scale=1.1, show_brackets=True)
    write_png(os.path.join(assets_dir, 'icon.png'), 1024, 1024, icon.buf)

    print("Generating assets/adaptive-icon.png (1024x1024)...")
    # Android adaptive icon foreground.
    # Must fit comfortably inside 66% safe circle (radius 330 around 512,512).
    # scale 0.8 keeps the total height within ~544px, easily inside the 660px safe circle.
    adaptive = Canvas(1024, 1024, (0, 0, 0, 0))
    # Background card plate in Deep Midnight Navy for high contrast against #F8F6F1 background
    plate_w = 640
    plate_h = 640
    adaptive.fill_rounded_rect(512 - plate_w//2, 512 - plate_h//2, plate_w, plate_h, 80, NAVY)
    draw_document_emblem(adaptive, 512, 512, scale=0.75, show_brackets=False)
    write_png(os.path.join(assets_dir, 'adaptive-icon.png'), 1024, 1024, adaptive.buf)

    print("Generating assets/splash-icon.png & assets/splash.png (1024x1024)...")
    splash = Canvas(1024, 1024, (0, 0, 0, 0))
    draw_document_emblem(splash, 512, 512, scale=0.85, show_brackets=True)
    write_png(os.path.join(assets_dir, 'splash-icon.png'), 1024, 1024, splash.buf)
    write_png(os.path.join(assets_dir, 'splash.png'), 1024, 1024, splash.buf)

    print("Generating assets/favicon.png (48x48)...")
    fav = Canvas(48, 48, NAVY)
    # Minimalist high-contrast Nishan mark
    # Alabaster card
    fav.fill_rounded_rect(8, 6, 32, 36, 4, ALABASTER)
    # Highlight bar
    fav.fill_rounded_rect(10, 18, 28, 12, 2, AMBER_BG)
    fav.stroke_rounded_rect(10, 18, 28, 12, 2, 2, AMBER)
    fav.fill_rect(13, 23, 14, 2, NAVY)
    fav.fill_rect(29, 23, 6, 2, RED_ACCENT)
    # Tag
    fav.fill_circle(36, 18, 4, AMBER)
    # Viewfinder brackets
    fav.fill_rect(4, 4, 8, 2, AMBER)
    fav.fill_rect(4, 4, 2, 8, AMBER)
    fav.fill_rect(36, 4, 8, 2, AMBER)
    fav.fill_rect(42, 4, 2, 8, AMBER)
    fav.fill_rect(4, 42, 8, 2, AMBER)
    fav.fill_rect(4, 36, 2, 8, AMBER)
    fav.fill_rect(36, 42, 8, 2, AMBER)
    fav.fill_rect(42, 36, 2, 8, AMBER)
    write_png(os.path.join(assets_dir, 'favicon.png'), 48, 48, fav.buf)

    print("Assets generated successfully!")

if __name__ == '__main__':
    generate_all()
