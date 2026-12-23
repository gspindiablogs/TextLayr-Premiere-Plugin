/**
 * TextLayr Studio — Trendy & Luxury Typography Presets (18 Unique Styles)
 * Uses premium Cursive, Calligraphy, Disney-style, and Display fonts
 * with Royal Gold, Platinum Silver, Rose Gold gradients & multi-slide choreography.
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

    var TRENDY_SPECS = [
        // Royal Gold Gradients (harmonized warm gold stops + deep espresso outline)
        { id: 1,  name: "Gold Royal Cursive",       font: "Playfair Display Black",    mix: "Sloop-ScriptThree",    colors: ["#FFF3B0", "#F5C542", "#D49B1A"], outline: "#1A1100", glow: "#F5C542", motion: "at-chime",     upper: false, desc: "Royal Gold gradient with Sloop Script cursive" },
        { id: 2,  name: "Gold Autumn Calligraphy",  font: "Kenyan Coffee",             mix: "AutumnFlowers",        colors: ["#FEF08A", "#FBBF24", "#B45309"], outline: "#1C1004", glow: "#FBBF24", motion: "at-curtain",   upper: false, desc: "Warm gold gradient paired with AutumnFlowers cursive" },
        { id: 3,  name: "Gold Khatija Luxury",      font: "Akira Expanded Super Bold", mix: "Khatija Calligraphy",  colors: ["#FFFBEB", "#F59E0B", "#FDE047"], outline: "#140D02", glow: "#F59E0B", motion: "at-spring",    upper: true,  desc: "Wide Akira display + Khatija Calligraphy gold" },
        { id: 4,  name: "Gold Dope Brush",          font: "Uni Sans Heavy",            mix: "Dope Script",          colors: ["#FDE68A", "#EAB308", "#FFFFFF"], outline: "#171103", glow: "#EAB308", motion: "pop-scale",    upper: false, desc: "Street-luxury gold brush script & Uni Sans" },
        { id: 5,  name: "Disney Fairytale Gold",    font: "Gabriola",                  mix: "Playfair Display Black",colors: ["#FEF08A", "#38BDF8", "#FFFFFF"], outline: "#0A192F", glow: "#FACC15", motion: "at-chime",     upper: false, desc: "Storybook Gabriola fairytale flourish in Gold & Sky" },
        { id: 6,  name: "Disney Magic Script",      font: "Lobster",                   mix: "Gabriola",             colors: ["#FFF7CD", "#60A5FA", "#FBBF24"], outline: "#09152B", glow: "#60A5FA", motion: "at-paper",     upper: false, desc: "Classic Disney-feel Lobster + Gabriola magic" },

        // Platinum Silver Chrome Gradients (cool silver stops + deep slate-navy outline)
        { id: 7,  name: "Silver Chrome Cursive",    font: "Inter-ExtraBoldItalic",     mix: "Sloop-ScriptThree",    colors: ["#FFFFFF", "#CBD5E1", "#94A3B8"], outline: "#0B1120", glow: "#E2E8F0", motion: "at-blur",      upper: false, desc: "Metallic Silver Chrome italic + cursive script" },
        { id: 8,  name: "Silver Platinum Display",  font: "Akira Expanded Super Bold", mix: "Intro Inline",         colors: ["#F8FAFC", "#94A3B8", "#E2E8F0"], outline: "#020617", glow: "#CBD5E1", motion: "letter-3d",    upper: true,  desc: "3D Platinum Silver metallic display" },
        { id: 9,  name: "Silver Sapphire Script",   font: "MontserratAlternates",      mix: "AutumnFlowers",        colors: ["#F1F5F9", "#38BDF8", "#CBD5E1"], outline: "#081226", glow: "#38BDF8", motion: "at-twist",     upper: false, desc: "Cool Silver + Sapphire Blue cursive" },
        { id: 10, name: "Silver Abys Brush",        font: "Abys",                      mix: "Nexa Bold",            colors: ["#FFFFFF", "#E2E8F0", "#64748B"], outline: "#090D16", glow: "#F8FAFC", motion: "at-drop",      upper: true,  desc: "Modern Abys brush display in Silver Chrome" },

        // Rose Gold & Editorial Luxury
        { id: 11, name: "Rose Gold Calligraphy",    font: "Playfair Display Black",    mix: "Khatija Calligraphy",  colors: ["#FFF1F2", "#F472B6", "#FBBF24"], outline: "#2A0816", glow: "#F472B6", motion: "at-chime",     upper: false, desc: "Ivory, Rose Gold & Warm Amber calligraphy" },
        { id: 12, name: "Rose Gold Kaushan",        font: "Nexa Bold",                 mix: "Kaushan Script",       colors: ["#FFE4E6", "#FB7185", "#FDE68A"], outline: "#260912", glow: "#FB7185", motion: "at-spring",    upper: false, desc: "Trendy Kaushan brush script in Rose Gold" },

        // Trendsetter Creator Mixes (Gold + Emerald / Violet / Crimson)
        { id: 13, name: "Emerald & Gold",           font: "Kenyan Coffee",             mix: "Sloop-ScriptThree",    colors: ["#ECFDF5", "#FBBF24", "#10B981"], outline: "#031A12", glow: "#10B981", motion: "at-chain",     upper: false, desc: "Rich Emerald + Royal Gold luxury pairing" },
        { id: 14, name: "Violet & Gold",            font: "Uni Sans Heavy",            mix: "Dope Script",          colors: ["#FAF5FF", "#FDE047", "#A855F7"], outline: "#19072E", glow: "#C084FC", motion: "at-twist",     upper: false, desc: "Electric Violet + Bright Gold contrast" },
        { id: 15, name: "Crimson & Gold",           font: "Impact",                    mix: "Gabriola",             colors: ["#FFFBEB", "#F59E0B", "#EF4444"], outline: "#1F0505", glow: "#EF4444", motion: "at-drop",      upper: false, desc: "Bold Crimson + Gold calligraphic accent" },
        { id: 16, name: "Silver & Cyan",            font: "Intro",                     mix: "Lobster",              colors: ["#F8FAFC", "#22D3EE", "#94A3B8"], outline: "#061826", glow: "#22D3EE", motion: "letter-slice", upper: false, desc: "Crisp Silver + Ice Cyan modern script" },
        { id: 17, name: "Gold Minimalist",          font: "Arcon",                     mix: "AutumnFlowers",        colors: ["#FEF9C3", "#EAB308", "#FFFFFF"], outline: "#141004", glow: "#EAB308", motion: "at-paper",     upper: false, desc: "Clean modern Arcon + Golden cursive" },
        { id: 18, name: "Platinum Editorial",       font: "Playfair Display Black",    mix: "Dope Script",          colors: ["#FFFFFF", "#E2E8F0", "#FACC15"], outline: "#0F172A", glow: "#FFFFFF", motion: "at-hang",      upper: false, desc: "Editorial serif + Silver & Gold script" }
    ];

    function getPresets() {
        return TRENDY_SPECS.map(function (s) {
            return {
                id: "trendy-" + s.id,
                name: s.name,
                category: "Trendy Luxury",
                badge: "TRENDY",
                kineticCycle: true,
                sampleWords: ["Luxury", "Gold", "Style"],
                description: s.desc + " (Dynamic Multi-Slide Motion)",
                style: {
                    kineticCycle: true,
                    font: {
                        family: s.font,
                        mix_family: s.mix,
                        per_word_fonts: [s.font, s.mix],
                        size_pct: 5.4,
                        active_bold: true,
                        dim_bold: true,
                        uppercase: s.upper,
                        letter_spacing: 0.1
                    },
                    text: {
                        highlight: hexRgb(s.colors[1]),
                        dim: hexRgb(s.colors[0]),
                        multi_colors: s.colors,
                        gradient_colors: [s.colors[0], s.colors[1], s.colors[2]],
                        opacity: 1.0,
                        outline: { enabled: true, color: hexRgb(s.outline), width: 0.1 },
                        shadow: { enabled: true, color: { r: 0, g: 0, b: 0, a: 235 } },
                        glow: { enabled: true, color: hexRgb(s.glow), radius: 0.2 }
                    },
                    box: {
                        color: hexRgb("#0A0A0F"),
                        opacity: 0.0,
                        rounded: true,
                        radius_frac: 0.2,
                        padding_x: 0.45,
                        padding_y: 0.22
                    },
                    layout: { position_pct: 72.0, max_lines: 2 },
                    highlight: {
                        scale: 1.15,
                        pill: { enabled: false },
                        underline: { enabled: false, color: hexRgb(s.colors[1]) }
                    },
                    motion: { popup: s.motion, exit: "fade", duration_ms: 230 }
                },
                grouping: { words_per_popup: 3 }
            };
        });
    }

    global.CaptionPresetsTrendy = {
        getPresets: getPresets
    };
})(window);
