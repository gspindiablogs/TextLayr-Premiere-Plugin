"""
TextLayr Studio — AutoCaptions Premiere Pro Editable Essential Graphics XML Generator
Adapted from https://github.com/JorianWoltjer/AutoCaptions (premiere_convert.py)
Zero external dependencies (stdlib only).
"""

import argparse
import base64
import json
import os
import re
import sys
import time
import unicodedata
from xml.sax.saxutils import escape as xml_escape


def has_indic(text: str) -> bool:
    return any("\u0900" <= ch <= "\u0D7F" for ch in (text or ""))


def rgb_to_int(rgba_dict, default_int=16777215.0) -> float:
    """Premiere Pro GraphicAndType mTextParam stores colors as 24-bit BGR integers."""
    if not isinstance(rgba_dict, dict):
        return float(default_int)
    r = max(0, min(255, int(rgba_dict.get("r", 255))))
    g = max(0, min(255, int(rgba_dict.get("g", 255))))
    b = max(0, min(255, int(rgba_dict.get("b", 255))))
    return float((b << 16) + (g << 8) + r)


def ascii_safe(text: str) -> str:
    s = unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode("utf-8").strip()
    return s or "Caption"


def make_graphic_data(text: str, profile: dict, height: int) -> str:
    style = (profile or {}).get("style", {})
    font_cfg = style.get("font", {})
    text_cfg = style.get("text", {})
    box_cfg = style.get("box", {})

    uppercase = bool(font_cfg.get("uppercase", False))
    is_indic_text = has_indic(text)
    display_text = text if (is_indic_text or not uppercase) else text.upper()

    font_name = "NirmalaUI-Bold" if is_indic_text else (font_cfg.get("family") or "Arial-BoldMT")
    font_size = float(max(36, round(height * (float(font_cfg.get("size_pct", 5.2)) / 100.0))))

    fill_col = rgb_to_int(text_cfg.get("highlight") or text_cfg.get("dim"), 16777215.0)
    outline_cfg = text_cfg.get("outline", {})
    stroke_on = bool(outline_cfg.get("enabled", True))
    stroke_col = rgb_to_int(outline_cfg.get("color"), 0.0)
    shadow_cfg = text_cfg.get("shadow", {})
    shadow_on = bool(shadow_cfg.get("enabled", True))
    box_op = float(box_cfg.get("opacity", 0.0))
    box_on = box_op > 0.05
    box_col = rgb_to_int(box_cfg.get("color"), 0.0)

    data = {
        "mShadowFontMapHash": None,
        "mTextParam": {
            "mAlignment": 2.0,
            "mBackFillColor": box_col,
            "mBackFillOpacity": round(box_op * 100.0, 1),
            "mBackFillSize": 20.0 if box_on else 0.0,
            "mBackFillVisible": box_on,
            "mDefaultRun": [],
            "mHeight": 0.0,
            "mHindiDigits": False,
            "mIndic": is_indic_text,
            "mIsMask": False,
            "mIsMaskInverted": False,
            "mIsVerticalText": False,
            "mLeading": 0.0,
            "mLigatures": is_indic_text,
            "mLineCapType": 0.0,
            "mLineJoinType": 0.0,
            "mMiterLimit": 0.0,
            "mNumStrokes": 1.0,
            "mRTL": False,
            "mShadowAngle": 135.0,
            "mShadowBlur": 28.0,
            "mShadowColor": 0.0,
            "mShadowOffset": 7.0,
            "mShadowOpacity": 75.0,
            "mShadowSize": 0.0,
            "mShadowVisible": shadow_on,
            "mStyleSheet": {
                "mAdditionalStrokeColor": [],
                "mAdditionalStrokeVisible": [],
                "mAdditionalStrokeWidth": [],
                "mBaselineOption": {"mParamValues": [[0.0, 0.0]]},
                "mBaselineShift": {"mParamValues": [[0.0, 0.0]]},
                "mCapsOption": {"mParamValues": [[0.0, 0.0]]},
                "mFauxBold": {"mParamValues": [[0, True]]},
                "mFauxItalic": {"mParamValues": [[0, False]]},
                "mFillColor": {"mParamValues": [[0.0, fill_col]]},
                "mFillOverStroke": {"mParamValues": [[0, True]]},
                "mFillVisible": {"mParamValues": [[0, True]]},
                "mFontName": {"mParamValues": [[0, font_name]]},
                "mFontSize": {"mParamValues": [[0.0, font_size]]},
                "mKerning": {"mParamValues": [[0.0, 0.0]]},
                "mStrokeColor": {"mParamValues": [[0.0, stroke_col]]},
                "mStrokeVisible": {"mParamValues": [[0, stroke_on]]},
                "mStrokeWidth": {"mParamValues": [[0.0, 10.0]]},
                "mText": display_text,
                "mTracking": {"mParamValues": [[0.0, 0.0]]},
                "mTsumi": {"mParamValues": [[0.0, 0.0]]},
                "mUnderline": None,
            },
            "mTabWidth": 400.0,
            "mVerticalAlignment": 0.0,
            "mWidth": 0.0,
        },
        "mUseLegacyTextBox": False,
        "mVersion": 1.0,
    }

    s = json.dumps(data, ensure_ascii=False)
    raw = b"\x0f\x0f\x00\x00\x00\x00\x00\x00" + s.encode("utf-16-le")
    return base64.b64encode(raw).decode("utf-8")


def build_xml(stt_json_path: str, profile_json_path: str, width: int, height: int, fps: int, seq_name: str):
    with open(stt_json_path, "r", encoding="utf-8-sig") as f:
        stt = json.load(f)
    with open(profile_json_path, "r", encoding="utf-8-sig") as f:
        profile = json.load(f)

    cues = stt.get("cues") or []
    if not cues:
        raise RuntimeError("No caption cues found to export as Editable Graphics XML.")

    fps_val = max(1, int(fps or 30))
    pos_pct = float(profile.get("style", {}).get("layout", {}).get("position_pct", 74.0))
    pos_y = max(0.1, min(0.92, pos_pct / 100.0))

    clips_xml = []
    max_frame = 0
    for idx, c in enumerate(cues):
        s_sec = float(c.get("start", c.get("startMs", 0) / 1000.0))
        e_sec = float(c.get("end", c.get("endMs", 500) / 1000.0))
        s_frame = max(0, int(round(s_sec * fps_val)))
        e_frame = max(s_frame + 1, int(round(e_sec * fps_val)))
        if e_frame > max_frame:
            max_frame = e_frame
        txt = (c.get("text") or "").strip()
        if not txt:
            continue
        b64_data = make_graphic_data(txt, profile, height)
        clip_label = xml_escape(ascii_safe(txt))
        clips_xml.append(
            f"""                    <clipitem id="clipitem-{idx}">
                        <masterclipid>masterclip-{idx}</masterclipid>
                        <name>Graphic</name>
                        <enabled>true</enabled>
                        <rate>
                            <timebase>{fps_val}</timebase>
                            <ntsc>false</ntsc>
                        </rate>
                        <start>{s_frame}</start>
                        <end>{e_frame}</end>
                        <alphatype>none</alphatype>
                        <pixelaspectratio>square</pixelaspectratio>
                        <anamorphic>false</anamorphic>
                        <file id="file-{idx}">
                            <name>Graphic</name>
                            <mediaSource>GraphicAndType</mediaSource>
                            <media>
                                <video>
                                    <samplecharacteristics>
                                        <width>{width}</width>
                                        <height>{height}</height>
                                        <anamorphic>false</anamorphic>
                                        <pixelaspectratio>square</pixelaspectratio>
                                        <fielddominance>none</fielddominance>
                                    </samplecharacteristics>
                                </video>
                            </media>
                        </file>
                        <filter>
                            <effect>
                                <name>{clip_label}</name>
                                <effectid>GraphicAndType</effectid>
                                <effectcategory>graphic</effectcategory>
                                <effecttype>filter</effecttype>
                                <pproBypass>false</pproBypass>
                                <parameter authoringApp="PremierePro">
                                    <parameterid>1</parameterid>
                                    <name>Source Text</name>
                                    <value>{b64_data}</value>
                                </parameter>
                                <parameter authoringApp="PremierePro">
                                    <parameterid>3</parameterid>
                                    <name>Position</name>
                                    <IsTimeVarying>false</IsTimeVarying>
                                    <value>0,0.5:{pos_y:.6f},0,0,0,0,0,0,0,0,0,0,0,0</value>
                                </parameter>
                            </effect>
                        </filter>
                    </clipitem>"""
        )

    safe_seq_name = xml_escape(seq_name or f"AutoCaptions ({profile.get('name', 'TextLayr')})")
    xml_doc = f"""<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE xmeml>
<xmeml version="4">
    <sequence>
        <duration>{max_frame}</duration>
        <rate>
            <timebase>{fps_val}</timebase>
            <ntsc>false</ntsc>
        </rate>
        <name>{safe_seq_name}</name>
        <media>
            <video>
                <format>
                    <samplecharacteristics>
                        <rate>
                            <timebase>{fps_val}</timebase>
                            <ntsc>false</ntsc>
                        </rate>
                        <width>{width}</width>
                        <height>{height}</height>
                        <anamorphic>false</anamorphic>
                        <pixelaspectratio>square</pixelaspectratio>
                        <fielddominance>none</fielddominance>
                        <colordepth>24</colordepth>
                    </samplecharacteristics>
                </format>
                <track>
{chr(10).join(clips_xml)}
                </track>
            </video>
        </media>
    </sequence>
</xmeml>
"""
    docs_dir = os.path.join(os.path.expanduser("~"), "Documents", "TextLayr_Captions")
    os.makedirs(docs_dir, exist_ok=True)
    out_xml = os.path.join(docs_dir, f"autocaptions_{int(time.time() * 1000)}.xml")
    with open(out_xml, "w", encoding="utf-8") as f:
        f.write(xml_doc)

    return {"ok": True, "xmlPath": out_xml, "clips": len(clips_xml), "duration": max_frame / float(fps_val)}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("stt_json")
    parser.add_argument("profile_json")
    parser.add_argument("--width", type=int, default=1080)
    parser.add_argument("--height", type=int, default=1920)
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--name", default="AutoCaptions (TextLayr)")
    args = parser.parse_args()

    try:
        res = build_xml(args.stt_json, args.profile_json, args.width, args.height, args.fps, args.name)
        print(json.dumps(res, ensure_ascii=False))
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
