/**
 * TextLayr Studio — 100+ Marathi & Minglish Mix Caption Presets
 * Uses local Marathi Google Fonts from D:\मराठी गुगल फोन्ट (copied to assets/fonts/marathi)
 * paired with modern 3D & kinetic animations.
 */
(function (global) {
    "use strict";

    function hexRgb(hex) {
        var c = hex.replace("#", "");
        var r = parseInt(c.slice(0, 2), 16);
        var g = parseInt(c.slice(2, 4), 16);
        var b = parseInt(c.slice(4, 6), 16);
        return {
            r: isNaN(r) ? 255 : r,
            g: isNaN(g) ? 255 : g,
            b: isNaN(b) ? 255 : b,
            a: 255
        };
    }

    var MARATHI_FONTS = [
        "BakbakOne", "Baloo2", "Khand", "Modak", "RozhaOne", "Teko",
        "Tillana", "Kalam", "YatraOne", "GajrajOne", "Jaini",
        "TiroDevanagariMarathi", "VesperLibre", "Sarpanch", "Poppins",
        "Rajdhani", "Alkatra", "Amita", "Akshar", "Gotu", "Eczar", "NotoSansDevanagari"
    ];

    var MINGLISH_MIX_FONTS = [
        "Montserrat", "Poppins", "Bebas Neue", "Oswald", "Nunito", "Inter", "Kaushan Script"
    ];

    var MARATHI_PALETTES = [
        { name: "Bhagwa", hl: "#FFB703", dim: "#FFFFFF", grad: "linear-gradient(180deg, #FFE680 0%, #FF9933 100%)", cat: "Marathi" },
        { name: "Puneri", hl: "#FF4D6D", dim: "#FFFFFF", grad: "linear-gradient(180deg, #FFF066 0%, #FF4D6D 100%)", cat: "Marathi" },
        { name: "Mumbai", hl: "#5CE1E6", dim: "#FFFFFF", grad: "linear-gradient(180deg, #80FFDB 0%, #5CE1E6 55%, #FF6BFF 100%)", cat: "Minglish Mix" },
        { name: "Sahyadri", hl: "#6EE7B7", dim: "#FFFFFF", grad: "linear-gradient(180deg, #E2FF70 0%, #00F5A0 100%)", cat: "Marathi" },
        { name: "Rajmudra", hl: "#FFD700", dim: "#FFFBEB", grad: "linear-gradient(180deg, #FFFFFF 0%, #FFD700 65%, #FF8C00 100%)", cat: "Marathi" },
        { name: "Minglish Tape", hl: "#0D0D10", dim: "#FFFFFF", grad: "", pill: true, pillColor: "#F4F4F6", tiltDeg: 2.5, sharpPill: true, cat: "Minglish Mix" }
    ];

    var MOTIONS = [
        "3d-flip", "3d-cube", "3d-extrude", "3d-swing", "3d-depth-pop",
        "elastic-wave", "kinetic-zoom", "slam", "tape-slap", "brush-swipe"
    ];

    var SAMPLE_SETS = [
        ["आज", "आपण", "बघणार"],
        ["एकदम", "कडक", "Reels"],
        ["Namaskar", "मित्रांनो", "Viral"],
        ["मराठी", "Minglish", "Style"],
        ["विषय", "खोल", "आहे!"]
    ];

    function getMarathiPresets() {
        var list = [];
        var idx = 0;

        for (var f = 0; f < MARATHI_FONTS.length; f++) {
            for (var p = 0; p < MARATHI_PALETTES.length; p++) {
                // 22 * 5 = 110 presets (skipping 1 combo on last few to keep ~110 crisp)
                if (p === 5 && f % 2 === 1) continue;

                idx++;
                var fontFam = MARATHI_FONTS[f];
                var pal = MARATHI_PALETTES[p];
                var isMinglish = (p % 2 === 1) || pal.cat === "Minglish Mix";
                var mixFam = isMinglish ? MINGLISH_MIX_FONTS[(f + p) % MINGLISH_MIX_FONTS.length] : "";
                var motion = MOTIONS[(f + p) % MOTIONS.length];
                var is3D = motion.indexOf("3d-") === 0;
                var sampleWords = SAMPLE_SETS[idx % SAMPLE_SETS.length];

                list.push({
                    schema: 1,
                    id: "mr-preset-" + idx + "-" + fontFam.toLowerCase(),
                    name: pal.name + " " + fontFam + (isMinglish ? " Mix" : ""),
                    category: isMinglish ? "Minglish Mix" : "Marathi",
                    sampleWords: sampleWords,
                    description: (isMinglish ? "Marathi + Minglish" : "Marathi") + " • " + fontFam + " • " + motion,
                    style: {
                        font: {
                            family: fontFam,
                            mix_family: mixFam,
                            mix_italic: mixFam === "Libre Baskerville",
                            size_pct: 5.2 + ((idx % 3) * 0.3),
                            active_bold: true,
                            dim_bold: true,
                            uppercase: false,
                            letter_spacing: 0.05
                        },
                        text: {
                            highlight: hexRgb(pal.hl),
                            dim: hexRgb(pal.dim),
                            gradient: pal.grad || "",
                            extrude_3d: is3D,
                            extrude_color: "#09090D",
                            opacity: 1.0,
                            outline: { enabled: !pal.pill, color: hexRgb("#000000"), width: 0.09 },
                            shadow: { enabled: true, color: { r: 0, g: 0, b: 0, a: 230 } },
                            glow: { enabled: (idx % 3 === 0), color: hexRgb(pal.hl), radius: 0.14 }
                        },
                        box: {
                            color: hexRgb("#14121C"),
                            opacity: (idx % 4 === 0 && !pal.pill) ? 0.68 : 0.0,
                            rounded: true,
                            radius_frac: 0.2,
                            padding_x: 0.45,
                            padding_y: 0.22
                        },
                        layout: { position_pct: 72.0, max_lines: 2 },
                        highlight: {
                            scale: 1.12,
                            pill: {
                                enabled: Boolean(pal.pill),
                                color: hexRgb(pal.pillColor || "#EBEBED"),
                                tilt_deg: pal.tiltDeg || 0,
                                sharp: Boolean(pal.sharpPill)
                            },
                            underline: { enabled: false }
                        },
                        motion: { popup: motion, exit: "pop", duration_ms: 210 }
                    },
                    grouping: { words_per_popup: 3 }
                });
            }
        }
        return list;
    }

    global.CaptionPresetsMarathi = {
        MARATHI_FONTS: MARATHI_FONTS,
        getMarathiPresets: getMarathiPresets
    };
})(window);
