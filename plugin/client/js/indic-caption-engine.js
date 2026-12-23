/**
 * TextLayr Studio — Indian & Minglish Free-API Caption Generator
 * Supports Minglish, Marathi, Hinglish, Hindi, Tamil, Telugu, Bengali,
 * Gujarati, Kannada, Malayalam, Punjabi, and English (India) using free,
 * zero-key APIs (MyMemory Translation, Google Input Tools Transliteration,
 * and Web Speech API).
 */
(function (global) {
    "use strict";

    var LANGUAGES = {
        "auto-mix": { label: "1. Minglish Mix Marathi / Hinglish Mix Hindi (Auto)", speech: "mr-IN", target: "mr", mode: "indic", itc: "mr-t-i0-und", sample: ["आज", "आपण", "Viral", "Reels"] },
        "auto-roman": { label: "2. Minglish / Hinglish (Romanized Auto)", speech: "en-IN", target: "mr", mode: "minglish", sample: ["Aaj", "apan", "banavnar", "viral", "reels"] },
        "auto-native": { label: "3. Marathi / Hindi (Pure Devanagari Auto)", speech: "mr-IN", target: "mr", mode: "indic", itc: "mr-t-i0-und", sample: ["आज", "आपण", "शिकणार", "आहोत"] },
        "mr-minglish": { label: "Marathi + Minglish Mix (मराठी + Eng)", speech: "mr-IN", target: "mr", mode: "indic", itc: "mr-t-i0-und", sample: ["आज", "आपण", "Viral", "Reels"] },
        minglish: { label: "Minglish (Marathi + Eng)", speech: "en-IN", target: "mr", mode: "minglish", sample: ["Aaj", "apan", "banavnar", "next-level", "reels"] },
        "mr-IN": { label: "Marathi (मराठी)", speech: "mr-IN", target: "mr", itc: "mr-t-i0-und", mode: "indic", sample: ["आज", "आपण", "शिकणार", "आहोत", "नवीन", "ट्रिक"] },
        hinglish: { label: "Hinglish (Hindi + Eng)", speech: "hi-IN", target: "hi", mode: "hinglish", sample: ["Aaj", "hum", "sikhenge", "viral", "captions"] },
        "hi-IN": { label: "Hindi (हिन्दी)", speech: "hi-IN", target: "hi", itc: "hi-t-i0-und", mode: "indic", sample: ["आज", "हम", "सीखेंगे", "वायरल", "कैप्शन"] },
        "ta-IN": { label: "Tamil (தமிழ்)", speech: "ta-IN", target: "ta", itc: "ta-t-i0-und", mode: "indic", sample: ["இன்று", "நாம்", "பார்க்கப்", "போகிறோம்"] },
        "te-IN": { label: "Telugu (తెలుగు)", speech: "te-IN", target: "te", itc: "te-t-i0-und", mode: "indic", sample: ["ఈరోజు", "మనం", "చూడబోతున్నాం"] },
        "bn-IN": { label: "Bengali (বাংলা)", speech: "bn-IN", target: "bn", itc: "bn-t-i0-und", mode: "indic", sample: ["আজ", "আমরা", "দেখব", "নতুন", "ভিডিও"] },
        "gu-IN": { label: "Gujarati (ગુજરાતી)", speech: "gu-IN", target: "gu", itc: "gu-t-i0-und", mode: "indic", sample: ["આજે", "આપણે", "જોઈશું", "નવી", "રીત"] },
        "kn-IN": { label: "Kannada (ಕನ್ನಡ)", speech: "kn-IN", target: "kn", itc: "kn-t-i0-und", mode: "indic", sample: ["ಇಂದು", "ನಾವು", "ನೋಡೋಣ", "ಹೊಸ", "ವೀಡಿಯೋ"] },
        "ml-IN": { label: "Malayalam (മലയാളം)", speech: "ml-IN", target: "ml", itc: "ml-t-i0-und", mode: "indic", sample: ["ഇന്ന്", "നമുക്ക്", "കാണാം", "പുതിയ", "വീഡിയോ"] },
        "pa-IN": { label: "Punjabi (ਪੰਜਾਬੀ)", speech: "pa-IN", target: "pa", itc: "pa-t-i0-und", mode: "indic", sample: ["ਅੱਜ", "ਅਸੀਂ", "ਦੇਖਾਂਗੇ", "ਨਵੀਂ", "ਵੀਡੀਓ"] },
        "en-IN": { label: "English (India)", speech: "en-IN", target: "en", mode: "en", sample: ["WORD", "BY", "WORD", "CAPTIONS"] }
    };

    var DEFAULT_SCRIPTS = {
        "auto-mix": "आज आपण पाहणार आहोत एक जबरदस्त video editing trick जी तुमचे Instagram Reels viral करेल!",
        "auto-roman": "Aaj apan baghnar ahot ekdum kadak video editing trick ji tumchya reels la viral karel!",
        "auto-native": "आज आपण पाहणार आहोत एक जबरदस्त व्हिडिओ एडिटिंग ट्रिक जी तुमचे रील्स व्हायरल करेल!",
        "mr-minglish": "आज आपण पाहणार आहोत एक जबरदस्त video editing trick जी तुमचे Instagram Reels viral करेल!",
        minglish: "Aaj apan baghnar ahot ekdum kadak video editing trick ji tumchya reels la viral karel!",
        "mr-IN": "आज आपण पाहणार आहोत एक जबरदस्त व्हिडिओ एडिटिंग ट्रिक जी तुमचे रील्स व्हायरल करेल!",
        hinglish: "Aaj hum dekhne wale hain ek zabardast video editing trick jo aapki reels ko viral karegi!",
        "hi-IN": "आज हम देखने वाले हैं एक जबरदस्त वीडियो एडिटिंग ट्रिक जो आपकी रील्स को वायरल करेगी!",
        "ta-IN": "இன்று நாம் உங்கள் வீடியோவை வைரலாக்கும் ஒரு சிறந்த எடிட்டிங் முறையைப் பார்க்கப் போகிறோம்!",
        "te-IN": "ఈరోజు మనం మీ వీడియోను వైరల్ చేసే ఒక అద్భుతమైన ఎడిటింగ్ ట్రిక్ చూడబోతున్నాం!",
        "bn-IN": "আজ আমরা দেখব একটি দারুণ ভিডিও এডিটিং ট্রিক যা আপনার রিলসকে ভাইরাল করবে!",
        "gu-IN": "આજે આપણે જોઈશું એક જબરદસ્ત વિડિઓ એડિટિંગ ટ્રિક જે તમારી રીલ્સને વાયરલ કરશે!",
        "kn-IN": "ಇಂದು ನಾವು ನಿಮ್ಮ ವೀಡಿಯೊವನ್ನು ವೈರಲ್ ಮಾಡುವ ಅದ್ಭುತ ಎಡಿಟಿಂಗ್ ಟ್ರಿಕ್ ನೋಡೋಣ!",
        "ml-IN": "ഇന്ന് നമുക്ക് നിങ്ങളുടെ വീഡിയോ വൈറലാക്കുന്ന ഒരു കിടിലൻ എഡിറ്റിംഗ് ട്രിക്ക് കാണാം!",
        "pa-IN": "ਅੱਜ ਅਸੀਂ ਦੇਖਾਂਗੇ ਇੱਕ ਜ਼ਬਰਦਸਤ ਵੀਡੀਓ ਐਡੀਟਿੰਗ ਟ੍ਰਿਕ ਜੋ ਤੁਹਾਡੀ ਰੀਲ ਨੂੰ ਵਾਇਰਲ ਕਰੇਗੀ!",
        "en-IN": "Today we are looking at a super clean editing trick that makes your reels stand out!"
    };

    function formatSrtTime(ms) {
        var total = Math.max(0, Math.round(ms));
        var h = Math.floor(total / 3600000);
        var m = Math.floor((total % 3600000) / 60000);
        var s = Math.floor((total % 60000) / 1000);
        var rem = total % 1000;
        function p(n, l) {
            var str = String(n);
            while (str.length < l) str = "0" + str;
            return str;
        }
        return p(h, 2) + ":" + p(m, 2) + ":" + p(s, 2) + "," + p(rem, 3);
    }

    function transliterateWithGoogleInputTools(text, itcCode) {
        if (!itcCode || !text.trim()) return Promise.resolve(text);
        var url = "https://inputtools.google.com/request?text=" + encodeURIComponent(text) +
            "&itc=" + encodeURIComponent(itcCode) + "&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8";
        return fetch(url)
            .then(function (r) { return r.json(); })
            .then(function (data) {
                if (data && data[0] === "SUCCESS" && Array.isArray(data[1])) {
                    return data[1].map(function (seg) {
                        return (seg && seg[1] && seg[1][0]) ? seg[1][0] : seg[0];
                    }).join(" ");
                }
                return text;
            })
            .catch(function () { return text; });
    }

    function translateWithMyMemory(text, sourceLang, targetLang) {
        if (!text.trim() || sourceLang === targetLang) return Promise.resolve(text);
        var url = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) +
            "&langpair=" + encodeURIComponent(sourceLang + "|" + targetLang);
        return fetch(url)
            .then(function (r) { return r.json(); })
            .then(function (data) {
                if (data && data.responseData && data.responseData.translatedText) {
                    return data.responseData.translatedText;
                }
                return text;
            })
            .catch(function () { return text; });
    }

    function isMostlyAscii(str) {
        return /^[\x00-\x7F\s.,!?'"-]+$/.test(str);
    }

    function generateTimedSrt(text, wordsPerPopup) {
        var wpp = Math.max(1, Math.min(8, parseInt(wordsPerPopup, 10) || 3));
        var words = String(text || "").trim().split(/\s+/).filter(Boolean);
        if (words.length === 0) return { srt: "", words: [], cues: [] };

        var cues = [];
        var cursorMs = 0;
        for (var i = 0; i < words.length; i += wpp) {
            var chunk = words.slice(i, i + wpp);
            var chars = chunk.reduce(function (acc, w) { return acc + Math.max(2, w.length); }, 0);
            var dur = Math.max(650, Math.min(2600, 180 + chars * 52));
            cues.push({
                index: cues.length + 1,
                startMs: cursorMs,
                endMs: cursorMs + dur,
                text: chunk.join(" ")
            });
            cursorMs += dur;
        }

        var srt = cues.map(function (c) {
            return c.index + "\r\n" + formatSrtTime(c.startMs) + " --> " + formatSrtTime(c.endMs) + "\r\n" + c.text;
        }).join("\r\n\r\n") + "\r\n";

        return { srt: srt, words: words, cues: cues };
    }

    function generateCaptions(options) {
        var langKey = options.langKey || "minglish";
        var langCfg = LANGUAGES[langKey] || LANGUAGES.minglish;
        var rawText = (options.text || "").trim();
        var translateFromEng = Boolean(options.translateFromEnglish);
        var wordsPerPopup = options.wordsPerPopup || 3;

        if (!rawText) {
            rawText = DEFAULT_SCRIPTS[langKey] || DEFAULT_SCRIPTS.minglish;
        }

        var pipeline;
        if (translateFromEng && langCfg.target && langCfg.target !== "en" && langCfg.mode === "indic") {
            pipeline = translateWithMyMemory(rawText, "en", langCfg.target);
        } else if (langCfg.mode === "indic" && langCfg.itc && isMostlyAscii(rawText)) {
            // Convert Romanized Minglish/Hinglish input into native Devanagari/Indic script via free Google Input Tools API
            pipeline = transliterateWithGoogleInputTools(rawText, langCfg.itc);
        } else {
            pipeline = Promise.resolve(rawText);
        }

        return pipeline.then(function (finalText) {
            var timed = generateTimedSrt(finalText, wordsPerPopup);
            var filePath = null;
            if (typeof require === "function" && timed.srt) {
                try {
                    var fs = require("fs");
                    var path = require("path");
                    var os = require("os");
                    var dir = path.join(os.tmpdir(), "TextLayr_Captions");
                    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
                    filePath = path.join(dir, "captions_" + langKey.replace(/[^a-zA-Z0-9]/g, "_") + "_" + Date.now() + ".srt");
                    fs.writeFileSync(filePath, timed.srt, "utf8");
                } catch (e) {}
            }
            return {
                langKey: langKey,
                text: finalText,
                srt: timed.srt,
                words: timed.words,
                cues: timed.cues,
                filePath: filePath
            };
        });
    }

    function generateWithFreeAI(options) {
        var langKey = options.langKey || "minglish";
        var langCfg = LANGUAGES[langKey] || LANGUAGES.minglish;
        var topic = (options.text || "").trim() || "video editing reels hook";
        var wordsPerPopup = options.wordsPerPopup || 3;

        var prompt = "Write a punchy 12 to 18 word short-form Reels/Shorts voiceover caption script in " +
            langCfg.label + " about: " + topic + ". Output ONLY the caption words, no quotes, no hashtags.";

        var url = "https://text.pollinations.ai/" + encodeURIComponent(prompt);
        return fetch(url)
            .then(function (r) {
                if (!r.ok) throw new Error("AI HTTP " + r.status);
                return r.text();
            })
            .then(function (aiText) {
                var cleaned = String(aiText || "").replace(/["*\n\r]+/g, " ").trim();
                if (!cleaned || cleaned.length < 4) {
                    cleaned = DEFAULT_SCRIPTS[langKey] || DEFAULT_SCRIPTS.minglish;
                }
                return generateCaptions({
                    langKey: langKey,
                    text: cleaned,
                    translateFromEnglish: false,
                    wordsPerPopup: wordsPerPopup
                });
            })
            .catch(function () {
                return generateCaptions({
                    langKey: langKey,
                    text: DEFAULT_SCRIPTS[langKey] || DEFAULT_SCRIPTS.minglish,
                    translateFromEnglish: false,
                    wordsPerPopup: wordsPerPopup
                });
            });
    }

    function startSpeechCapture(langKey, onInterim, onFinal, onError, initialText) {
        var SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition;
        if (!SpeechRec) {
            if (onError) onError("Speech Recognition not supported in this host; use Chrome Voice Pad or type text.");
            return null;
        }
        var langCfg = LANGUAGES[langKey];
        var rec = new SpeechRec();
        rec.lang = (langCfg && langCfg.speech) || (langKey === "en-IN" || langKey === "mr-IN" ? langKey : "mr-IN");
        rec.continuous = true;
        rec.interimResults = true;

        var finalTranscript = initialText ? String(initialText).trim() : "";
        rec.onresult = function (evt) {
            var interim = "";
            for (var i = evt.resultIndex; i < evt.results.length; i++) {
                var chunk = evt.results[i][0].transcript;
                if (evt.results[i].isFinal) {
                    finalTranscript += (finalTranscript ? " " : "") + chunk.trim();
                } else {
                    interim += chunk;
                }
            }
            if (onInterim) onInterim((finalTranscript + (interim ? " " + interim : "")).trim());
        };
        rec.onerror = function (e) {
            if (onError) onError(e.error || "Mic capture error");
        };
        rec.onend = function () {
            if (onFinal) onFinal(finalTranscript.trim());
        };
        rec.start();
        return rec;
    }

    function resolveSttScriptPath() {
        if (typeof global.CSInterface === "function" && global.SystemPath) {
            try {
                var ext = new global.CSInterface().getSystemPath(global.SystemPath.EXTENSION);
                if (ext && typeof require === "function") {
                    return require("path").join(ext.replace(/^file:\/+/i, ""), "host", "stt_transcribe.py");
                }
            } catch (e) {}
        }
        if (typeof require === "function") {
            var path = require("path");
            if (typeof window !== "undefined" && window.location && window.location.pathname) {
                var locPath = decodeURIComponent(window.location.pathname).replace(/^\/([A-Za-z]:)/, "$1");
                if (locPath.toLowerCase().indexOf("index.html") !== -1) {
                    return path.resolve(path.dirname(locPath), "..", "host", "stt_transcribe.py");
                }
            }
            if (typeof __dirname === "string") {
                return path.resolve(__dirname, "..", "..", "host", "stt_transcribe.py");
            }
        }
        return null;
    }

    function resolvePythonExe() {
        if (typeof require !== "function") return "python";
        var fs = require("fs");
        var candidates = [
            "C:\\Users\\ganes\\AppData\\Local\\Programs\\Python\\Python312\\python.exe",
            "C:\\Users\\ganes\\AppData\\Local\\Programs\\Python\\Python311\\python.exe",
            "C:\\Python312\\python.exe"
        ];
        for (var i = 0; i < candidates.length; i++) {
            if (fs.existsSync(candidates[i])) return candidates[i];
        }
        return "python";
    }

    function transcribeMediaFile(mediaPath, options) {
        return new Promise(function (resolve, reject) {
            if (typeof require !== "function") {
                reject(new Error("Local Whisper STT requires Premiere Pro CEP (Node.js)."));
                return;
            }
            var scriptPath = resolveSttScriptPath();
            if (!scriptPath) {
                reject(new Error("Could not locate host/stt_transcribe.py."));
                return;
            }
            var cp = require("child_process");
            var path = require("path");
            var langKey = (options && options.langKey) || "minglish";
            var modelName = (options && options.model) || "small";
            var wpp = String((options && options.wordsPerPopup) || 3);
            var engine = (options && options.engine) || "local";
            var apiKey = (options && options.apiKey) || "";

            var pyExe = resolvePythonExe();
            var ffmpegDir = "C:\\Users\\ganes\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin";
            var env = Object.assign({}, process.env);
            env.PYTHONIOENCODING = "utf-8";
            env.PATH = ffmpegDir + path.delimiter + path.dirname(pyExe) + path.delimiter + (env.PATH || "");

            var args = [
                scriptPath,
                mediaPath,
                "--lang", langKey,
                "--model", modelName,
                "--wpp", wpp,
                "--engine", engine
            ];
            if (apiKey) {
                args.push("--api-key", apiKey);
            }
            if (options && typeof options.inSec === "number" && options.inSec > 0) {
                args.push("--in-sec", String(options.inSec));
            }
            if (options && typeof options.outSec === "number" && options.outSec > 0) {
                args.push("--out-sec", String(options.outSec));
            }

            cp.execFile(pyExe, args, { maxBuffer: 1024 * 1024 * 64, env: env }, function (err, stdout, stderr) {
                if (stdout) {
                    try {
                        var parsed = JSON.parse(stdout.trim().split("\n").pop());
                        if (parsed && parsed.ok) {
                            resolve(parsed);
                            return;
                        }
                        if (parsed && parsed.error) {
                            reject(new Error(parsed.error));
                            return;
                        }
                    } catch (e) {}
                }
                reject(new Error((err && err.message) || stderr || "Whisper transcription failed."));
            });
        });
    }

    function renderStyledOverlay(sttResult, profile, options) {
        return new Promise(function (resolve, reject) {
            if (typeof require !== "function") {
                reject(new Error("Styled overlay rendering requires Premiere Pro CEP."));
                return;
            }
            var fs = require("fs");
            var path = require("path");
            var os = require("os");
            var cp = require("child_process");

            var scriptPath = resolveSttScriptPath();
            var renderScript = scriptPath ? path.join(path.dirname(scriptPath), "render_captions.py") : null;
            if (!renderScript || !fs.existsSync(renderScript)) {
                reject(new Error("Could not locate host/render_captions.py."));
                return;
            }

            var extRoot = path.resolve(path.dirname(renderScript), "..");
            var fontsDir = path.join(extRoot, "assets", "fonts");

            var tmpDir = path.join(os.tmpdir(), "TextLayr_Captions");
            if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
            var wordsJsonPath = path.join(tmpDir, "words_" + Date.now() + ".json");
            var profJsonPath = path.join(tmpDir, "prof_" + Date.now() + ".json");
            fs.writeFileSync(wordsJsonPath, JSON.stringify(sttResult), "utf8");
            fs.writeFileSync(profJsonPath, JSON.stringify(profile), "utf8");

            var pyExe = resolvePythonExe();
            var ffmpegDir = "C:\\Users\\ganes\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin";
            var env = Object.assign({}, process.env);
            env.PYTHONIOENCODING = "utf-8";
            env.PATH = ffmpegDir + path.delimiter + path.dirname(pyExe) + path.delimiter + (env.PATH || "");

            var width = String((options && options.width) || 1080);
            var height = String((options && options.height) || 1920);
            var fps = String((options && options.fps) || 30);
            var bgWordJson = JSON.stringify((options && options.bgWord) || {});

            cp.execFile(pyExe, [
                renderScript,
                wordsJsonPath,
                profJsonPath,
                "--width", width,
                "--height", height,
                "--fps", fps,
                "--fonts-dir", fontsDir,
                "--bg-word", bgWordJson
            ], { maxBuffer: 1024 * 1024 * 64, env: env }, function (err, stdout, stderr) {
                if (stdout) {
                    try {
                        var parsed = JSON.parse(stdout.trim().split("\n").pop());
                        if (parsed && parsed.ok) {
                            resolve(parsed);
                            return;
                        }
                        if (parsed && parsed.error) {
                            reject(new Error(parsed.error));
                            return;
                        }
                    } catch (e) {}
                }
                reject(new Error((err && err.message) || stderr || "Styled caption render failed."));
            });
        });
    }

    function exportEditableGraphicsXml(sttResult, profile, options) {
        return new Promise(function (resolve, reject) {
            if (typeof require !== "function") {
                reject(new Error("AutoCaptions XML requires Premiere Pro CEP."));
                return;
            }
            var fs = require("fs");
            var os = require("os");
            var path = require("path");
            var cp = require("child_process");

            var scriptPath = "";
            if (typeof global.CSInterface === "function" && global.SystemPath) {
                try {
                    var ext = new global.CSInterface().getSystemPath(global.SystemPath.EXTENSION);
                    if (ext) scriptPath = path.join(ext.replace(/^file:\/+/i, ""), "host", "autocaptions_xml.py");
                } catch (e) {}
            }
            if (!scriptPath || !fs.existsSync(scriptPath)) {
                var sttPath = resolveSttScriptPath();
                if (sttPath) scriptPath = path.join(path.dirname(sttPath), "autocaptions_xml.py");
            }
            if (!scriptPath || !fs.existsSync(scriptPath)) {
                reject(new Error("Could not locate host/autocaptions_xml.py"));
                return;
            }

            var tmpDir = path.join(os.tmpdir(), "TextLayr_Exports");
            if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
            var ts = Date.now();
            var sttJson = path.join(tmpDir, "ac_stt_" + ts + ".json");
            var profJson = path.join(tmpDir, "ac_prof_" + ts + ".json");
            fs.writeFileSync(sttJson, JSON.stringify(sttResult), "utf8");
            fs.writeFileSync(profJson, JSON.stringify(profile), "utf8");

            var w = String((options && options.width) || 1080);
            var h = String((options && options.height) || 1920);
            var fps = String((options && options.fps) || 30);
            var seqName = (options && options.seqName) || ("AutoCaptions (" + ((profile && profile.name) || "TextLayr") + ")");

            var pyExe = resolvePythonExe();
            var env = Object.assign({}, process.env);
            env.PYTHONIOENCODING = "utf-8";

            cp.execFile(pyExe, [
                scriptPath,
                sttJson,
                profJson,
                "--width", w,
                "--height", h,
                "--fps", fps,
                "--name", seqName
            ], { maxBuffer: 1024 * 1024 * 64, env: env }, function (err, stdout, stderr) {
                try { fs.unlinkSync(sttJson); } catch (e) {}
                try { fs.unlinkSync(profJson); } catch (e) {}
                if (stdout) {
                    try {
                        var parsed = JSON.parse(stdout.trim().split("\n").pop());
                        if (parsed && parsed.ok) {
                            resolve(parsed);
                            return;
                        }
                        if (parsed && parsed.error) {
                            reject(new Error(parsed.error));
                            return;
                        }
                    } catch (e) {}
                }
                reject(new Error((stderr || (err && err.message) || "AutoCaptions XML export failed").slice(-300)));
            });
        });
    }

    global.IndicCaptionEngine = {
        LANGUAGES: LANGUAGES,
        DEFAULT_SCRIPTS: DEFAULT_SCRIPTS,
        generateCaptions: generateCaptions,
        generateWithFreeAI: generateWithFreeAI,
        transcribeMediaFile: transcribeMediaFile,
        renderStyledOverlay: renderStyledOverlay,
        exportEditableGraphicsXml: exportEditableGraphicsXml,
        startSpeechCapture: startSpeechCapture
    };
})(window);
