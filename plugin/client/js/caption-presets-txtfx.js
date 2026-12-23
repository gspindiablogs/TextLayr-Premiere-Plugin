/**
 * TextLayr Studio — TXTFX Premium (22 After Effects Lyrics/Caption Styles)
 * Ported from TXTFX Plugin for After Effects (TXT 1 .. TXT 22)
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

    var TXTFX_SPECS = [
        { id: 1,  name: "TXTFX 01 • Cyan Pop",         font: "Arial Bold",                mix: "Inter-Bold",              colors: ["#FFFFFF", "#00B8FF", "#FFFFFF"], glow: "#00B8FF", motion: "pop-scale", upper: true,  desc: "Bold white stack with electric cyan center highlight" },
        { id: 2,  name: "TXTFX 02 • Crimson Slam",     font: "Impact",                    mix: "Anton",                   colors: ["#FFFFFF", "#E60000", "#FFFFFF"], glow: "#E60000", motion: "at-drop",   upper: true,  desc: "Condensed impact stack with crimson hero word" },
        { id: 3,  name: "TXTFX 03 • Italic Rush",      font: "Inter-ExtraBoldItalic",     mix: "Inter-ExtraBoldItalic",   colors: ["#FFFFFF", "#EF1010", "#FFFFFF"], glow: "#EF1010", motion: "at-spring", upper: true,  desc: "Extra-bold italic with red kinetic punch" },
        { id: 4,  name: "TXTFX 04 • Ghost Stack",      font: "Akira Expanded Super Bold", mix: "Inter-Bold",              colors: ["#FFFFFF", "#E2E8F0", "#FFFFFF"], glow: "#FFFFFF", motion: "at-curtain",upper: true,  desc: "Akira Expanded stack with giant ghost watermark", bgWord: "LYRICS" },
        { id: 5,  name: "TXTFX 05 • Red × Script",     font: "Impact",                    mix: "Sloop-ScriptThree",       colors: ["#EF1010", "#FFFFFF", "#EF1010"], glow: "#EF1010", motion: "at-chime",  upper: false, desc: "Bold red headline paired with Sloop Script flourish" },
        { id: 6,  name: "TXTFX 06 • Cobalt Glow",      font: "Akira Expanded Super Bold", mix: "Akira Expanded Super Bold",colors: ["#FFFFFF", "#1E3AFF", "#FFFFFF"], glow: "#2E5BFF", motion: "at-blur",   upper: true,  desc: "Wide Akira Expanded with glowing cobalt blue center" },
        { id: 7,  name: "TXTFX 07 • Ember Script",     font: "Anton",                     mix: "Sloop-ScriptThree",       colors: ["#E60000", "#FFFFFF", "#FF4D4D"], glow: "#E60000", motion: "at-paper",  upper: false, desc: "Glowing red Anton with delicate script accent" },
        { id: 8,  name: "TXTFX 08 • Neon Serif Mix",   font: "Playfair Display Black",    mix: "Sloop-ScriptThree",       colors: ["#E60000", "#D91BFF", "#2E5BFF"], glow: "#D91BFF", motion: "at-twist",  upper: false, desc: "Playfair serif + glowing neon magenta/blue script" },
        { id: 9,  name: "TXTFX 09 • Electric Impact",  font: "Impact",                    mix: "Inter-Bold",              colors: ["#FFFFFF", "#2E5BFF", "#FFFFFF"], glow: "#2E5BFF", motion: "pop-scale", upper: true,  desc: "Tight Impact stack with glowing electric blue lead" },
        { id: 10, name: "TXTFX 10 • Magenta Dual",     font: "Anton",                     mix: "Impact",                  colors: ["#D91BFF", "#FFFFFF", "#D91BFF"], glow: "#D91BFF", motion: "at-spring", upper: true,  desc: "Neon magenta + crisp white dual-tone glow" },
        { id: 11, name: "TXTFX 11 • Editorial Crimson",font: "Playfair Display Black",    mix: "Playfair Display Black",  colors: ["#FFFFFF", "#D90000", "#FFFFFF"], glow: "#D90000", motion: "at-typo",   upper: false, desc: "High-contrast Playfair serif with crimson focal word" },
        { id: 12, name: "TXTFX 12 • Solar Gold",       font: "Impact",                    mix: "Anton",                   colors: ["#FFD400", "#E60000", "#FFD400"], glow: "#FF8800", motion: "at-drop",   upper: true,  desc: "Vibrant yellow-gold top with crimson energy" },
        { id: 13, name: "TXTFX 13 • Acid Green",       font: "Impact",                    mix: "Inter-Bold",              colors: ["#FFFFFF", "#00FF1A", "#FFFFFF"], glow: "#00FF1A", motion: "pop-scale", upper: true,  desc: "Clean white stack with neon acid-green punch" },
        { id: 14, name: "TXTFX 14 • Akira Toxic",      font: "Akira Expanded Super Bold", mix: "Lato-BlackItalic",        colors: ["#FFFFFF", "#1BFF2E", "#FFFFFF"], glow: "#1BFF2E", motion: "letter-slice", upper: true, desc: "Wide Akira white base with glowing neon green overlay" },
        { id: 15, name: "TXTFX 15 • Luxury Serif",     font: "Playfair Display Black",    mix: "Sloop-ScriptThree",       colors: ["#FFFFFF", "#F8FAFC", "#B91C1C"], glow: "#991B1B", motion: "at-curtain",upper: false, desc: "Editorial white Playfair with deep crimson script" },
        { id: 16, name: "TXTFX 16 • Amber Gold",       font: "Impact",                    mix: "Sloop-ScriptThree",       colors: ["#D97706", "#F59E0B", "#FFFFFF"], glow: "#F59E0B", motion: "at-chime",  upper: false, desc: "Warm metallic amber Impact with gold script" },
        { id: 17, name: "TXTFX 17 • Azure Script",     font: "Inter-ExtraBoldItalic",     mix: "Sloop-ScriptThree",       colors: ["#FFFFFF", "#1D6BFF", "#FFFFFF"], glow: "#1D6BFF", motion: "at-chain",  upper: false, desc: "Bold italic sans layered with electric blue script" },
        { id: 18, name: "TXTFX 18 • Hyper Violet",     font: "Impact",                    mix: "Inter-Bold",              colors: ["#D91BFF", "#FFFFFF", "#D91BFF"], glow: "#D91BFF", motion: "at-hang",   upper: true,  desc: "Neon purple/magenta Impact with crisp white center" },
        { id: 19, name: "TXTFX 19 • Bloodline",        font: "Impact",                    mix: "Anton",                   colors: ["#FFFFFF", "#EF1010", "#FFFFFF"], glow: "#EF1010", motion: "letter-3d", upper: true,  desc: "High-impact white & red overlapping lyric stack" },
        { id: 20, name: "TXTFX 20 • Crimson Overlay",  font: "Anton",                     mix: "Sloop-ScriptThree",       colors: ["#FFFFFF", "#EF1010", "#FFFFFF"], glow: "#EF1010", motion: "at-blur",   upper: false, desc: "Bold white Anton with glowing red script slash" },
        { id: 21, name: "TXTFX 21 • Indigo Tilt",      font: "Inter-ExtraBoldItalic",     mix: "Lato-BlackItalic",        colors: ["#FFFFFF", "#5B3BFF", "#FFFFFF"], glow: "#5B3BFF", motion: "at-twist",  upper: true,  desc: "Fast italic stack with deep indigo-violet highlight" },
        { id: 22, name: "TXTFX 22 • Ghost Italic",     font: "Inter-ExtraBoldItalic",     mix: "Inter-ExtraBoldItalic",   colors: ["#FFFFFF", "#E2E8F0", "#FFFFFF"], glow: "#FFFFFF", motion: "at-spring", upper: true,  desc: "Clean italic stack with subtle ghost backdrop", bgWord: "LYRICS" }
    ];

    function getPresets() {
        return TXTFX_SPECS.map(function (s) {
            return {
                id: "txtfx-" + s.id,
                name: s.name,
                category: "TXTFX Premium",
                badge: "PREMIUM",
                sampleWords: ["PLACE", "LYRICS", "HERE"],
                description: s.desc,
                style: {
                    font: {
                        family: s.font,
                        mix_family: s.mix,
                        per_word_fonts: [s.font, s.mix],
                        size_pct: 5.5,
                        active_bold: true,
                        dim_bold: true,
                        uppercase: s.upper,
                        letter_spacing: 0.12
                    },
                    text: {
                        highlight: hexRgb(s.colors[1]),
                        dim: hexRgb(s.colors[0]),
                        multi_colors: s.colors,
                        opacity: 1.0,
                        outline: { enabled: true, color: hexRgb("#000000"), width: 0.1 },
                        shadow: { enabled: true, color: { r: 0, g: 0, b: 0, a: 235 } },
                        glow: { enabled: true, color: hexRgb(s.glow), radius: 0.18 }
                    },
                    box: {
                        color: hexRgb("#050508"),
                        opacity: 0.0,
                        rounded: true,
                        radius_frac: 0.18,
                        padding_x: 0.45,
                        padding_y: 0.2
                    },
                    layout: { position_pct: 72.0, max_lines: 2 },
                    highlight: {
                        scale: 1.14,
                        pill: { enabled: false },
                        underline: { enabled: false, color: hexRgb(s.colors[1]) }
                    },
                    motion: { popup: s.motion, exit: "fade", duration_ms: 210 },
                    backgroundWord: s.bgWord ? { text: s.bgWord, font: s.font, style: "hollow", color: "#FFFFFF", opacity: 0.16 } : undefined
                },
                grouping: { words_per_popup: 3 }
            };
        });
    }

    global.CaptionPresetsTXTFX = {
        getPresets: getPresets
    };
})(window);
