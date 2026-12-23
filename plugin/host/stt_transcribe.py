#!/usr/bin/env python3
"""
TextLayr Studio — Offline Marathi & Minglish Speech-to-Text Engine
Uses faster-whisper (with openai-whisper fallback) for word-level timestamps,
native Marathi Devanagari (mr), and natural Devanagari -> Minglish/Hinglish romanization.
"""
import argparse
import json
import os
import re
import sys
import tempfile
import time

# Devanagari -> Natural Minglish/Hinglish Romanization map
CONSONANTS = {
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n",
    "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "ny",
    "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
    "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
    "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
    "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh",
    "ष": "sh", "स": "s", "ह": "h", "ळ": "l", "क्ष": "ksh",
    "ज्ञ": "dny", "क़": "q", "ख़": "kh", "ग़": "gh", "ज़": "z",
    "ड़": "d", "ढ़": "dh", "फ़": "f"
}

VOWELS = {
    "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo",
    "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
    "अं": "am", "अः": "aha", "ऑ": "o", "ॲ": "a"
}

MATRAS = {
    "ा": "a", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo",
    "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
    "ं": "n", "ः": "h", "ँ": "n", "ॅ": "a", "ॉ": "o"
}

VIRAMA = "्"


def romanize_devanagari_word(word: str) -> str:
    if not any("\u0900" <= ch <= "\u097F" for ch in word):
        return word

    out = []
    chars = list(word)
    i = 0
    n = len(chars)
    while i < n:
        ch = chars[i]
        if ch in VOWELS:
            out.append(VOWELS[ch])
            i += 1
            continue

        if ch in CONSONANTS:
            # Handle common conjuncts क्ष / ज्ञ
            if i + 2 < n and chars[i + 1] == VIRAMA:
                pair = ch + VIRAMA + chars[i + 2]
                if pair == "क्ष":
                    cons = "ksh"
                    i += 3
                elif pair == "ज्ञ":
                    cons = "dny"
                    i += 3
                else:
                    out.append(CONSONANTS[ch])
                    i += 2
                    continue
            else:
                cons = CONSONANTS[ch]
                i += 1

            # Check next char for virama or matra
            if i < n and chars[i] == VIRAMA:
                out.append(cons)
                i += 1
            elif i < n and chars[i] in MATRAS:
                out.append(cons + MATRAS[chars[i]])
                i += 1
            else:
                # Inherent schwa 'a' (drop trailing schwa at word end for natural Minglish)
                if i < n:
                    out.append(cons + "a")
                else:
                    out.append(cons)
            continue

        if ch in MATRAS:
            out.append(MATRAS[ch])
            i += 1
            continue

        out.append(ch)
        i += 1

    res = "".join(out)
    # Clean common Marathi/Minglish spellings
    res = re.sub(r"aa$", "a", res)
    return res


def ascii_fold(text: str) -> str:
    """Fold accented characters and drop stray non-Latin symbols for clean Minglish/Hinglish."""
    import unicodedata
    folded = "".join(c for c in unicodedata.normalize("NFKD", text) if not unicodedata.combining(c))
    return "".join(c for c in folded if ord(c) < 128 or c in "’‘“”…।")


def collapse_repeats(word_items, limit: int = 3):
    """Prevent Whisper hallucination loops on noisy audio by capping consecutive identical words."""
    out = []
    run = 0
    prev = None
    for w in word_items:
        key = w["word"].lower().strip(".,!?;:")
        run = run + 1 if key == prev else 1
        prev = key
        if key and run > limit:
            continue
        out.append(w)
    return out


def load_faster_whisper_safe(model_name: str):
    """GPU first (float16 -> int8_float16) if CUDA loads cleanly, otherwise CPU int8."""
    from faster_whisper import WhisperModel
    try:
        import ctranslate2
        has_cuda = ctranslate2.get_cuda_device_count() > 0
    except Exception:
        has_cuda = False

    if has_cuda:
        import numpy as np
        dummy_audio = np.zeros(1600, dtype=np.float32)
        for ctype in ("float16", "int8_float16"):
            try:
                m = WhisperModel(model_name, device="cuda", compute_type=ctype)
                # Verify CUDA runtime DLLs (e.g. cublas64_12.dll) actually load during inference
                segs, _ = m.transcribe(dummy_audio, language="en")
                list(segs)
                return m
            except Exception:
                pass

    threads = max(1, (os.cpu_count() or 4) - 2)
    return WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=threads)


# Common English loanwords transcribed in Devanagari by Whisper (Marathi + Hindi) -> clean English spelling
MINGLISH_ENGLISH_MAP = {
    "व्हिडिओ": "video", "व्हिडीओ": "video", "विडिओ": "video", "वीडियो": "video", "विडीओ": "video",
    "रील": "reel", "रील्स": "reels", "रिल": "reel", "रिल्स": "reels",
    "एडिटिंग": "editing", "एडिट": "edit", "एडिटर": "editor",
    "व्हायरल": "viral", "वायरल": "viral",
    "इंस्टाग्राम": "Instagram", "इन्स्टाग्राम": "Instagram", "यूट्यूब": "YouTube", "युट्यूब": "YouTube", "फेसबुक": "Facebook",
    "कमेंट": "comment", "लाईक": "like", "लाइक": "like", "शेअर": "share", "शेयर": "share", "फॉलो": "follow",
    "सबस्क्राईब": "subscribe", "सबस्क्राइब": "subscribe",
    "लिंक": "link", "फोटो": "photo", "कॅप्शन": "caption", "कॅप्शन्स": "captions", "कैप्शन": "caption", "कैप्शन्स": "captions",
    "ट्रिक": "trick", "टिप्स": "tips", "अकाउंट": "account", "चॅनेल": "channel", "चॅनल": "channel", "चैनल": "channel",
    "फोन": "phone", "मोबाईल": "mobile", "मोबाइल": "mobile", "ऑनलाईन": "online", "ऑनलाइन": "online", "ऑफलाईन": "offline", "ऑफलाइन": "offline",
    "बिझनेस": "business", "बिजनेस": "business", "प्रॉब्लेम": "problem", "प्रॉब्लम": "problem", "सपोर्ट": "support",
    "कंटेंट": "content", "कन्टेन्ट": "content", "क्रिएटर": "creator", "प्रीमियर": "Premiere",
    "प्रो": "Pro", "फ्री": "free", "सॉफ्टवेअर": "software", "सॉफ्टवेयर": "software", "अ‍ॅप": "app", "ॲप": "app", "ऐप": "app",
    "सिस्टिम": "system", "सिस्टम": "system", "सेटिंग": "setting", "सेटिंग्ज": "settings", "सेटिंग्स": "settings",
    "अपडेट": "update", "डाऊनलोड": "download", "डाउनलोड": "download", "अपलोड": "upload",
    "क्वालिटी": "quality", "ऑडिओ": "audio", "ऑडियो": "audio", "साऊंड": "sound", "साउंड": "sound", "म्युझिक": "music", "म्यूजिक": "music"
}


def apply_english_loanwords(text: str, keep_marathi_devanagari: bool = False) -> str:
    tokens = re.split(r"(\s+)", text)
    out = []
    for t in tokens:
        if t.isspace() or not t:
            out.append(t)
            continue
        stripped = t.strip(".,!?;:\"'")
        punct_pre = t[:len(t) - len(t.lstrip(".,!?;:\"'"))]
        punct_post = t[len(stripped) + len(punct_pre):] if stripped else ""
        if stripped in MINGLISH_ENGLISH_MAP:
            out.append(punct_pre + MINGLISH_ENGLISH_MAP[stripped] + punct_post)
        elif keep_marathi_devanagari:
            out.append(t)
        else:
            out.append(romanize_devanagari_word(t))
    return "".join(out)


def romanize_text(text: str) -> str:
    return apply_english_loanwords(text, keep_marathi_devanagari=False)


def format_srt_time(seconds: float) -> str:
    ms_total = max(0, int(round(seconds * 1000)))
    h = ms_total // 3600000
    m = (ms_total % 3600000) // 60000
    s = (ms_total % 60000) // 1000
    ms = ms_total % 1000
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def build_cues(word_items, words_per_popup: int):
    """Auto-adjust caption grouping and dwell time based on local speech speed."""
    base_wpp = max(1, min(8, int(words_per_popup or 3)))
    cues = []
    chunk = []
    n_total = len(word_items)

    def _local_wps(idx: int) -> float:
        lo = max(0, idx - 2)
        hi = min(n_total - 1, idx + 2)
        if hi <= lo:
            return 2.5
        span = max(0.25, float(word_items[hi]["end"]) - float(word_items[lo]["start"]))
        return (hi - lo + 1) / span

    def _flush_chunk(next_start_sec):
        if not chunk:
            return
        start = float(chunk[0]["start"])
        raw_end = float(chunk[-1]["end"])
        # Ensure minimum readable dwell (~0.55s) without overlapping next spoken word
        min_end = start + 0.55
        if next_start_sec is not None:
            end = min(max(raw_end, min_end), max(raw_end, next_start_sec - 0.02))
        else:
            end = max(raw_end, min_end)
        text = " ".join(w["word"] for w in chunk).strip()
        if text:
            cues.append({
                "index": len(cues) + 1,
                "startMs": int(round(start * 1000)),
                "endMs": int(round(end * 1000)),
                "text": text,
                "start": start,
                "end": end,
            })

    for i, wi in enumerate(word_items):
        if chunk:
            prev_end = float(chunk[-1]["end"])
            cur_start = float(wi["start"])
            chunk_start = float(chunk[0]["start"])
            pause_gap = cur_start - prev_end
            chunk_dur = float(wi["end"]) - chunk_start
            wps = _local_wps(i)
            # Auto-adapt words per caption to speaking speed:
            # Fast (>=3.2 wps) -> up to base+2 words; Slow (<1.8 wps) -> 1-2 words
            if wps >= 3.2:
                target_wpp = min(6, base_wpp + 2)
            elif wps < 1.8:
                target_wpp = max(1, min(2, base_wpp))
            else:
                target_wpp = base_wpp

            if pause_gap > 0.32 or chunk_dur > 1.75 or len(chunk) >= target_wpp:
                _flush_chunk(cur_start)
                chunk = []
        chunk.append(wi)
    _flush_chunk(None)
    # Bridge only brief pauses (<= 0.45s) so captions don't get stuck across longer silence
    for idx in range(len(cues) - 1):
        gap = cues[idx + 1]["start"] - cues[idx]["end"]
        if 0.0 < gap <= 0.45:
            cues[idx]["end"] = max(cues[idx]["start"] + 0.05, cues[idx + 1]["start"] - 0.01)
            cues[idx]["endMs"] = int(round(cues[idx]["end"] * 1000))
        elif cues[idx]["end"] > cues[idx + 1]["start"]:
            cues[idx]["end"] = max(cues[idx]["start"] + 0.05, cues[idx + 1]["start"] - 0.01)
            cues[idx]["endMs"] = int(round(cues[idx]["end"] * 1000))

    srt = "\n\n".join(
        f"{c['index']}\n{format_srt_time(c['start'])} --> {format_srt_time(c['end'])}\n{c['text']}"
        for c in cues
    ) + ("\n" if cues else "")
    return cues, srt


def _resolve_ffmpeg_exe() -> str:
    import shutil
    ff = shutil.which("ffmpeg")
    if ff:
        return ff
    winget_ff = r"C:\Users\ganes\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-full_build\bin\ffmpeg.exe"
    return winget_ff if os.path.isfile(winget_ff) else "ffmpeg"


def echoquill_cleanup_text(text: str) -> str:
    """EchoQuill-style local rule cleanup: normalize spacing, standalone 'i', and sentence starts."""
    text = re.sub(r"[ \t]+", " ", text or "").strip()
    text = re.sub(r"\s+([.,!?;:)])", r"\1", text)
    text = re.sub(r"\bi\b", "I", text)
    text = re.sub(r"(^|[.!?]\s+)([a-z])", lambda m: m.group(1) + m.group(2).upper(), text)
    return text


def download_url_audio(url: str) -> str:
    """Download audio from a video URL (YouTube, Shorts, Reels, etc.) using yt-dlp (EchoQuill pattern)."""
    try:
        import yt_dlp
    except ImportError:
        raise RuntimeError("yt-dlp is not installed. Run: pip install yt-dlp")

    out_dir = os.path.join(tempfile.gettempdir(), "TextLayr_URL_Audio")
    os.makedirs(out_dir, exist_ok=True)
    out_tpl = os.path.join(out_dir, f"eq_{int(time.time())}.%(ext)s")
    opts = {
        "format": "ba[abr<=64][ext=m4a]/139/ba[ext=m4a]/140/ba/bestaudio/best",
        "outtmpl": out_tpl,
        "concurrent_fragment_downloads": 8,
        "resize_buffer": True,
        "extractor_args": {"youtube": {"player_client": ["tv", "ios", "android_vr"]}},
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
    }
    ff_dir = os.path.dirname(_resolve_ffmpeg_exe())
    if ff_dir and os.path.isdir(ff_dir):
        opts["ffmpeg_location"] = ff_dir

    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=True)
        fname = ydl.prepare_filename(info)
        if os.path.exists(fname):
            return fname
        for f in os.listdir(out_dir):
            if f.startswith("eq_"):
                return os.path.join(out_dir, f)
    raise RuntimeError("Failed to download audio from URL.")


def _ffmpeg_trim_args(in_sec: float = 0.0, out_sec: float = 0.0) -> list:
    args = []
    if in_sec and in_sec > 0.01:
        args.extend(["-ss", f"{in_sec:.3f}"])
    if out_sec and out_sec > max(0.05, in_sec + 0.05):
        args.extend(["-to", f"{out_sec:.3f}"])
    return args


def decode_audio_ffmpeg(media_path: str, in_sec: float = 0.0, out_sec: float = 0.0):
    """Decode & normalize any video/audio to 16kHz mono float32 numpy array via ffmpeg."""
    import subprocess
    import numpy as np
    cmd = [_resolve_ffmpeg_exe(), "-y"] + _ffmpeg_trim_args(in_sec, out_sec) + [
        "-i", media_path,
        "-vn", "-ac", "1", "-ar", "16000",
        "-af", "highpass=f=80",
        "-f", "f32le", "-loglevel", "error", "-"
    ]
    raw = subprocess.check_output(cmd)
    return np.frombuffer(raw, dtype=np.float32).copy()


def encode_audio_mp3_ffmpeg(media_path: str, in_sec: float = 0.0, out_sec: float = 0.0) -> str:
    """Compress video/audio to 16kHz mono 48kbps MP3 for ultra-fast online STT upload."""
    import subprocess
    tmp_mp3 = os.path.join(tempfile.gettempdir(), f"tl_stt_{int(time.time() * 1000)}.mp3")
    cmd = [_resolve_ffmpeg_exe(), "-y"] + _ffmpeg_trim_args(in_sec, out_sec) + [
        "-i", media_path,
        "-vn", "-ac", "1", "-ar", "16000", "-b:a", "32k",
        "-af", "highpass=f=80",
        "-loglevel", "error", tmp_mp3
    ]
    subprocess.check_call(cmd)
    return tmp_mp3


def _post_multipart(url: str, headers: dict, fields: list, file_field: str, file_path: str, mime_type: str):
    import urllib.request
    import uuid
    boundary = "----TextLayrBoundary" + uuid.uuid4().hex
    parts = []
    for k, v in fields:
        if v is None or v == "":
            continue
        parts.append((
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="{k}"\r\n\r\n'
            f"{v}\r\n"
        ).encode("utf-8"))
    fname = os.path.basename(file_path)
    parts.append((
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="{file_field}"; filename="{fname}"\r\n'
        f"Content-Type: {mime_type}\r\n\r\n"
    ).encode("utf-8"))
    with open(file_path, "rb") as f:
        parts.append(f.read())
    parts.append(f"\r\n--{boundary}--\r\n".encode("utf-8"))
    body = b"".join(parts)

    req_headers = {"Content-Type": f"multipart/form-data; boundary={boundary}", "User-Agent": "TextLayrStudio/1.0"}
    req_headers.update(headers or {})
    req = urllib.request.Request(url, data=body, headers=req_headers, method="POST")
    with urllib.request.urlopen(req, timeout=90) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _format_token(txt: str, is_romanized: bool, is_mr_mix: bool) -> str:
    txt = (txt or "").strip()
    if not txt:
        return ""
    if is_romanized:
        return ascii_fold(romanize_text(txt))
    if is_mr_mix:
        return apply_english_loanwords(txt, keep_marathi_devanagari=True)
    return txt


def transcribe_groq(media_path: str, whisper_lang: str, prompt: str, api_key: str, is_romanized: bool, is_mr_mix: bool, in_sec: float = 0.0, out_sec: float = 0.0):
    """Online ultra-fast free-tier Groq Whisper Large-v3-Turbo (216x real-time) with word timestamps."""
    if not api_key:
        raise RuntimeError("Groq API key required (free at console.groq.com)")
    mp3_path = encode_audio_mp3_ffmpeg(media_path, in_sec, out_sec)
    try:
        fields = [
            ("model", "whisper-large-v3-turbo"),
            ("response_format", "verbose_json"),
            ("timestamp_granularities[]", "word"),
            ("temperature", "0"),
        ]
        if whisper_lang:
            fields.append(("language", whisper_lang))
        if prompt:
            fields.append(("prompt", prompt))
        data = _post_multipart(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            {"Authorization": f"Bearer {api_key.strip()}"},
            fields,
            "file",
            mp3_path,
            "audio/mpeg",
        )
    finally:
        if os.path.exists(mp3_path):
            os.remove(mp3_path)

    word_items = []
    for w in (data.get("words") or []):
        txt = _format_token(w.get("word", ""), is_romanized, is_mr_mix)
        if txt:
            word_items.append({"word": txt, "start": float(w.get("start", 0.0)), "end": float(w.get("end", 0.3))})
    if not word_items:
        for seg in (data.get("segments") or []):
            txt = _format_token(seg.get("text", ""), is_romanized, is_mr_mix)
            parts = txt.split()
            if parts:
                s0, s1 = float(seg.get("start", 0.0)), float(seg.get("end", 1.0))
                dur = max(0.25, (s1 - s0) / len(parts))
                for idx, p in enumerate(parts):
                    word_items.append({"word": p, "start": s0 + idx * dur, "end": s0 + (idx + 1) * dur})
    return word_items


def transcribe_sarvam(media_path: str, lang_key: str, api_key: str, is_romanized: bool, is_mr_mix: bool, in_sec: float = 0.0, out_sec: float = 0.0):
    """Online Sarvam AI (Saarika v2.5) — specialized for Marathi + Minglish code-mixing with word timestamps."""
    if not api_key:
        raise RuntimeError("Sarvam AI API key required (free credits at dashboard.sarvam.ai)")
    sarvam_lang_map = {
        "auto-mix": "unknown", "auto-roman": "unknown", "auto-native": "unknown",
        "mr-minglish": "mr-IN", "minglish": "mr-IN", "mr-IN": "mr-IN",
        "hinglish": "hi-IN", "hi-IN": "hi-IN", "ta-IN": "ta-IN",
        "te-IN": "te-IN", "bn-IN": "bn-IN", "gu-IN": "gu-IN",
        "kn-IN": "kn-IN", "ml-IN": "ml-IN", "pa-IN": "pa-IN", "en-IN": "en-IN",
    }
    mp3_path = encode_audio_mp3_ffmpeg(media_path, in_sec, out_sec)
    try:
        data = _post_multipart(
            "https://api.sarvam.ai/speech-to-text",
            {"api-subscription-key": api_key.strip()},
            [
                ("model", "saarika:v2.5"),
                ("language_code", sarvam_lang_map.get(lang_key, "mr-IN")),
                ("with_timestamps", "true"),
            ],
            "file",
            mp3_path,
            "audio/mpeg",
        )
    finally:
        if os.path.exists(mp3_path):
            os.remove(mp3_path)

    ts = data.get("timestamps") or {}
    words = ts.get("words") or []
    starts = ts.get("start_time_seconds") or []
    ends = ts.get("end_time_seconds") or []
    word_items = []
    for idx, raw_w in enumerate(words):
        txt = _format_token(raw_w, is_romanized, is_mr_mix)
        if txt:
            s0 = float(starts[idx]) if idx < len(starts) else (idx * 0.35)
            s1 = float(ends[idx]) if idx < len(ends) else (s0 + 0.35)
            word_items.append({"word": txt, "start": s0, "end": max(s0 + 0.05, s1)})
    if not word_items and data.get("transcript"):
        txt = _format_token(data["transcript"], is_romanized, is_mr_mix)
        for idx, p in enumerate(txt.split()):
            word_items.append({"word": p, "start": idx * 0.35, "end": (idx + 1) * 0.35})
    return word_items


def transcribe(media_path: str, lang_key: str, model_name: str, wpp: int, engine: str = "local", api_key: str = "", in_sec: float = 0.0, out_sec: float = 0.0):
    lang_map = {
        "auto-mix": (None, None),
        "auto-roman": (None, None),
        "auto-native": (None, None),
        "mr-minglish": ("mr", "नमस्कार मित्रांनो, आज आपण video editing आणि Instagram Reels viral कसे करायचे ते बघणार आहोत. Subscribe करा."),
        "minglish": ("mr", "Namaskar mitrano, aaj apan Marathi ani English mix Minglish madhe video editing ani Reels viral trick baghnar ahot."),
        "mr-IN": ("mr", "नमस्कार मित्रांनो, आज आपण मराठी मध्ये बोलत आहोत."),
        "hinglish": ("hi", "Namaste doston, aaj hum Hindi aur English mix Hinglish mein baat kar rahe hain. Video editing, Reels."),
        "hi-IN": ("hi", "नमस्ते दोस्तों, आज हम हिंदी में बात कर रहे हैं।"),
        "ta-IN": ("ta", None),
        "te-IN": ("te", None),
        "bn-IN": ("bn", None),
        "gu-IN": ("gu", None),
        "kn-IN": ("kn", None),
        "ml-IN": ("ml", None),
        "pa-IN": ("pa", None),
        "en-IN": ("en", None),
    }
    whisper_lang, prompt = lang_map.get(lang_key, (None, None))
    is_romanized = lang_key in ("auto-roman", "minglish", "hinglish")
    is_mr_mix = lang_key in ("auto-mix", "mr-minglish")

    downloaded_tmp = None
    if re.match(r"^https?://", media_path.strip(), re.IGNORECASE):
        downloaded_tmp = download_url_audio(media_path.strip())
        media_path = downloaded_tmp

    word_items = []
    if engine == "groq":
        word_items = transcribe_groq(media_path, whisper_lang, prompt, api_key, is_romanized, is_mr_mix, in_sec, out_sec)
    elif engine == "sarvam":
        word_items = transcribe_sarvam(media_path, lang_key, api_key, is_romanized, is_mr_mix, in_sec, out_sec)
    else:
        try:
            audio_input = decode_audio_ffmpeg(media_path, in_sec, out_sec)
            model = load_faster_whisper_safe(model_name)
            sr = 16000
            win_sec = 25.0
            overlap_sec = 2.0
            stride_sec = win_sec - overlap_sec
            win_samples = int(sr * win_sec)
            stride_samples = int(sr * stride_sec)
            total_samples = len(audio_input)
            offset_samples = 0
            chunk_idx = 0
            while offset_samples < total_samples:
                end_samples = min(total_samples, offset_samples + win_samples)
                sub_audio = audio_input[offset_samples:end_samples]
                if len(sub_audio) < 1600:
                    break
                offset_sec = offset_samples / float(sr)
                is_first = (chunk_idx == 0)
                is_last = (end_samples >= total_samples)
                keep_lo = 0.0 if is_first else (overlap_sec * 0.5)
                keep_hi = win_sec + 1.0 if is_last else (win_sec - overlap_sec * 0.5)

                segments, _ = model.transcribe(
                    sub_audio,
                    language=whisper_lang,
                    initial_prompt=prompt,
                    word_timestamps=True,
                    vad_filter=False,
                    no_speech_threshold=0.65,
                    log_prob_threshold=-1.0,
                    compression_ratio_threshold=2.4,
                    beam_size=3,
                    best_of=2,
                    temperature=0.0,
                    condition_on_previous_text=False,
                )
                for seg in segments:
                    if getattr(seg, "words", None):
                        for w in seg.words:
                            mid_local = 0.5 * (float(w.start) + float(w.end))
                            if mid_local < keep_lo or mid_local > keep_hi:
                                continue
                            txt = _format_token(w.word, is_romanized, is_mr_mix)
                            if txt:
                                word_items.append({
                                    "word": txt,
                                    "start": offset_sec + float(w.start),
                                    "end": offset_sec + float(w.end),
                                })
                    else:
                        mid_local = 0.5 * (float(seg.start) + float(seg.end))
                        if mid_local < keep_lo or mid_local > keep_hi:
                            continue
                        txt = _format_token(seg.text, is_romanized, is_mr_mix)
                        parts = txt.split()
                        if parts:
                            dur = max(0.25, (seg.end - seg.start) / len(parts))
                            for idx, p in enumerate(parts):
                                word_items.append({
                                    "word": p,
                                    "start": offset_sec + float(seg.start + idx * dur),
                                    "end": offset_sec + float(seg.start + (idx + 1) * dur),
                                })
                if is_last:
                    break
                offset_samples += stride_samples
                chunk_idx += 1
        except Exception:
            import whisper
            w_model = "turbo" if model_name == "large-v3-turbo" else model_name
            model = whisper.load_model(w_model)
            audio_fallback = decode_audio_ffmpeg(media_path, in_sec, out_sec)
            res = model.transcribe(
                audio_fallback,
                language=whisper_lang,
                initial_prompt=prompt,
                word_timestamps=True,
                condition_on_previous_text=False,
                verbose=None,
            )
            for seg in res.get("segments", []):
                words = seg.get("words") or []
                if words:
                    for w in words:
                        txt = _format_token(w.get("word", ""), is_romanized, is_mr_mix)
                        if txt:
                            word_items.append({"word": txt, "start": float(w["start"]), "end": float(w["end"])})
                else:
                    txt = _format_token(seg.get("text", ""), is_romanized, is_mr_mix)
                    parts = txt.split()
                    if parts:
                        dur = max(0.3, (seg["end"] - seg["start"]) / len(parts))
                        for idx, p in enumerate(parts):
                            word_items.append({"word": p, "start": float(seg["start"] + idx * dur), "end": float(seg["start"] + (idx + 1) * dur)})

    word_items = collapse_repeats(word_items, limit=3)
    for wi in word_items:
        if wi["word"] == "i":
            wi["word"] = "I"
    cues, srt = build_cues(word_items, wpp)
    if not cues or not srt.strip():
        return {
            "ok": False,
            "error": "No speech detected in this clip audio. Try another clip or Whisper model."
        }
    full_text = echoquill_cleanup_text(" ".join(w["word"] for w in word_items))

    docs_dir = os.path.join(os.path.expanduser("~"), "Documents", "TextLayr_Captions")
    os.makedirs(docs_dir, exist_ok=True)
    safe_lang = re.sub(r"[^a-zA-Z0-9_-]", "_", lang_key)
    ts_tag = int(time.time())
    srt_path = os.path.join(docs_dir, f"stt_{safe_lang}_{ts_tag}.srt")
    txt_path = os.path.join(docs_dir, f"transcript_{safe_lang}_{ts_tag}.txt")
    # Write standard UTF-8 (no BOM) + CRLF so Premiere Pro 25 SRT importer reads it cleanly
    with open(srt_path, "w", encoding="utf-8", newline="\r\n") as f:
        f.write(srt.replace("\r\n", "\n"))
    with open(txt_path, "w", encoding="utf-8-sig", newline="\n") as f:
        f.write(full_text + "\n")

    return {
        "ok": True,
        "langKey": lang_key,
        "model": model_name,
        "text": full_text,
        "words": [w["word"] for w in word_items],
        "wordItems": word_items,
        "cues": cues,
        "srt": srt,
        "filePath": srt_path,
        "txtPath": txt_path,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("media_path")
    parser.add_argument("--lang", default="minglish")
    parser.add_argument("--model", default="small")
    parser.add_argument("--wpp", type=int, default=3)
    parser.add_argument("--engine", default="local", choices=["local", "groq", "sarvam"])
    parser.add_argument("--api-key", default="")
    parser.add_argument("--in-sec", type=float, default=0.0)
    parser.add_argument("--out-sec", type=float, default=0.0)
    args = parser.parse_args()

    try:
        res = transcribe(args.media_path, args.lang, args.model, args.wpp, args.engine, args.api_key, args.in_sec, args.out_sec)
        print(json.dumps(res, ensure_ascii=False))
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
