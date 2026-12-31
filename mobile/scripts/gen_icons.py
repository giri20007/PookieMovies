import math
import os
import struct
import zlib


def read_png_rgba(path):
    with open(path, "rb") as f:
        if f.read(8) != b"\x89PNG\r\n\x1a\n":
            raise ValueError("Not a PNG file")
        idat = bytearray()
        w = h = bd = ct = 0
        while True:
            hdr = f.read(8)
            if not hdr:
                break
            ln, ctype = struct.unpack(">I4s", hdr)
            data = f.read(ln)
            f.read(4)
            if ctype == b"IHDR":
                w, h, bd, ct, _, _, inter = struct.unpack(">IIBBBBB", data)
                if bd != 8 or ct != 6 or inter != 0:
                    raise ValueError(f"Unsupported PNG format: bd={bd} ct={ct} inter={inter}")
            elif ctype == b"IDAT":
                idat.extend(data)
            elif ctype == b"IEND":
                break
    raw = zlib.decompress(bytes(idat))
    bpp = 4
    stride = w * bpp
    out = bytearray(h * stride)

    def paeth(a, b, c):
        p = a + b - c
        pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
        if pa <= pb and pa <= pc:
            return a
        return b if pb <= pc else c

    pos = 0
    for y in range(h):
        ftype = raw[pos]
        pos += 1
        row_off = y * stride
        prev_off = (y - 1) * stride
        for x in range(stride):
            val = raw[pos]
            pos += 1
            a = out[row_off + x - bpp] if x >= bpp else 0
            b = out[prev_off + x] if y > 0 else 0
            c = out[prev_off + x - bpp] if (y > 0 and x >= bpp) else 0
            if ftype == 0:
                out[row_off + x] = val
            elif ftype == 1:
                out[row_off + x] = (val + a) & 0xFF
            elif ftype == 2:
                out[row_off + x] = (val + b) & 0xFF
            elif ftype == 3:
                out[row_off + x] = (val + ((a + b) >> 1)) & 0xFF
            elif ftype == 4:
                out[row_off + x] = (val + paeth(a, b, c)) & 0xFF
    return w, h, out


def write_png_rgba(path, w, h, buf):
    os.makedirs(os.path.dirname(path), exist_ok=True)

    def chunk(ctype, data):
        crc = zlib.crc32(ctype + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + ctype + data + struct.pack(">I", crc)

    raw = bytearray()
    stride = w * 4
    for y in range(h):
        raw.append(0)
        raw.extend(buf[y * stride : (y + 1) * stride])
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(data)


def resize_box(src, sw, sh, dw, dh):
    dst = bytearray(dw * dh * 4)
    sx_ratio = sw / dw
    sy_ratio = sh / dh
    for y in range(dh):
        y0 = y * sy_ratio
        y1 = (y + 1) * sy_ratio
        iy0 = int(y0)
        iy1 = min(sh, int(math.ceil(y1)))
        for x in range(dw):
            x0 = x * sx_ratio
            x1 = (x + 1) * sx_ratio
            ix0 = int(x0)
            ix1 = min(sw, int(math.ceil(x1)))
            r = g = b = a = wsum = 0.0
            for sy in range(iy0, iy1):
                wy = min(sy + 1.0, y1) - max(sy, y0)
                row = sy * sw * 4
                for sx in range(ix0, ix1):
                    wx = min(sx + 1.0, x1) - max(sx, x0)
                    wt = wx * wy
                    idx = row + sx * 4
                    r += src[idx] * wt
                    g += src[idx + 1] * wt
                    b += src[idx + 2] * wt
                    a += src[idx + 3] * wt
                    wsum += wt
            di = (y * dw + x) * 4
            dst[di] = int(r / wsum + 0.5)
            dst[di + 1] = int(g / wsum + 0.5)
            dst[di + 2] = int(b / wsum + 0.5)
            dst[di + 3] = int(a / wsum + 0.5)
    return dst


def round_mask(buf, w, h):
    out = bytearray(buf)
    cx, cy, rad = (w - 1) / 2.0, (h - 1) / 2.0, w / 2.0
    for y in range(h):
        for x in range(w):
            dist = math.hypot(x - cx, y - cy)
            if dist > rad + 0.5:
                out[(y * w + x) * 4 + 3] = 0
            elif dist > rad - 0.5:
                alpha = max(0.0, min(1.0, rad + 0.5 - dist))
                idx = (y * w + x) * 4 + 3
                out[idx] = int(out[idx] * alpha)
    return out


def pad_on_bg(src, sw, sh, cw, ch, bg, scale):
    out = bytearray(cw * ch * 4)
    pixel = bytes(bg)
    for i in range(cw * ch):
        out[i * 4 : i * 4 + 4] = pixel
    side = max(1, int(round(min(cw, ch) * scale)))
    small = resize_box(src, sw, sh, side, side)
    ox = (cw - side) // 2
    oy = (ch - side) // 2
    for y in range(side):
        di = ((oy + y) * cw + ox) * 4
        si = y * side * 4
        out[di : di + side * 4] = small[si : si + side * 4]
    return out


def main():
    sw, sh, src = read_png_rgba("public/pkm-logo.png")
    bg = (src[0], src[1], src[2], 255)
    bg_hex = f"#{bg[0]:02x}{bg[1]:02x}{bg[2]:02x}"
    print(f"Source: {sw}x{sh}, bg={bg_hex}")

    # Optimized PWA icons
    write_png_rgba("public/icon-192.png", 192, 192, resize_box(src, sw, sh, 192, 192))
    write_png_rgba("public/icon-512.png", 512, 512, resize_box(src, sw, sh, 512, 512))

    # Android mipmap launcher icons
    res_base = "mobile/android/app/src/main/res"
    densities = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    fg_densities = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}

    for density, sz in densities.items():
        icon = resize_box(src, sw, sh, sz, sz)
        write_png_rgba(f"{res_base}/mipmap-{density}/ic_launcher.png", sz, sz, icon)
        write_png_rgba(f"{res_base}/mipmap-{density}/ic_launcher_round.png", sz, sz, round_mask(icon, sz, sz))

    for density, sz in fg_densities.items():
        fg = pad_on_bg(src, sw, sh, sz, sz, bg=bg, scale=0.68)
        write_png_rgba(f"{res_base}/mipmap-{density}/ic_launcher_foreground.png", sz, sz, fg)

    # Splash screens
    for root, _, files in os.walk(res_base):
        if "splash.png" in files:
            p = os.path.join(root, "splash.png")
            with open(p, "rb") as f:
                hdr = f.read(24)
            ew, eh = struct.unpack(">II", hdr[16:24])
            canvas = pad_on_bg(src, sw, sh, ew, eh, bg=bg, scale=0.55)
            write_png_rgba(p, ew, eh, canvas)
            print(f"Splash updated: {p} ({ew}x{eh})")

    print("Done generating icons!")


if __name__ == "__main__":
    main()
