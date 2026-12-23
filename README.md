# TextLayr Studio — Free & Open Source Marathi, Hindi & English Captions Plugin for Adobe Premiere Pro

![License: MIT](https://img.shields.io/badge/License-MIT-green.svg) ![Free & Open Source](https://img.shields.io/badge/Free%20%26%20Open%20Source-100%25-blue.svg) ![Premiere Pro](https://img.shields.io/badge/Adobe%20Premiere%20Pro-CEP%20Plugin-9999FF.svg)

> **Trilingual Guide:** [English](#english-guide) · [हिंदी (Hindi)](#hindi-guide) · [मराठी (Marathi)](#marathi-guide)

## About

- **Languages:** Marathi (मराठी), Hindi (हिंदी), Hinglish, Minglish & English
- **Captions & STT:** Word-by-word animated `.MOV` overlays, Editable Graphics (`AutoCaptions`), Native SRT Caption Track, Offline `faster-whisper` + Groq / Sarvam AI
- **Studio Tools:** Sound FX, MOGRT Templates, SRT/VTT Shift & Safe-Zone Overlays (TikTok / Reels / Shorts)
- **License:** 100% Free & Open Source (MIT)

## Screenshots

| TextLayr Studio Panel | Inside Adobe Premiere Pro |
| :---: | :---: |
| ![TextLayr Studio Panel UI](docs/screenshots/textlayr-studio-ui.png) | ![TextLayr Studio in Adobe Premiere Pro](docs/screenshots/premiere-pro-timeline.jpg) |

---

<a id="english-guide"></a>
## 1. English Guide — Install, Build & Help

### Requirements
- **Adobe Premiere Pro** (2022–2027, Windows)
- **Python 3.11 / 3.12** (for Whisper STT & `.MOV` caption rendering):
  ```powershell
  pip install faster-whisper openai-whisper pillow numpy
  ```
- **FFmpeg** installed and added to `PATH` (for transparent `qtrle` `.mov` rendering and audio extraction).

### Method A: Install via Terminal (Recommended for Developers)
```powershell
git clone https://github.com/gspindiablogs/TextLayr-Premiere-Plugin.git
cd TextLayr-Premiere-Plugin
powershell -ExecutionPolicy Bypass -File .\install-plugin.ps1
```
If you use Premiere Pro 2026/2027 (`CSXS.13` / `CSXS.14`), also enable `PlayerDebugMode`:
```powershell
foreach ($v in @("CSXS.11","CSXS.12","CSXS.13","CSXS.14")) {
  New-Item "HKCU:\Software\Adobe\$v" -Force | Out-Null
  Set-ItemProperty "HKCU:\Software\Adobe\$v" -Name "PlayerDebugMode" -Value "1" -Type String
}
```
Restart Premiere Pro and open: **Window → Extensions → TextLayr Studio**.

### Method B: Install via App (`.zxp` Installer — No Terminal Needed)
1. Download **ZXP Installer** (aescripts) or **Anastasiy's Extension Manager**.
2. Drag and drop `TextLayr-Studio-1.0.0.zxp` into the installer app.
3. Restart Premiere Pro and open **Window → Extensions → TextLayr Studio**.

### How to Build a `.zxp` File via Terminal
Using Adobe's official `ZXPSignCmd.exe` (`tools\ZXPSignCmd.exe`):
```powershell
# 1. Create a self-signed certificate (first time only)
.\tools\ZXPSignCmd.exe -selfSignedCert "IN" "MH" "TextLayr" "TextLayr Studio" "textlayr123" .\tools\textlayr.p12

# 2. Package & sign the plugin folder into .zxp
.\tools\ZXPSignCmd.exe -sign .\plugin .\TextLayr-Studio-1.0.0.zxp .\tools\textlayr.p12 "textlayr123"

# 3. Verify the .zxp signature
.\tools\ZXPSignCmd.exe -verify .\TextLayr-Studio-1.0.0.zxp
```

### Quick Help & Troubleshooting
- **Panel not showing in Premiere Pro?** Make sure `PlayerDebugMode` is `"1"` for your CSXS version and restart Premiere Pro.
- **Got `EvalScript error`?** Click **`↻ Reload`** in the top-right of the TextLayr Studio panel (it automatically reloads `host/index.jsx`).
- **Caption Modes (`Generate Caption` drawer):**
  - `🎬 Styled Video (.MOV)` — Full fonts, gradients, glow & word-by-word motion.
  - `✨ Editable Graphics (AutoCaptions)` — Editable Essential Graphics layers via XML.
  - `📝 Editable Text (Caption Track)` — Native Premiere Pro editable SRT Caption Track.
- **Import any `.srt` directly onto Timeline:** Use **`📄 + SRT to Timeline`** in the Captions sidebar.
- **Fastest STT:** Local `faster-whisper` (`base`/`small`) works offline; for ultra-fast Marathi/Minglish cloud STT, add a free **Groq** or **Sarvam AI** API key in **⚙ Settings**.

---

<a id="hindi-guide"></a>
## 2. हिंदी गाइड (Hindi) — इंस्टॉल, बिल्ड और हेल्प

### ज़रूरी सॉफ्टवेयर
- **Adobe Premiere Pro** (Windows)
- **Python 3.11 / 3.12** और **FFmpeg** (`PATH` में सेट किया हुआ):
  ```powershell
  pip install faster-whisper openai-whisper pillow numpy
  ```

### तरीका A: टर्मिनल (PowerShell) से इंस्टॉल कैसे करें
```powershell
git clone https://github.com/gspindiablogs/TextLayr-Premiere-Plugin.git
cd TextLayr-Premiere-Plugin
powershell -ExecutionPolicy Bypass -File .\install-plugin.ps1
```
नए Premiere Pro (2026/2027) के लिए डिबग मोड ऑन करें:
```powershell
foreach ($v in @("CSXS.11","CSXS.12","CSXS.13","CSXS.14")) {
  New-Item "HKCU:\Software\Adobe\$v" -Force | Out-Null
  Set-ItemProperty "HKCU:\Software\Adobe\$v" -Name "PlayerDebugMode" -Value "1" -Type String
}
```
Premiere Pro रीस्टार्ट करें और खोलें: **Window → Extensions → TextLayr Studio**।

### तरीका B: ऐप से इंस्टॉल कैसे करें (`.zxp` फाइल)
1. **ZXP Installer** (aescripts) या **Anastasiy's Extension Manager** ऐप खोलें।
2. उसमें `TextLayr-Studio-1.0.0.zxp` फाइल को ड्रैग-एंड-ड्रॉप करें।
3. Premiere Pro रीस्टार्ट करके **Window → Extensions → TextLayr Studio** से पैनल खोलें।

### टर्मिनल से `.zxp` फाइल कैसे बनाएं
```powershell
# 1. सेल्फ-साइन्ड सर्टिफिकेट बनाएं (पहली बार)
.\tools\ZXPSignCmd.exe -selfSignedCert "IN" "MH" "TextLayr" "TextLayr Studio" "textlayr123" .\tools\textlayr.p12

# 2. plugin फोल्डर को साइन करके .zxp बनाएं
.\tools\ZXPSignCmd.exe -sign .\plugin .\TextLayr-Studio-1.0.0.zxp .\tools\textlayr.p12 "textlayr123"

# 3. वेरिफाई करें
.\tools\ZXPSignCmd.exe -verify .\TextLayr-Studio-1.0.0.zxp
```

### हेल्प और समस्या समाधान
- **पैनल न दिखे तो:** `PlayerDebugMode = 1` सेट है या नहीं जांचें और Premiere Pro रीस्टार्ट करें।
- **`EvalScript error` आए तो:** पैनल के ऊपर दाईं तरफ **`↻ Reload`** बटन दबाएं।
- **कैप्शन मोड्स:** `.MOV` (फुल स्टाइल + ग्लो), `Editable Graphics (AutoCaptions)`, या `Editable Text (SRT Caption Track)` चुन सकते हैं।
- **बाहरी `.srt` फाइल टाइमलाइन पर डालने के लिए:** बाईं साइडबार में **`📄 + SRT to Timeline`** बटन का उपयोग करें।

---

<a id="marathi-guide"></a>
## 3. मराठी गाईड (Marathi) — इन्स्टॉल, बिल्ड आणि मदत

### आवश्यक सॉफ्टवेअर
- **Adobe Premiere Pro** (Windows)
- **Python 3.11 / 3.12** आणि **FFmpeg** (`PATH` मध्ये सेट केलेले):
  ```powershell
  pip install faster-whisper openai-whisper pillow numpy
  ```

### पद्धत A: टर्मिनल (PowerShell) द्वारे इन्स्टॉल कसे करायचे
```powershell
git clone https://github.com/gspindiablogs/TextLayr-Premiere-Plugin.git
cd TextLayr-Premiere-Plugin
powershell -ExecutionPolicy Bypass -File .\install-plugin.ps1
```
Premiere Pro 2026/2027 साठी `PlayerDebugMode` सुरू करा:
```powershell
foreach ($v in @("CSXS.11","CSXS.12","CSXS.13","CSXS.14")) {
  New-Item "HKCU:\Software\Adobe\$v" -Force | Out-Null
  Set-ItemProperty "HKCU:\Software\Adobe\$v" -Name "PlayerDebugMode" -Value "1" -Type String
}
```
Premiere Pro रीस्टार्ट करून **Window → Extensions → TextLayr Studio** उघडा.

### पद्धत B: अ‍ॅपद्वारे इन्स्टॉल कसे करायचे (`.zxp` फाइल)
1. **ZXP Installer** (aescripts) किंवा **Anastasiy's Extension Manager** अ‍ॅप उघडा.
2. `TextLayr-Studio-1.0.0.zxp` फाइल त्या अ‍ॅपमध्ये ड्रॅग-अँड-ड्रॉप करा.
3. Premiere Pro रीस्टार्ट करून **Window → Extensions → TextLayr Studio** मधून पॅनेल उघडा.

### टर्मिनलवरून `.zxp` फाइल कशी बनवायची
```powershell
# १. सेल्फ-साइन्ड सर्टिफिकेट तयार करा (पहिल्यांदाच)
.\tools\ZXPSignCmd.exe -selfSignedCert "IN" "MH" "TextLayr" "TextLayr Studio" "textlayr123" .\tools\textlayr.p12

# २. plugin फोल्डर साइन करून .zxp तयार करा
.\tools\ZXPSignCmd.exe -sign .\plugin .\TextLayr-Studio-1.0.0.zxp .\tools\textlayr.p12 "textlayr123"

# ३. सिग्नेचर तपासा
.\tools\ZXPSignCmd.exe -verify .\TextLayr-Studio-1.0.0.zxp
```

### मदत आणि अडचणींवर उपाय (Help)
- **पॅनेल दिसत नसेल तर:** `PlayerDebugMode` `"1"` असल्याची खात्री करून Premiere Pro रीस्टार्ट करा.
- **`EvalScript error` आल्यास:** पॅनेलच्या वरच्या उजव्या कोपऱ्यातील **`↻ Reload`** बटण दाबा.
- **कॅप्शन मोड्स:** `Styled Video (.MOV)`, `Editable Graphics (AutoCaptions)`, किंवा `Editable Text (Caption Track / SRT)` वापरता येतात.
- **कोणतीही `.srt` फाइल थेट टाइमलाइनवर टाकण्यासाठी:** डाव्या साइडबारमधील **`📄 + SRT to Timeline`** बटण वापरा.
- **वेगवान ट्रान्सक्रिप्शन:** ऑफलाइन `faster-whisper` वापरू शकता किंवा **⚙ Settings** मध्ये मोफत **Groq** / **Sarvam AI** API key टाकू शकता.
