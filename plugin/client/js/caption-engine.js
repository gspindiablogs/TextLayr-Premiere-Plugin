/**
 * TextLayr Studio — Caption Style Engine
 * Loads TextLayr JSON profiles, renders live word-by-word karaoke hover previews,
 * and bridges to TextLayr CLI / Premiere Pro SRT & profile export.
 */
(function (global) {
    "use strict";

    var PROFILE_FILES = [
        "bold-pop.json",
        "classic.json",
        "clean-subtitle.json",
        "editorial.json",
        "highlight-pill.json",
        "lower-third.json",
        "minimal.json",
        "word-by-word.json",
        "wordcaps-marker.json",
        "wordcaps-bar.json",
        "wordcaps-pop-in.json",
        "gradient-cyber.json",
        "gradient-sunset.json",
        "mix-desi.json",
        "gradient-emerald.json",
        "kinetic-hook-stack.json",
        "kinetic-neon-slam.json",
        "kinetic-tape-cutout.json",
        "kinetic-brush-feel.json",
        "kinetic-glow-lead.json",
        "kinetic-dual-mix.json"
    ];

    var SAMPLE_PHRASES = [
        ["WORD", "BY", "WORD"],
        ["CAPTIONS", "THAT", "POP"],
        ["READY", "TO", "EXPORT"]
    ];

    var activePreviewPhrase = null;
    var hoverAnimTimer = null;
    var wordOffsets = {};
    var manualWordIndex = 0;
    var bgWordConfig = { text: "", font: "Bebas Neue", style: "hollow", color: "#FF1E2D", opacity: 0.85 };

    function rgbaToCss(c, overrideAlpha) {
        if (!c) return "rgba(255,255,255,1)";
        var a = overrideAlpha !== undefined ? overrideAlpha : ((c.a !== undefined ? c.a : 255) / 255);
        return "rgba(" + (c.r || 0) + "," + (c.g || 0) + "," + (c.b || 0) + "," + a.toFixed(3) + ")";
    }

    function rgbToHex(c) {
        if (!c) return "#ffffff";
        function h(n) {
            var s = Math.max(0, Math.min(255, n || 0)).toString(16);
            return s.length === 1 ? "0" + s : s;
        }
        return "#" + h(c.r) + h(c.g) + h(c.b);
    }

    function hexToRgba(hex) {
        var clean = String(hex || "#ffffff").replace("#", "");
        if (clean.length === 3) {
            clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
        }
        return {
            r: parseInt(clean.slice(0, 2), 16) || 0,
            g: parseInt(clean.slice(2, 4), 16) || 0,
            b: parseInt(clean.slice(4, 6), 16) || 0,
            a: 255
        };
    }

    var USER_PRESETS_KEY = "textlayr_user_presets_v1";

    function resolveExtensionRoot() {
        if (typeof global.CSInterface === "function" && global.SystemPath) {
            try {
                var cs = new global.CSInterface();
                var extPath = cs.getSystemPath(global.SystemPath.EXTENSION);
                if (extPath) return extPath.replace(/^file:\/+/i, "");
            } catch (e) {}
        }
        if (typeof require === "function") {
            var path = require("path");
            if (typeof window !== "undefined" && window.location && window.location.pathname) {
                var locPath = decodeURIComponent(window.location.pathname).replace(/^\/([A-Za-z]:)/, "$1");
                if (locPath.toLowerCase().indexOf("index.html") !== -1) {
                    return path.resolve(path.dirname(locPath), "..");
                }
            }
            if (typeof __dirname === "string") {
                return path.resolve(__dirname, "..", "..");
            }
        }
        return "";
    }

    function getUserPresetsDir() {
        if (typeof require !== "function") return null;
        try {
            var path = require("path");
            var os = require("os");
            var appData = process.env.APPDATA || os.homedir();
            return path.join(appData, "TextLayrStudio", "user_presets");
        } catch (e) {
            return null;
        }
    }

    function loadUserSavedPresets() {
        var out = [];
        var seen = {};
        // 1. From localStorage
        try {
            var raw = global.localStorage && global.localStorage.getItem(USER_PRESETS_KEY);
            if (raw) {
                var arr = JSON.parse(raw);
                if (Array.isArray(arr)) {
                    arr.forEach(function (p) {
                        if (p && p.id && !seen[p.id]) {
                            seen[p.id] = true;
                            out.push(p);
                        }
                    });
                }
            }
        } catch (e) {}

        // 2. From disk (%APPDATA%/TextLayrStudio/user_presets)
        if (typeof require === "function") {
            try {
                var fs = require("fs");
                var path = require("path");
                var dir = getUserPresetsDir();
                if (dir && fs.existsSync(dir)) {
                    fs.readdirSync(dir).filter(function (f) { return f.toLowerCase().endsWith(".json"); }).forEach(function (f) {
                        try {
                            var p = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
                            if (p && p.id && !seen[p.id]) {
                                seen[p.id] = true;
                                out.push(p);
                            }
                        } catch (e) {}
                    });
                }
            } catch (e) {}
        }
        return out;
    }

    function saveUserPreset(profile) {
        if (!profile) return;
        if (!profile.id) profile.id = "user:" + Date.now();
        if (!profile.category) profile.category = "Custom";
        try {
            var existing = [];
            var raw = global.localStorage && global.localStorage.getItem(USER_PRESETS_KEY);
            if (raw) existing = JSON.parse(raw) || [];
            existing = existing.filter(function (p) { return p && p.id !== profile.id; });
            existing.unshift(profile);
            if (global.localStorage) {
                global.localStorage.setItem(USER_PRESETS_KEY, JSON.stringify(existing));
            }
        } catch (e) {}

        if (typeof require === "function") {
            try {
                var fs = require("fs");
                var path = require("path");
                var dir = getUserPresetsDir();
                if (dir) {
                    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
                    var safeName = profile.id.replace(/[^a-zA-Z0-9_-]/g, "_") + ".json";
                    fs.writeFileSync(path.join(dir, safeName), JSON.stringify(profile, null, 2), "utf8");
                }
            } catch (e) {}
        }
    }

    function appendAllPresetLibraries(baseList) {
        var userList = loadUserSavedPresets();
        var merged = userList.concat(baseList || []);
        if (global.CaptionPresetsTrendy) {
            merged = merged.concat(global.CaptionPresetsTrendy.getPresets());
        }
        if (global.CaptionPresetsTXTFX) {
            merged = merged.concat(global.CaptionPresetsTXTFX.getPresets());
        }
        if (global.CaptionPresetsTypeMax) {
            merged = merged.concat(global.CaptionPresetsTypeMax.getPresets());
        }
        if (global.CaptionPresets100) {
            merged = merged.concat(global.CaptionPresets100.getPresets());
        }
        if (global.CaptionPresetsMarathi) {
            merged = merged.concat(global.CaptionPresetsMarathi.getMarathiPresets());
        }
        if (global.CaptionPresetsMega) {
            merged = merged.concat(global.CaptionPresetsMega.getMegaPresets());
        }
        return merged;
    }

    function loadBuiltinProfiles() {
        var profiles = [];
        if (typeof require === "function") {
            try {
                var fs = require("fs");
                var path = require("path");
                var extRoot = resolveExtensionRoot();
                var baseDir = extRoot ? path.join(extRoot, "assets", "profiles") : "";
                if (baseDir && fs.existsSync(baseDir)) {
                    var files = fs.readdirSync(baseDir).filter(function (f) {
                        return f.toLowerCase().endsWith(".json");
                    });
                    files.forEach(function (file) {
                        try {
                            var raw = fs.readFileSync(path.join(baseDir, file), "utf8");
                            profiles.push(JSON.parse(raw));
                        } catch (e) {}
                    });
                    if (profiles.length > 0) {
                        return Promise.resolve(appendAllPresetLibraries(profiles));
                    }
                }
            } catch (e) {}
        }

        // Fallback via fetch (HTTP preview) — still guarantees all JS preset libraries load even if fetch fails!
        return Promise.all(PROFILE_FILES.map(function (file) {
            return fetch("../assets/profiles/" + file)
                .then(function (r) { return r.json(); })
                .catch(function () { return null; });
        })).then(function (list) {
            return appendAllPresetLibraries(list.filter(Boolean));
        }).catch(function () {
            return appendAllPresetLibraries([]);
        });
    }

    function applyStyleToContainer(container, profile, words, activeIndex, scaleFactor) {
        var style = (profile && profile.style) || {};
        var font = style.font || {};
        var text = style.text || {};
        var box = style.box || {};
        var hl = style.highlight || {};

        var sf = scaleFactor || 1;
        var minPx = sf >= 1 ? 23 : 14;
        var fontSizePx = Math.max(minPx, Math.round(((font.size_pct || 4.8) * 4.2) * sf));

        container.innerHTML = "";
        container.style.fontFamily = '"' + (font.family || "Inter") + '", sans-serif';
        container.style.fontSize = fontSizePx + "px";
        container.style.letterSpacing = ((font.letter_spacing || 0) * 0.05) + "em";
        container.style.textTransform = font.uppercase ? "uppercase" : "none";

        if (box.opacity && box.opacity > 0) {
            container.style.backgroundColor = rgbaToCss(box.color, box.opacity);
            container.style.borderRadius = box.rounded ? Math.round((box.radius_frac || 0.18) * fontSizePx) + "px" : "0px";
            container.style.padding = Math.round((box.padding_y || 0.2) * fontSizePx * 0.5) + "px " +
                Math.round((box.padding_x || 0.4) * fontSizePx * 0.5) + "px";
            if (box.border_width && box.border_width > 0) {
                container.style.border = "1px solid " + rgbaToCss(box.border_color);
            } else {
                container.style.border = "none";
            }
            if (box.shadow) {
                container.style.boxShadow = "0 4px 12px " + rgbaToCss(box.shadow_color, (box.shadow_opacity || 0.7) * 0.6);
            } else {
                container.style.boxShadow = "none";
            }
        } else {
            container.style.backgroundColor = "transparent";
            container.style.padding = "2px 4px";
            container.style.border = "none";
            container.style.boxShadow = "none";
        }

        // Text outline / shadow / glow (avoid -webkit-text-stroke on filled text: older Premiere CEF lacks paint-order and draws black stroke over white fill)
        var shadows = [];
        if (text.outline && text.outline.enabled) {
            var oc = rgbaToCss(text.outline.color, 0.92);
            shadows.push("0 0 2px " + oc, "0 1px 2px " + oc);
        }
        if (text.shadow && text.shadow.enabled) {
            shadows.push(sf >= 1 ? "0 3px 8px " + rgbaToCss(text.shadow.color, 0.85) : "0 2px 4px " + rgbaToCss(text.shadow.color, 0.8));
        }
        if (shadows.length === 0) {
            shadows.push("0 2px 5px rgba(0,0,0,0.85)");
        }
        var dimShadowCss = shadows.join(", ");
        var activeShadows = shadows.slice();
        if (text.glow && text.glow.enabled) {
            activeShadows.push("0 0 " + (sf >= 1 ? "12px " : "6px ") + rgbaToCss(text.glow.color, 0.78));
            activeShadows.push("0 0 " + (sf >= 1 ? "26px " : "12px ") + rgbaToCss(text.glow.color, 0.45));
        }
        var activeShadowCss = activeShadows.join(", ");

        var layout = style.layout || {};
        if (layout.overlap_stack && words.length >= 2) {
            var stack = document.createElement("div");
            stack.className = "caption-overlap-stack";

            var bgWord = document.createElement("span");
            bgWord.className = "caption-overlap-bg";
            bgWord.textContent = String(words[0]).toUpperCase();
            bgWord.style.fontFamily = '"' + (font.family || "Bebas Neue") + '", "Noto Sans Devanagari", sans-serif';
            bgWord.style.fontWeight = "700";
            bgWord.style.fontSize = Math.round(fontSizePx * 1.45) + "px";
            bgWord.style.color = "transparent";
            bgWord.style.webkitTextStroke = (sf >= 1 ? "1.6px " : "1.1px ") + (text.hollow_color || "#FF1E2D");

            var fgWord = document.createElement("span");
            fgWord.className = "caption-overlap-fg";
            fgWord.textContent = words[1];
            fgWord.style.fontFamily = '"' + (font.mix_family || "Kaushan Script") + '", "Kalam", "Noto Sans Devanagari", cursive';
            fgWord.style.fontWeight = "400";
            fgWord.style.fontSize = Math.round(fontSizePx * 1.15) + "px";
            if (text.gradient) {
                fgWord.style.backgroundImage = text.gradient;
                fgWord.style.webkitBackgroundClip = "text";
                fgWord.style.backgroundClip = "text";
                fgWord.style.webkitTextFillColor = "transparent";
                fgWord.style.filter = "drop-shadow(0 3px 8px rgba(0,0,0,0.95))";
            } else {
                fgWord.style.color = rgbaToCss(text.highlight);
                fgWord.style.textShadow = "0 3px 10px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.9)";
            }

            stack.appendChild(bgWord);
            stack.appendChild(fgWord);
            container.appendChild(stack);
            return;
        }

        var targetParent = container;
        if (bgWordConfig.text && sf >= 0.9) {
            container.style.position = "relative";
            var bgSpan = document.createElement("span");
            bgSpan.className = "caption-bg-abs";
            bgSpan.textContent = bgWordConfig.text;
            bgSpan.style.fontFamily = '"' + (bgWordConfig.font || "Bebas Neue") + '", "Noto Sans Devanagari", sans-serif';
            bgSpan.style.fontWeight = "700";
            bgSpan.style.fontSize = Math.round(fontSizePx * 1.55) + "px";
            bgSpan.style.opacity = String(bgWordConfig.opacity !== undefined ? bgWordConfig.opacity : 0.85);
            if (bgWordConfig.style === "solid") {
                bgSpan.style.color = bgWordConfig.color || "#FF1E2D";
                bgSpan.style.webkitTextStroke = "0px";
            } else {
                bgSpan.style.color = "transparent";
                bgSpan.style.webkitTextStroke = "1.6px " + (bgWordConfig.color || "#FF1E2D");
            }
            container.appendChild(bgSpan);

            var fgWrap = document.createElement("div");
            fgWrap.className = "caption-fg-layer";
            container.appendChild(fgWrap);
            targetParent = fgWrap;
        }

        function splitGraphemes(str) {
            if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
                var seg = new Intl.Segmenter("mr", { granularity: "grapheme" });
                return Array.from(seg.segment(str), function (s) { return s.segment; });
            }
            return Array.from(str);
        }

        var motionMode = (style.motion && style.motion.popup) || "pop";
        var isATMotion = motionMode.indexOf("at-") === 0;
        var isLetterMotion = isATMotion || motionMode === "letter-reveal" || motionMode === "letter-slice" || motionMode === "letter-3d";
        var globalCharIdx = 0;

        words.forEach(function (w, idx) {
            var span = document.createElement("span");
            span.className = "caption-word";
            var wordStr = font.uppercase ? w.toUpperCase() : w;
            var isActive = idx === activeIndex;

            if (Array.isArray(font.per_word_fonts) && font.per_word_fonts.length > 0) {
                var pf = font.per_word_fonts[idx % font.per_word_fonts.length];
                span.style.fontFamily = '"' + pf + '", "Noto Sans Devanagari", sans-serif';
                if (pf === "Libre Baskerville" || pf === "VesperLibre") {
                    span.style.fontStyle = (idx % 2 === 1) ? "italic" : "normal";
                }
            } else if (isActive && font.mix_family) {
                span.style.fontFamily = '"' + font.mix_family + '", "Noto Sans Devanagari", sans-serif';
                if (font.mix_italic) span.style.fontStyle = "italic";
            } else if (!isActive && idx % 3 === 2 && font.third_family) {
                span.style.fontFamily = '"' + font.third_family + '", "Noto Sans Devanagari", sans-serif';
            } else {
                span.style.fontFamily = '"' + (font.family || "Inter") + '", "Noto Sans Devanagari", sans-serif';
            }

            span.style.fontWeight = (isActive ? font.active_bold : font.dim_bold) ? "800" : "400";
            if (isActive && font.emphasis_italic) {
                span.style.fontStyle = "italic";
            }

            // 3D Extrude layered text-shadow (scaled cleanly for thumbnails vs stage)
            var wordShadow = isActive ? activeShadowCss : dimShadowCss;
            if (text.extrude_3d) {
                var ec = text.extrude_color || "#111118";
                if (sf >= 1) {
                    wordShadow = [
                        "1px 1px 0 " + ec,
                        "2px 2px 0 " + ec,
                        "3px 3px 0 " + ec,
                        "0 6px 12px rgba(0,0,0,0.75)"
                    ].join(", ");
                } else {
                    wordShadow = "1px 1px 0 " + ec + ", 0 2px 4px rgba(0,0,0,0.75)";
                }
            }

            if (text.hollow && !isActive) {
                span.style.color = "transparent";
                span.style.webkitTextStroke = (sf >= 1 ? "1.5px " : "1px ") + (text.hollow_color || "#FF2A2A");
                span.style.textShadow = "none";
                span.style.filter = "none";
            } else if (Array.isArray(text.multi_colors) && text.multi_colors.length > 0) {
                span.style.color = text.multi_colors[idx % text.multi_colors.length];
                span.style.webkitTextStroke = "0px";
                span.style.textShadow = wordShadow;
                span.style.filter = "none";
            } else if (isActive && text.gradient && !(hl.pill && hl.pill.enabled)) {
                span.style.backgroundImage = text.gradient;
                span.style.webkitBackgroundClip = "text";
                span.style.backgroundClip = "text";
                span.style.webkitTextFillColor = "transparent";
                span.style.color = "transparent";
                span.style.webkitTextStroke = "0px";
                span.style.textShadow = "none";
                var glowFilter = (text.glow && text.glow.enabled)
                    ? (" drop-shadow(0 0 6px " + rgbaToCss(text.glow.color, 0.45) + ")")
                    : "";
                span.style.filter = "drop-shadow(0 1px 1px rgba(0,0,0,0.95)) drop-shadow(0 2px 4px rgba(0,0,0,0.85))" + glowFilter;
            } else {
                span.style.color = isActive ? rgbaToCss(text.highlight) : rgbaToCss(text.dim);
                span.style.webkitTextStroke = "0px";
                if (isActive && hl.pill && hl.pill.enabled) {
                    span.style.textShadow = "none";
                } else {
                    span.style.textShadow = wordShadow;
                }
                span.style.filter = "none";
            }

            var wOff = wordOffsets[idx] || { x: 0, y: 0, rot: 0, scale: 1 };
            var baseScale = (isActive && hl.scale && hl.scale !== 1) ? hl.scale : 1;
            var totalScale = (baseScale * (wOff.scale || 1)).toFixed(3);
            var rotDeg = (isActive && hl.pill && hl.pill.enabled && hl.pill.tilt_deg) ? hl.pill.tilt_deg : 0;
            rotDeg += (wOff.rot || 0);

            if (wOff.x || wOff.y || rotDeg || totalScale !== "1.000") {
                span.style.transform = "translate(" + (wOff.x || 0) + "px, " + (wOff.y || 0) + "px) rotate(" + rotDeg + "deg) scale(" + totalScale + ")";
            }

            if (isActive && hl.pill && hl.pill.enabled) {
                span.style.backgroundColor = rgbaToCss(hl.pill.color);
                span.style.padding = hl.pill.sharp ? "2px 10px" : "1px 6px";
                span.style.borderRadius = hl.pill.sharp ? "1px" : "5px";
                if (hl.pill.tilt_deg) {
                    span.style.boxShadow = "0 6px 14px rgba(0,0,0,0.72)";
                }
            }
            if (isActive && hl.underline && hl.underline.enabled) {
                span.style.borderBottom = "2px solid " + rgbaToCss(hl.underline.color);
            }

            if (isLetterMotion && (sf >= 0.9 || motionMode === "letter-slice")) {
                var chars = splitGraphemes(wordStr);
                chars.forEach(function (ch) {
                    var chSpan = document.createElement("span");
                    chSpan.className = "caption-letter" +
                        (isATMotion ? (" " + motionMode) : "") +
                        (motionMode === "letter-3d" ? " letter-3d" : "") +
                        (motionMode === "letter-slice" ? " letter-slice" : "");
                    chSpan.textContent = ch;
                    chSpan.style.animationDelay = (sf >= 0.9 ? (globalCharIdx * 42) : 0) + "ms";
                    if (sf < 0.9) {
                        chSpan.style.opacity = "1";
                        chSpan.style.animation = "none";
                    }
                    span.appendChild(chSpan);
                    globalCharIdx++;
                });
            } else {
                span.textContent = wordStr;
            }

            targetParent.appendChild(span);
        });
    }

    function stopHoverPreview() {
        if (hoverAnimTimer) {
            clearInterval(hoverAnimTimer);
            hoverAnimTimer = null;
        }
    }

    function startHoverPreview(stageBox, profile, onWordStep) {
        stopHoverPreview();
        var wordsPerPopup = Math.max(1, Math.min(6, (profile.grouping && profile.grouping.words_per_popup) || 3));
        var sourceWords = activePreviewPhrase || profile.sampleWords || SAMPLE_PHRASES[0];
        var phrase = sourceWords.slice(0, wordsPerPopup);
        if (wordsPerPopup > phrase.length) {
            phrase = sourceWords.concat(["CAPTIONS", "LOOK", "GREAT"]).slice(0, wordsPerPopup);
        }

        var wordIdx = 0;
        var motion = (profile.style && profile.style.motion && profile.style.motion.popup) || "pop";

        var ALL_ANIM_CLASSES = [
            "anim-slam", "anim-tape-slap", "anim-brush-swipe", "anim-glitch-flicker",
            "anim-stagger-bounce", "anim-3d-flip", "anim-3d-cube", "anim-3d-extrude",
            "anim-3d-swing", "anim-3d-depth-pop", "anim-elastic-wave", "anim-kinetic-zoom"
        ];

        function triggerMotion(idx) {
            ALL_ANIM_CLASSES.forEach(function (c) { stageBox.classList.remove(c); });
            void stageBox.offsetWidth;
            if (ALL_ANIM_CLASSES.indexOf("anim-" + motion) !== -1) {
                stageBox.classList.add("anim-" + motion);
            } else if (idx === 0) {
                if (motion === "pop") {
                    stageBox.style.transform = "scale(0.88)";
                    requestAnimationFrame(function () { stageBox.style.transform = "scale(1)"; });
                } else if (motion === "slide") {
                    stageBox.style.transform = "translateY(8px)";
                    requestAnimationFrame(function () { stageBox.style.transform = "translateY(0)"; });
                } else if (motion === "fade") {
                    stageBox.style.opacity = "0.2";
                    requestAnimationFrame(function () { stageBox.style.opacity = "1"; });
                }
            }
        }

        function renderStep() {
            applyStyleToContainer(stageBox, profile, phrase, wordIdx, 1.05);
            triggerMotion(wordIdx);
            if (typeof onWordStep === "function") {
                onWordStep(wordIdx, phrase[wordIdx], motion);
            }
            wordIdx = (wordIdx + 1) % phrase.length;
        }

        renderStep();
        hoverAnimTimer = setInterval(renderStep, 420);
    }

    function renderManualWord(stageBox, profile, wordIdx) {
        stopHoverPreview();
        var wordsPerPopup = Math.max(1, Math.min(6, (profile.grouping && profile.grouping.words_per_popup) || 3));
        var sourceWords = activePreviewPhrase || SAMPLE_PHRASES[0];
        var phrase = sourceWords.slice(0, wordsPerPopup);
        if (wordsPerPopup > phrase.length) {
            phrase = sourceWords.concat(["CAPTIONS", "LOOK", "GREAT"]).slice(0, wordsPerPopup);
        }
        manualWordIndex = ((wordIdx % phrase.length) + phrase.length) % phrase.length;
        applyStyleToContainer(stageBox, profile, phrase, manualWordIndex, 1.05);
        return { index: manualWordIndex, total: phrase.length, word: phrase[manualWordIndex], offset: wordOffsets[manualWordIndex] || { x: 0, y: 0, rot: 0, scale: 1 } };
    }

    function writeTempProfileJson(profile) {
        if (typeof require !== "function") return null;
        var fs = require("fs");
        var path = require("path");
        var os = require("os");
        var dir = path.join(os.tmpdir(), "TextLayr_Profiles");
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        var filePath = path.join(dir, (profile.id || "custom").replace(/[^a-zA-Z0-9_-]/g, "_") + ".json");
        fs.writeFileSync(filePath, JSON.stringify(profile, null, 2), "utf8");
        return filePath;
    }

    function writeSampleSrt(profile) {
        if (typeof require !== "function") return null;
        var fs = require("fs");
        var path = require("path");
        var os = require("os");
        var dir = path.join(os.tmpdir(), "TextLayr_Captions");
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        var safeName = (profile.name || "TextLayr").replace(/[^a-zA-Z0-9_-]/g, "_");
        var srtPath = path.join(dir, safeName + "_captions.srt");
        var srtContent = [
            "1",
            "00:00:00,000 --> 00:00:01,500",
            "Word by word captions",
            "",
            "2",
            "00:00:01,500 --> 00:00:03,200",
            "Styled with " + (profile.name || "TextLayr"),
            ""
        ].join("\r\n");
        fs.writeFileSync(srtPath, srtContent, "utf8");
        return srtPath;
    }

    global.TextLayrCaptions = {
        loadBuiltinProfiles: loadBuiltinProfiles,
        applyStyleToContainer: applyStyleToContainer,
        startHoverPreview: startHoverPreview,
        stopHoverPreview: stopHoverPreview,
        rgbToHex: rgbToHex,
        hexToRgba: hexToRgba,
        writeTempProfileJson: writeTempProfileJson,
        writeSampleSrt: writeSampleSrt,
        saveUserPreset: saveUserPreset,
        setPreviewPhrase: function (words) { activePreviewPhrase = Array.isArray(words) && words.length ? words : null; },
        renderManualWord: renderManualWord,
        setWordOffset: function (idx, off) { wordOffsets[idx] = off; },
        resetWordOffsets: function () { wordOffsets = {}; },
        setBgWordConfig: function (cfg) { bgWordConfig = Object.assign({}, bgWordConfig, cfg || {}); },
        getBgWordConfig: function () { return Object.assign({}, bgWordConfig); }
    };
})(window);
