/**
 * TextLayr Studio — 1,050+ Mega Caption Presets Generator
 * Combines jasudev/AnimateText animations, per-word multi-colors,
 * Serif + Sans-Serif typography mixes, D:\fonts display/script fonts,
 * and Marathi Google Fonts.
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

    var AT_MOTIONS = [
        { key: "at-chain", label: "Chain" },
        { key: "at-chime", label: "Chime" },
        { key: "at-curtain", label: "Curtain" },
        { key: "at-drop", label: "Drop" },
        { key: "at-hang", label: "Hang" },
        { key: "at-paper", label: "Paper" },
        { key: "at-spring", label: "Spring" },
        { key: "at-twist", label: "Twist" },
        { key: "at-blur", label: "Blur" },
        { key: "at-typo", label: "Typo" },
        { key: "letter-slice", label: "Slice" },
        { key: "letter-3d", label: "3D Letter" }
    ];

    var SERIF_FONTS = ["Libre Baskerville", "VesperLibre", "Eczar", "TiroDevanagariMarathi", "RozhaOne"];
    var SANS_FONTS = ["Bebas Neue", "Oswald", "Inter", "Poppins", "Rajdhani", "Teko", "Khand"];
    var MARATHI_FONTS = ["BakbakOne", "Baloo2", "Kalam", "Modak", "YatraOne", "Tillana", "Sarpanch"];

    var MULTI_COLOR_ROWS = [
        ["#FFFFFF", "#FFD000", "#00F5FF", "#FF2E63"],
        ["#FF9933", "#FFFFFF", "#00F5A0", "#FFE066"],
        ["#FF3DF0", "#00F5FF", "#C6FF00", "#FF5E00"],
        ["#F8FAFC", "#38BDF8", "#FACC15", "#FB7185"],
        ["#FFE680", "#FF4D6D", "#80FFDB", "#A855F7"],
        ["#FFFFFF", "#FF1E2D", "#FFFFFF", "#FFB800"],
        ["#E2FF70", "#00F5A0", "#FFFFFF", "#38BDF8"]
    ];

    var SAMPLE_ROWS = [
        ["MAKE", "EVERY", "WORD", "POP"],
        ["एकदम", "कडक", "Viral", "Reels"],
        ["SERIF", "Meets", "SANS", "Style"],
        ["आज", "आपण", "बघणार", "आहोत"],
        ["CREATE", "Your", "Own", "STORY"]
    ];

    function getMegaPresets() {
        var list = [];
        var dfonts = (Array.isArray(global.DFONTS_LIST) && global.DFONTS_LIST.length > 0)
            ? global.DFONTS_LIST
            : ["Bebas Neue", "Kaushan Script", "Oswald"];

        var idx = 0;
        // 12 motions * 7 multi-color rows * 13 font-mix combos = 1,092 unique presets!
        for (var m = 0; m < AT_MOTIONS.length; m++) {
            for (var c = 0; c < MULTI_COLOR_ROWS.length; c++) {
                for (var f = 0; f < 13; f++) {
                    idx++;
                    var mot = AT_MOTIONS[m];
                    var colors = MULTI_COLOR_ROWS[c];
                    var serif = SERIF_FONTS[(f + m) % SERIF_FONTS.length];
                    var sans = SANS_FONTS[(f + c) % SANS_FONTS.length];
                    var marathi = MARATHI_FONTS[(f + m + c) % MARATHI_FONTS.length];
                    var dfont = dfonts[(idx * 3) % dfonts.length];

                    var modeType = f % 4;
                    var perWordFonts;
                    var category;
                    var sample;

                    if (modeType === 0) {
                        // Serif + Sans-Serif Row Mix
                        perWordFonts = [sans, serif, sans, serif];
                        category = "Serif × Sans";
                        sample = SAMPLE_ROWS[2];
                    } else if (modeType === 1) {
                        // D:\fonts + Sans + Script Row Mix
                        perWordFonts = [dfont, sans, "Kaushan Script", dfont];
                        category = "D:\\fonts Mix";
                        sample = SAMPLE_ROWS[4];
                    } else if (modeType === 2) {
                        // Marathi Google Font + Minglish + D:\fonts Mix
                        perWordFonts = [marathi, dfont, sans, marathi];
                        category = "Minglish Mix";
                        sample = SAMPLE_ROWS[1];
                    } else {
                        // AnimateText Multi-Color Row
                        perWordFonts = [sans, "Kaushan Script", serif, marathi];
                        category = (idx % 2 === 0) ? "AnimateText" : "Multi-Color";
                        sample = SAMPLE_ROWS[idx % SAMPLE_ROWS.length];
                    }

                    list.push({
                        schema: 1,
                        id: "mega-" + idx + "-" + mot.key,
                        name: mot.label + " " + sans.split(" ")[0] + " #" + idx,
                        category: category,
                        sampleWords: sample,
                        description: mot.label + " • " + perWordFonts[0] + " × " + perWordFonts[1],
                        style: {
                            font: {
                                family: perWordFonts[0],
                                per_word_fonts: perWordFonts,
                                size_pct: 4.9 + ((idx % 3) * 0.25),
                                active_bold: true,
                                dim_bold: true,
                                uppercase: modeType === 0,
                                letter_spacing: 0.1
                            },
                            text: {
                                highlight: hexRgb(colors[1]),
                                dim: hexRgb(colors[0]),
                                multi_colors: colors,
                                opacity: 1.0,
                                outline: { enabled: true, color: hexRgb("#000000"), width: 0.09 },
                                shadow: { enabled: true, color: { r: 0, g: 0, b: 0, a: 230 } },
                                glow: { enabled: (idx % 3 === 0), color: hexRgb(colors[1]), radius: 0.12 }
                            },
                            box: {
                                color: hexRgb("#101016"),
                                opacity: (idx % 5 === 0) ? 0.65 : 0.0,
                                rounded: true,
                                radius_frac: 0.18,
                                padding_x: 0.45,
                                padding_y: 0.2
                            },
                            layout: { position_pct: 72.0, max_lines: 2 },
                            highlight: { scale: 1.1, pill: { enabled: false }, underline: { enabled: (idx % 7 === 0), color: hexRgb(colors[2]) } },
                            motion: { popup: mot.key, exit: "fade", duration_ms: 220 }
                        },
                        grouping: { words_per_popup: 4 }
                    });
                }
            }
        }
        return list;
    }

    global.CaptionPresetsMega = {
        getMegaPresets: getMegaPresets
    };
})(window);
