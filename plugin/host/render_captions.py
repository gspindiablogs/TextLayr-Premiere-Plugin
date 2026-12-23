#!/usr/bin/env python3
"""
TextLayr Studio — Styled Animated Caption Overlay Renderer
Renders word-by-word karaoke/animated captions onto a transparent RGBA QuickTime (.mov qtrle)
for direct layering on Adobe Premiere Pro video tracks (V2, V3, ...).
"""
import argparse
import json
import math
import os
import subprocess
import sys
import tempfile
import time
from PIL import Image, ImageDraw, ImageFilter, ImageFont


def find_font_file(family_name: str, fonts_root: str) -> str:
    clean = (family_name or "Inter").lower().replace(" ", "").replace("-", "").replace("_", "")
    search_dirs = [
        os.path.join(fonts_root, "typemax"),
        os.path.join(fonts_root, "txtfx"),
        os.path.join(fonts_root, "marathi"),
        os.path.join(fonts_root, "dfonts"),
        fonts_root,
        r"C:\Windows\Fonts",
    ]
    candidates = []
    for d in search_dirs:
        if not os.path.isdir(d):
            continue
        for fname in os.listdir(d):
            if not fname.lower().endswith((".ttf", ".otf")):
                continue
            norm = os.path.splitext(fname)[0].lower().replace(" ", "").replace("-", "").replace("_", "")
            if clean in norm:
                score = 2 if "bold" in norm else 1
                candidates.append((score, os.path.join(d, fname)))
    if candidates:
        candidates.sort(key=lambda x: (-x[0], len(x[1])))
        return candidates[0][1]

    # Fallback to Inter-Bold or Arial
    for fallback in [
        os.path.join(fonts_root, "Inter-Bold.ttf"),
        os.path.join(fonts_root, "marathi", "NotoSansDevanagari-Bold.ttf"),
        r"C:\Windows\Fonts\arialbd.ttf",
        r"C:\Windows\Fonts\arial.ttf",
    ]:
        if os.path.isfile(fallback):
            return fallback
    return ""


def rgba_tuple(obj, default=(255, 255, 255, 255)):
    if not isinstance(obj, dict):
        return default
    return (
        int(obj.get("r", default[0])),
        int(obj.get("g", default[1])),
        int(obj.get("b", default[2])),
        int(obj.get("a", default[3])),
    )


def build_chunks(word_items, wpp: int):
    wpp = max(1, min(8, int(wpp or 3)))
    chunks = []
    for i in range(0, len(word_items), wpp):
        group = word_items[i:i + wpp]
        if not group:
            continue
        chunks.append({
            "start": float(group[0]["start"]),
            "end": float(group[-1]["end"]),
            "words": group,
        })
    return chunks


def has_devanagari(text: str) -> bool:
    return any("\u0900" <= ch <= "\u097F" for ch in str(text))


def find_devanagari_font(family_name: str, fonts_root: str) -> str:
    marathi_dir = os.path.join(fonts_root, "marathi")
    if os.path.isdir(marathi_dir):
        clean = (family_name or "").lower().replace(" ", "").replace("-", "").replace("_", "")
        for fname in os.listdir(marathi_dir):
            if fname.lower().endswith((".ttf", ".otf")):
                norm = os.path.splitext(fname)[0].lower().replace(" ", "").replace("-", "").replace("_", "")
                if clean and clean in norm:
                    return os.path.join(marathi_dir, fname)
        for pref in ["BakbakOne-Bold.ttf", "Baloo2-Bold.ttf", "NotoSansDevanagari-Bold.ttf", "Poppins-Bold.ttf"]:
            p = os.path.join(marathi_dir, pref)
            if os.path.isfile(p):
                return p
    return find_font_file("NotoSansDevanagari", fonts_root)


def render_caption_frame(w, h, chunk, active_word_idx, anim_progress, profile, main_font, mix_font, devanagari_font, bg_font, bg_word_cfg):
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    style = profile.get("style", {})
    font_cfg = style.get("font", {})
    text_cfg = style.get("text", {})
    box_cfg = style.get("box", {})
    layout_cfg = style.get("layout", {})
    hl_cfg = style.get("highlight", {})
    motion_cfg = style.get("motion", {})

    uppercase = bool(font_cfg.get("uppercase", False))
    pos_pct = float(layout_cfg.get("position_pct", 72.0))
    center_y = int(h * (pos_pct / 100.0))

    # Entrance animation scale/offset
    motion_name = motion_cfg.get("popup", "pop")
    scale_mult = 1.0
    offset_y = 0
    alpha_mult = 1.0
    if anim_progress < 1.0:
        t = max(0.0, min(1.0, anim_progress))
        ease = 1.0 - pow(1.0 - t, 3)
        if motion_name in ("pop", "slam", "stagger-bounce", "3d-extrude"):
            scale_mult = 0.78 + 0.22 * ease
        elif motion_name in ("slide", "at-drop"):
            offset_y = int((1.0 - ease) * 28)
        elif motion_name in ("fade", "at-blur"):
            alpha_mult = ease

    words = chunk["words"]
    multi_colors = text_cfg.get("multi_colors") or []
    hl_color = rgba_tuple(text_cfg.get("highlight"), (255, 208, 0, 255))
    dim_color = rgba_tuple(text_cfg.get("dim"), (255, 255, 255, 255))
    outline_cfg = text_cfg.get("outline", {})
    stroke_w = max(2, int(h * 0.004)) if outline_cfg.get("enabled", True) else 0
    stroke_col = rgba_tuple(outline_cfg.get("color"), (0, 0, 0, 255))

    # Measure words
    space_w = int(main_font.size * 0.34)
    measured = []
    total_w = 0
    max_h = 0
    for idx, wi in enumerate(words):
        raw_w = wi["word"]
        is_deva = has_devanagari(raw_w)
        txt = raw_w if (is_deva or not uppercase) else raw_w.upper()
        if is_deva and devanagari_font is not None:
            fnt = devanagari_font
        elif idx == active_word_idx and mix_font is not None:
            fnt = mix_font
        else:
            fnt = main_font
        bbox = draw.textbbox((0, 0), txt, font=fnt, stroke_width=stroke_w)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        measured.append((txt, fnt, tw, th))
        total_w += tw + (space_w if idx < len(words) - 1 else 0)
        if th > max_h:
            max_h = th

    # Wrap into 2 lines if wider than 88% of frame
    lines = []
    if total_w > int(w * 0.88) and len(measured) > 1:
        mid = len(measured) // 2
        lines = [measured[:mid], measured[mid:]]
    else:
        lines = [measured]

    line_gap = int(main_font.size * 0.28)
    block_h = len(lines) * max_h + (len(lines) - 1) * line_gap
    start_y = center_y - block_h // 2 + offset_y

    # Optional background word behind caption
    if bg_word_cfg and bg_word_cfg.get("text"):
        bg_txt = bg_word_cfg["text"].upper()
        bb = draw.textbbox((0, 0), bg_txt, font=bg_font)
        bw, bh = bb[2] - bb[0], bb[3] - bb[1]
        bx = (w - bw) // 2
        by = center_y - bh // 2
        bg_col_hex = bg_word_cfg.get("color", "#ff1e2d").lstrip("#")
        br = int(bg_col_hex[0:2], 16)
        bg = int(bg_col_hex[2:4], 16)
        bb_c = int(bg_col_hex[4:6], 16)
        if bg_word_cfg.get("style") == "solid":
            draw.text((bx, by), bg_txt, font=bg_font, fill=(br, bg, bb_c, 210))
        else:
            draw.text((bx, by), bg_txt, font=bg_font, fill=(0, 0, 0, 0), stroke_width=3, stroke_fill=(br, bg, bb_c, 220))

    # Optional background box
    box_opacity = float(box_cfg.get("opacity", 0.0))
    if box_opacity > 0.05:
        max_lw = max(sum(item[2] for item in ln) + space_w * max(0, len(ln) - 1) for ln in lines)
        pad_x = int(main_font.size * 0.45)
        pad_y = int(main_font.size * 0.28)
        bc = rgba_tuple(box_cfg.get("color"), (16, 16, 22, 255))
        box_fill = (bc[0], bc[1], bc[2], int(255 * box_opacity * alpha_mult))
        rx = int(main_font.size * 0.25) if box_cfg.get("rounded", True) else 0
        draw.rounded_rectangle(
            [(w - max_lw) // 2 - pad_x, start_y - pad_y, (w + max_lw) // 2 + pad_x, start_y + block_h + pad_y],
            radius=rx,
            fill=box_fill,
        )

    pill_cfg = hl_cfg.get("pill", {})
    pill_on = bool(pill_cfg.get("enabled", False))
    pill_col = rgba_tuple(pill_cfg.get("color"), (255, 209, 102, 255))

    word_global_idx = 0
    cur_y = start_y
    for ln in lines:
        lw = sum(item[2] for item in ln) + space_w * max(0, len(ln) - 1)
        cur_x = (w - lw) // 2
        for txt, fnt, tw, th in ln:
            is_act = (word_global_idx == active_word_idx)
            if multi_colors:
                mc_hex = multi_colors[word_global_idx % len(multi_colors)].lstrip("#")
                fill_col = (int(mc_hex[0:2], 16), int(mc_hex[2:4], 16), int(mc_hex[4:6], 16), int(255 * alpha_mult))
            elif is_act:
                fill_col = (hl_color[0], hl_color[1], hl_color[2], int(hl_color[3] * alpha_mult))
            else:
                fill_col = (dim_color[0], dim_color[1], dim_color[2], int(dim_color[3] * alpha_mult))

            if is_act and pill_on:
                px = int(main_font.size * 0.18)
                py = int(main_font.size * 0.10)
                draw.rounded_rectangle(
                    [cur_x - px, cur_y - py, cur_x + tw + px, cur_y + max_h + py],
                    radius=4 if pill_cfg.get("sharp") else 12,
                    fill=(pill_col[0], pill_col[1], pill_col[2], int(pill_col[3] * alpha_mult)),
                )

            # Drop shadow
            draw.text((cur_x + 3, cur_y + 4), txt, font=fnt, fill=(0, 0, 0, int(190 * alpha_mult)))
            # Main text with stroke
            draw.text(
                (cur_x, cur_y),
                txt,
                font=fnt,
                fill=fill_col,
                stroke_width=stroke_w if not (is_act and pill_on) else 0,
                stroke_fill=(stroke_col[0], stroke_col[1], stroke_col[2], int(stroke_col[3] * alpha_mult)),
            )
            cur_x += tw + space_w
            word_global_idx += 1
        cur_y += max_h + line_gap

    if abs(scale_mult - 1.0) > 0.01:
        nw, nh = int(w * scale_mult), int(h * scale_mult)
        scaled = img.resize((nw, nh), Image.BILINEAR)
        canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        canvas.paste(scaled, ((w - nw) // 2, (h - nh) // 2))
        return canvas
    return img


def _ass_time(sec: float) -> str:
    cs = max(0, int(round(float(sec) * 100)))
    h = cs // 360000
    m = (cs % 360000) // 6000
    s = (cs % 6000) // 100
    c = cs % 100
    return f"{h}:{m:02d}:{s:02d}.{c:02d}"


def _ass_bgr(rgba) -> str:
    return f"&H{int(rgba[2]):02X}{int(rgba[1]):02X}{int(rgba[0]):02X}&"


def _ass_abgr(rgba) -> str:
    inv_a = max(0, min(255, 255 - int(rgba[3])))
    return f"&H{inv_a:02X}{int(rgba[2]):02X}{int(rgba[1]):02X}{int(rgba[0]):02X}"


def _font_family_from_path(font_path: str, fallback: str = "Arial") -> str:
    if not font_path or not os.path.isfile(font_path):
        return fallback
    try:
        name = ImageFont.truetype(font_path, 40).getname()[0]
        return name or fallback
    except Exception:
        return fallback


def _escape_ass_text(t: str) -> str:
    return (t or "").replace("\\", "\\\\").replace("{", "\\{").replace("}", "\\}")


def _render_overlay_libass(
    chunks,
    profile,
    width: int,
    height: int,
    fps: int,
    fonts_dir: str,
    out_mov: str,
):
    """Render captions via FFmpeg libass (HarfBuzz + FriBidi) for unbroken Devanagari shaping & CFR sync."""
    import shutil
    style = profile.get("style", {})
    font_cfg = style.get("font", {})
    text_cfg = style.get("text", {})
    box_cfg = style.get("box", {})
    layout_cfg = style.get("layout", {})
    hl_cfg = style.get("highlight", {})

    font_size = max(32, int(height * (float(font_cfg.get("size_pct", 5.2)) / 100.0) * 1.15))
    uppercase = bool(font_cfg.get("uppercase", False))

    main_path = find_font_file(font_cfg.get("family", "Inter"), fonts_dir)
    mix_family = font_cfg.get("mix_family") or (
        font_cfg.get("per_word_fonts")[1]
        if isinstance(font_cfg.get("per_word_fonts"), list) and len(font_cfg.get("per_word_fonts")) > 1
        else None
    )
    mix_path = find_font_file(mix_family, fonts_dir) if mix_family else main_path
    deva_path = find_devanagari_font(font_cfg.get("family", "Noto Sans Devanagari"), fonts_dir)

    main_name = _font_family_from_path(main_path, "Arial")
    mix_name = _font_family_from_path(mix_path, main_name)
    deva_name = _font_family_from_path(deva_path, "Noto Sans Devanagari")

    hl_color = rgba_tuple(text_cfg.get("highlight"), (255, 209, 102, 255))
    dim_color = rgba_tuple(text_cfg.get("dim"), (255, 255, 255, 255))
    multi_colors = text_cfg.get("multi_colors") if isinstance(text_cfg.get("multi_colors"), list) else []
    outline_cfg = text_cfg.get("outline", {})
    outline_px = max(3, int(height * 0.0038)) if outline_cfg.get("enabled", True) else 0
    outline_col = rgba_tuple(outline_cfg.get("color"), (0, 0, 0, 255))
    glow_cfg = text_cfg.get("glow", {})
    glow_on = bool(glow_cfg.get("enabled"))
    glow_col = rgba_tuple(glow_cfg.get("color"), hl_color)
    glow_bgr = _ass_bgr(glow_col)
    glow_blur = "\\blur2" if glow_on else ""

    box_op = float(box_cfg.get("opacity", 0.0))
    border_style = 3 if box_op > 0.05 else 1
    bc = rgba_tuple(box_cfg.get("color"), (16, 16, 22, 255))
    back_col = _ass_abgr((bc[0], bc[1], bc[2], int(255 * box_op))) if border_style == 3 else "&H80000000"

    pos_pct = float(layout_cfg.get("position_pct", 72.0))
    margin_v = max(60, int(height * (1.0 - (pos_pct / 100.0))))
    margin_lr = max(48, int(width * 0.07))
    hl_scale = int(round(float(hl_cfg.get("scale", 1.12)) * 100))

    header = (
        "[Script Info]\n"
        "ScriptType: v4.00+\n"
        f"PlayResX: {width}\n"
        f"PlayResY: {height}\n"
        "WrapStyle: 0\n\n"
        "[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
        "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
        "Alignment, MarginL, MarginR, MarginV, Encoding\n"
        f"Style: Default,{main_name},{font_size},{_ass_abgr(dim_color)},{_ass_abgr(hl_color)},"
        f"{_ass_abgr(outline_col)},{back_col},-1,0,0,0,100,100,0,0,{border_style},{outline_px},3,"
        f"2,{margin_lr},{margin_lr},{margin_v},1\n\n"
        "[Events]\n"
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    )

    events = []
    durations = []
    fps_val = max(1, int(fps or 30))
    cur_frame = 0
    kinetic_cycle = bool(profile.get("kineticCycle") or style.get("kineticCycle"))
    # 5 alternating placements & entrance animations per slide when kineticCycle is enabled
    cycle_specs = [
        (0.50, 0.76, lambda x, y: f"\\move({x},{y+45},{x},{y},0,220)\\fad(110,0)"),
        (0.38, 0.65, lambda x, y: f"\\pos({x},{y})\\fscx85\\fscy85\\t(0,180,\\fscx100\\fscy100)\\fad(80,0)"),
        (0.62, 0.71, lambda x, y: f"\\move({x-55},{y},{x},{y},0,220)\\fad(100,0)"),
        (0.50, 0.56, lambda x, y: f"\\move({x},{y-40},{x},{y},0,200)\\frz-3\\t(0,220,\\frz0)"),
        (0.50, 0.80, lambda x, y: f"\\pos({x},{y})\\blur8\\t(0,220,\\blur0)\\fad(130,0)"),
    ]
    for c_idx, ch in enumerate(chunks):
        words = ch["words"]
        slide_tag = ""
        if kinetic_cycle:
            px, py, fn_tag = cycle_specs[c_idx % len(cycle_specs)]
            slide_tag = "{" + fn_tag(int(width * px), int(height * py)) + "}"
        for w_idx, wi in enumerate(words):
            s_t = max(0.0, float(wi["start"]))
            raw_end = min(float(wi["end"]), s_t + 1.4)  # Cap single-word freeze at 1.4s
            if w_idx + 1 < len(words):
                next_s = float(words[w_idx + 1]["start"])
                e_t = next_s if (next_s - raw_end) <= 0.45 else raw_end
            else:
                e_t = min(float(ch["end"]), s_t + 1.6)
            s_frame = int(round(s_t * fps_val))
            e_frame = int(round(e_t * fps_val))
            # Never push cur_frame past true e_frame (prevents timeline stretching!)
            if s_frame < cur_frame:
                s_frame = cur_frame
            if e_frame <= s_frame:
                continue
            if s_frame > cur_frame:
                events.append(("", "blank", "", (s_frame - cur_frame) / float(fps_val)))
                cur_frame = s_frame

            tokens = []
            glow_tokens = []
            for j, wj in enumerate(words):
                raw_w = wj["word"]
                is_deva = has_devanagari(raw_w)
                txt = raw_w if (is_deva or not uppercase) else raw_w.upper()
                f_name = deva_name if is_deva else (mix_name if j == w_idx else main_name)
                if multi_colors:
                    hx = multi_colors[j % len(multi_colors)].lstrip("#")
                    col_rgba = (int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16), 255)
                elif j == w_idx:
                    col_rgba = hl_color
                else:
                    col_rgba = dim_color
                sc = hl_scale if j == w_idx else 100
                esc_txt = _escape_ass_text(txt)
                tokens.append(f"{{\\fn{f_name}\\c{_ass_bgr(col_rgba)}\\fscx{sc}\\fscy{sc}{glow_blur}}}{esc_txt}")
                if glow_on:
                    glow_tokens.append(f"{{\\fn{f_name}\\1a&HFF&\\3c{glow_bgr}\\3a&H66&\\4a&HFF&\\bord12\\blur14\\fscx{sc}\\fscy{sc}}}{esc_txt}")

            events.append((slide_tag, " ".join(tokens), " ".join(glow_tokens) if glow_on else "", (e_frame - cur_frame) / float(fps_val)))
            cur_frame = e_frame

    max_end = cur_frame / float(fps_val)
    if not events or max_end <= 0:
        return None

    work_dir = tempfile.mkdtemp(prefix="tl_ass_")
    try:
        # Render only 1 frame per unique caption state at 1fps (10x-20x faster on long videos!)
        ass_lines = []
        render_indices = []
        frame_idx = 0
        for ev_slide, ev_text, ev_glow, dur in events:
            if ev_text == "blank":
                durations.append(("blank", dur))
            else:
                t0 = float(frame_idx)
                t1 = t0 + 1.0
                if ev_glow:
                    ass_lines.append(f"Dialogue: 0,{_ass_time(t0)},{_ass_time(t1)},Default,,0,0,0,,{ev_slide}{ev_glow}")
                ass_lines.append(f"Dialogue: 1,{_ass_time(t0)},{_ass_time(t1)},Default,,0,0,0,,{ev_slide}{ev_text}")
                durations.append((frame_idx + 1, dur))
                render_indices.append(frame_idx + 1)
                frame_idx += 1

        if frame_idx == 0:
            return None

        ass_path = os.path.join(work_dir, "captions.ass")
        with open(ass_path, "w", encoding="utf-8-sig") as f:
            f.write(header + "\n".join(ass_lines) + "\n")

        blank_png = os.path.join(work_dir, "blank.png")
        Image.new("RGBA", (width, height), (0, 0, 0, 0)).save(blank_png, compress_level=1)

        ass_esc = ass_path.replace("\\", "/").replace(":", "\\:")
        fdir_esc = (fonts_dir or "").replace("\\", "/").replace(":", "\\:")
        vf = f"ass='{ass_esc}':fontsdir='{fdir_esc}':alpha=1" if fonts_dir else f"ass='{ass_esc}':alpha=1"
        png_pattern = os.path.join(work_dir, "f_%06d.png")
        cmd_png = [
            "ffmpeg", "-y",
            "-f", "lavfi", "-i", f"color=c=black@0.0:s={width}x{height}:r=1:d={frame_idx},format=rgba",
            "-vf", vf,
            "-compression_level", "1",
            png_pattern,
        ]
        r1 = subprocess.run(cmd_png, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        if r1.returncode != 0:
            return None

        concat_lines = []
        for tag, dur in durations:
            fpath = blank_png if tag == "blank" else os.path.join(work_dir, f"f_{tag:06d}.png")
            concat_lines.append(f"file '{fpath.replace(chr(92), '/')}'")
            concat_lines.append(f"duration {dur:.6f}")
        concat_lines.append(f"file '{blank_png.replace(chr(92), '/')}'")
        concat_txt = os.path.join(work_dir, "concat.txt")
        with open(concat_txt, "w", encoding="utf-8") as cf:
            cf.write("\n".join(concat_lines))

        cmd_mov = [
            "ffmpeg", "-y",
            "-f", "concat", "-safe", "0", "-i", concat_txt,
            "-r", str(fps_val),
            "-fps_mode", "cfr",
            "-t", f"{max_end:.4f}",
            "-c:v", "qtrle",
            "-pix_fmt", "argb",
            out_mov,
        ]
        res_proc = subprocess.run(cmd_mov, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        if res_proc.returncode == 0 and os.path.exists(out_mov) and os.path.getsize(out_mov) > 512:
            return {"ok": True, "movPath": out_mov, "frames": frame_idx, "duration": max_end}
        return None
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)


def render_overlay(words_json_path, profile_json_path, width, height, fps, fonts_dir, bg_word_json):
    with open(words_json_path, "r", encoding="utf-8-sig") as f:
        stt_data = json.load(f)
    with open(profile_json_path, "r", encoding="utf-8-sig") as f:
        profile = json.load(f)

    bg_word_cfg = json.loads(bg_word_json) if bg_word_json else {}
    word_items = stt_data.get("wordItems") or []
    if not word_items:
        # Build wordItems from cues if needed
        for c in stt_data.get("cues", []):
            parts = c["text"].split()
            if parts:
                s = c["startMs"] / 1000.0
                e = c["endMs"] / 1000.0
                dur = max(0.2, (e - s) / len(parts))
                for idx, p in enumerate(parts):
                    word_items.append({"word": p, "start": s + idx * dur, "end": s + (idx + 1) * dur})

    if not word_items:
        return {"ok": False, "error": "No word timings available to render."}

    wpp = int(profile.get("grouping", {}).get("words_per_popup", 3))
    chunks = build_chunks(word_items, wpp)
    total_dur = max(1.0, chunks[-1]["end"] + 0.3)
    total_frames = int(math.ceil(total_dur * fps))

    font_cfg = profile.get("style", {}).get("font", {})
    size_pct = float(font_cfg.get("size_pct", 5.0))
    base_px = max(28, int(min(width, height) * (size_pct / 75.0)))

    main_font_path = find_font_file(font_cfg.get("family", "Inter"), fonts_dir)
    main_font = ImageFont.truetype(main_font_path, base_px) if main_font_path else ImageFont.load_default()

    mix_fam = font_cfg.get("mix_family", "")
    mix_font = None
    if mix_fam:
        mix_path = find_font_file(mix_fam, fonts_dir)
        if mix_path:
            mix_font = ImageFont.truetype(mix_path, int(base_px * 1.08))

    bg_fam = bg_word_cfg.get("font", "Bebas Neue") if bg_word_cfg else "Bebas Neue"
    bg_path = find_font_file(bg_fam, fonts_dir)
    bg_font = ImageFont.truetype(bg_path, int(base_px * 1.65)) if bg_path else main_font

    deva_path = find_devanagari_font(font_cfg.get("family", ""), fonts_dir)
    devanagari_font = ImageFont.truetype(deva_path, base_px) if deva_path else main_font

    out_dir = os.path.join(tempfile.gettempdir(), "TextLayr_Exports")
    os.makedirs(out_dir, exist_ok=True)
    out_mov = os.path.join(out_dir, f"textlayr_overlay_{int(time.time() * 1000)}.mov")

    # Use HarfBuzz-backed libass renderer first (prevents Devanagari matra breaking & ensures CFR sync)
    try:
        libass_res = _render_overlay_libass(chunks, profile, width, height, fps, fonts_dir, out_mov)
        if libass_res and libass_res.get("ok"):
            return libass_res
    except Exception:
        pass

    work_dir = tempfile.mkdtemp(prefix="tl_frames_")
    blank_path = os.path.join(work_dir, "blank.png")
    Image.new("RGBA", (width, height), (0, 0, 0, 0)).save(blank_path, compress_level=1)

    tasks = []
    cur_frame = 0
    frame_num = 0
    concat_lines = []
    fps_val = max(1, int(fps or 30))

    for c_idx, ch in enumerate(chunks):
        ch_start_frame = max(cur_frame, int(round(float(ch["start"]) * fps_val)))
        if ch_start_frame > cur_frame:
            gap = (ch_start_frame - cur_frame) / float(fps_val)
            concat_lines.append(f"file '{blank_path.replace(chr(92), '/')}'")
            concat_lines.append(f"duration {gap:.6f}")
            cur_frame = ch_start_frame

        words = ch["words"]
        for w_idx, wi in enumerate(words):
            w_end_target = float(words[w_idx + 1]["start"]) if w_idx + 1 < len(words) else float(ch["end"])
            w_end_frame = max(cur_frame + 1, int(round(w_end_target * fps_val)))
            dur = (w_end_frame - cur_frame) / float(fps_val)
            fpath = os.path.join(work_dir, f"f_{frame_num}.png")
            tasks.append((ch, w_idx, fpath))
            concat_lines.append(f"file '{fpath.replace(chr(92), '/')}'")
            concat_lines.append(f"duration {dur:.6f}")
            frame_num += 1
            cur_frame = w_end_frame

    cur_t = cur_frame / float(fps_val)

    from concurrent.futures import ThreadPoolExecutor
    def _render_one(args_tuple):
        ch_item, w_i, out_p = args_tuple
        img_out = render_caption_frame(
            width, height, ch_item, w_i, 1.0,
            profile, main_font, mix_font, devanagari_font, bg_font, bg_word_cfg
        )
        img_out.save(out_p, compress_level=1)

    with ThreadPoolExecutor(max_workers=min(8, (os.cpu_count() or 4))) as pool:
        list(pool.map(_render_one, tasks))

    # FFmpeg concat demuxer requires the last file repeated without duration
    concat_lines.append(f"file '{blank_path.replace(chr(92), '/')}'")
    concat_txt = os.path.join(work_dir, "concat.txt")
    with open(concat_txt, "w", encoding="utf-8") as cf:
        cf.write("\n".join(concat_lines))

    cmd = [
        "ffmpeg", "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", concat_txt,
        "-r", str(fps_val),
        "-fps_mode", "cfr",
        "-c:v", "qtrle",
        "-pix_fmt", "argb",
        out_mov,
    ]
    res_proc = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    import shutil
    shutil.rmtree(work_dir, ignore_errors=True)

    if res_proc.returncode != 0:
        err = res_proc.stderr.decode("utf-8", errors="ignore")
        return {"ok": False, "error": f"FFmpeg error: {err[-300:]}"}

    return {"ok": True, "movPath": out_mov, "frames": frame_num, "duration": cur_t}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("words_json")
    parser.add_argument("profile_json")
    parser.add_argument("--width", type=int, default=1080)
    parser.add_argument("--height", type=int, default=1920)
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--fonts-dir", default="")
    parser.add_argument("--bg-word", default="{}")
    args = parser.parse_args()

    try:
        res = render_overlay(args.words_json, args.profile_json, args.width, args.height, args.fps, args.fonts_dir, args.bg_word)
        print(json.dumps(res))
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
