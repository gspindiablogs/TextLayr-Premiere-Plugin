/**
 * TextLayr Studio — VideoHive TypeMax (95 Title & Lower-Third Caption Presets)
 * Covers all 19 TypeMax - Library categories using the bundled TypeMax Fonts.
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

    var TYPEMAX_GROUPS = [
        { key: "01_Minimal",         label: "Minimal",         font: "Arcon",                mix: "Nexa Bold",            colors: ["#FFFFFF", "#38BDF8", "#E2E8F0"], motion: "at-curtain", pos: 74, boxOp: 0.0,  pill: false, under: true  },
        { key: "02_Corporate",       label: "Corporate",       font: "OpenSans ExtraBold",   mix: "RobotoCondensed",      colors: ["#FFFFFF", "#3B82F6", "#CBD5E1"], motion: "at-typo",    pos: 78, boxOp: 0.72, pill: false, under: false },
        { key: "03_Kinetic",         label: "Kinetic",         font: "Uni Sans Heavy",       mix: "Intro",                colors: ["#FFFFFF", "#FACC15", "#F97316"], motion: "at-spring",  pos: 70, boxOp: 0.0,  pill: false, under: false },
        { key: "04_Elegant",         label: "Elegant",         font: "Kenyan Coffee",        mix: "Lobster",              colors: ["#FFFBEB", "#F59E0B", "#FDE68A"], motion: "at-chime",   pos: 74, boxOp: 0.0,  pill: false, under: true  },
        { key: "05_Minimal_II",      label: "Minimal II",      font: "Nexa Bold",            mix: "Arcon",                colors: ["#F8FAFC", "#22D3EE", "#94A3B8"], motion: "at-paper",   pos: 75, boxOp: 0.0,  pill: true,  under: false },
        { key: "06_Lower_Thirds",    label: "Lower Thirds",    font: "RobotoCondensed",      mix: "OpenSans ExtraBold",   colors: ["#FFFFFF", "#10B981", "#E2E8F0"], motion: "at-curtain", pos: 84, boxOp: 0.82, pill: false, under: true  },
        { key: "07_Glitch_Titles",   label: "Glitch Titles",   font: "Intro Inline",         mix: "Uni Sans Heavy",       colors: ["#00F5D4", "#FF0055", "#FFFFFF"], motion: "letter-slice",pos: 70, boxOp: 0.0,  pill: false, under: false },
        { key: "08_Creative",        label: "Creative",        font: "MontserratAlternates", mix: "Lobster",              colors: ["#FFFFFF", "#EC4899", "#A855F7"], motion: "at-twist",   pos: 72, boxOp: 0.0,  pill: true,  under: false },
        { key: "09_Fashion",         label: "Fashion",         font: "Kenyan Coffee",        mix: "Arcon",                colors: ["#FFFFFF", "#FB7185", "#F1F5F9"], motion: "at-blur",    pos: 76, boxOp: 0.0,  pill: false, under: false },
        { key: "10_Elegant_II",      label: "Elegant II",      font: "Lobster",              mix: "Kenyan Coffee",        colors: ["#FEF3C7", "#FBBF24", "#FFFFFF"], motion: "at-chime",   pos: 74, boxOp: 0.35, pill: false, under: true  },
        { key: "11_Modern",          label: "Modern",          font: "MontserratAlternates", mix: "Nexa Bold",            colors: ["#FFFFFF", "#6366F1", "#38BDF8"], motion: "pop-scale",  pos: 72, boxOp: 0.0,  pill: true,  under: false },
        { key: "12_Corporate_II",    label: "Corporate II",    font: "Uni Sans Bold",        mix: "RobotoCondensed",      colors: ["#FFFFFF", "#0EA5E9", "#E2E8F0"], motion: "at-typo",    pos: 80, boxOp: 0.78, pill: false, under: false },
        { key: "13_Abstract",        label: "Abstract",        font: "Intro",                mix: "MontserratAlternates", colors: ["#F43F5E", "#FACC15", "#22D3EE"], motion: "at-hang",    pos: 68, boxOp: 0.0,  pill: false, under: false },
        { key: "14_Quotes",          label: "Quotes",          font: "Kenyan Coffee",        mix: "OpenSans ExtraBold",   colors: ["#FFFFFF", "#34D399", "#CBD5E1"], motion: "at-paper",   pos: 72, boxOp: 0.55, pill: false, under: true  },
        { key: "15_Modern_II",       label: "Modern II",       font: "Nexa Bold",            mix: "MontserratAlternates", colors: ["#FFFFFF", "#A855F7", "#EC4899"], motion: "at-spring",  pos: 72, boxOp: 0.0,  pill: true,  under: false },
        { key: "16_Kinetic_II",      label: "Kinetic II",      font: "BebasNeue Bold",       mix: "Uni Sans Heavy",       colors: ["#FFFFFF", "#EF4444", "#FACC15"], motion: "at-drop",    pos: 70, boxOp: 0.0,  pill: false, under: false },
        { key: "17_Monument_Titles", label: "Monument Titles", font: "Uni Sans Heavy",       mix: "BebasNeue Bold",       colors: ["#FFFFFF", "#F59E0B", "#E2E8F0"], motion: "letter-3d",  pos: 68, boxOp: 0.0,  pill: false, under: false },
        { key: "18_Motion_Titles",   label: "Motion Titles",   font: "Intro",                mix: "RobotoCondensed",      colors: ["#FFFFFF", "#14B8A6", "#38BDF8"], motion: "at-chain",   pos: 72, boxOp: 0.0,  pill: false, under: true  },
        { key: "19_Shape_Elements",  label: "Shape Elements",  font: "MontserratAlternates", mix: "Intro Inline",         colors: ["#FFFFFF", "#F43F5E", "#FACC15"], motion: "pop-scale",  pos: 74, boxOp: 0.85, pill: true,  under: false }
    ];

    var VARIANT_ACCENTS = [
        { tag: "Clean",  colorShift: 0, glow: false, upper: true  },
        { tag: "Glow",   colorShift: 1, glow: true,  upper: true  },
        { tag: "Pill",   colorShift: 2, glow: false, upper: true  },
        { tag: "Italic", colorShift: 1, glow: true,  upper: false },
        { tag: "Bold",   colorShift: 0, glow: true,  upper: true  }
    ];

    function getPresets() {
        var out = [];
        TYPEMAX_GROUPS.forEach(function (g, gIdx) {
            VARIANT_ACCENTS.forEach(function (v, vIdx) {
                var cMain = g.colors[v.colorShift % g.colors.length];
                var cHi = g.colors[(v.colorShift + 1) % g.colors.length];
                var cAlt = g.colors[(v.colorShift + 2) % g.colors.length];
                var usePill = g.pill || v.tag === "Pill";
                var num = (gIdx * 5) + vIdx + 1;
                out.push({
                    id: "typemax-" + g.key.toLowerCase() + "-" + (vIdx + 1),
                    name: "TypeMax " + (num < 10 ? "0" + num : num) + " • " + g.label + " " + v.tag,
                    category: "TypeMax",
                    sampleWords: [g.label.split(" ")[0].toUpperCase(), "TITLE", "PRO"],
                    description: "TypeMax " + g.label + " • " + g.font + " × " + g.mix,
                    style: {
                        font: {
                            family: g.font,
                            mix_family: g.mix,
                            per_word_fonts: [g.font, g.mix],
                            size_pct: 5.1 + (vIdx * 0.15),
                            active_bold: true,
                            dim_bold: true,
                            uppercase: v.upper,
                            letter_spacing: 0.12
                        },
                        text: {
                            highlight: hexRgb(cHi),
                            dim: hexRgb(cMain),
                            multi_colors: [cMain, cHi, cAlt],
                            opacity: 1.0,
                            outline: { enabled: true, color: hexRgb("#000000"), width: 0.09 },
                            shadow: { enabled: true, color: { r: 0, g: 0, b: 0, a: 230 } },
                            glow: { enabled: v.glow, color: hexRgb(cHi), radius: 0.15 }
                        },
                        box: {
                            color: hexRgb("#0B0F19"),
                            opacity: g.boxOp,
                            rounded: true,
                            radius_frac: 0.2,
                            padding_x: 0.5,
                            padding_y: 0.24
                        },
                        layout: { position_pct: g.pos, max_lines: 2 },
                        highlight: {
                            scale: 1.12,
                            pill: { enabled: usePill, color: hexRgb(cHi), opacity: 0.92, radius_frac: 0.25 },
                            underline: { enabled: g.under && !usePill, color: hexRgb(cHi) }
                        },
                        motion: { popup: g.motion, exit: "fade", duration_ms: 210 }
                    },
                    grouping: { words_per_popup: 3 }
                });
            });
        });
        return out;
    }

    global.CaptionPresetsTypeMax = {
        getPresets: getPresets
    };
})(window);
