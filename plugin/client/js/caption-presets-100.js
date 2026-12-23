/**
 * TextLayr Studio — 100+ Unique Caption Presets Library
 * Includes the 6 uploaded signature typography designs, 3D animated styles,
 * hollow-outline mixes, split-color contrast, multi-color brush, gradients,
 * and Desi/Minglish/Marathi presets.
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

    function buildPreset(opts) {
        return {
            schema: 1,
            id: "preset:" + opts.id,
            name: opts.name,
            category: opts.category || "Unique",
            sampleWords: opts.sampleWords || null,
            description: opts.desc || (opts.font + " • " + opts.motion),
            style: {
                font: {
                    family: opts.font || "Bebas Neue",
                    mix_family: opts.mixFont || "",
                    mix_italic: Boolean(opts.mixItalic),
                    emphasis_italic: Boolean(opts.emphasisItalic),
                    third_family: opts.thirdFont || "",
                    size_pct: opts.sizePct || 5.0,
                    active_bold: true,
                    dim_bold: opts.dimBold !== undefined ? opts.dimBold : true,
                    uppercase: opts.uppercase !== undefined ? opts.uppercase : true,
                    letter_spacing: opts.tracking || 0.3
                },
                text: {
                    highlight: hexRgb(opts.hl || "#FFD000"),
                    dim: hexRgb(opts.dim || "#FFFFFF"),
                    gradient: opts.gradient || "",
                    hollow: Boolean(opts.hollow),
                    hollow_color: opts.hollowColor || "#FFFFFF",
                    multi_colors: opts.multiColors || null,
                    extrude_3d: Boolean(opts.extrude3d),
                    extrude_color: opts.extrudeColor || "#111118",
                    opacity: 1.0,
                    outline: { enabled: Boolean(opts.outline), color: hexRgb(opts.outlineColor || "#000000"), width: 0.08 },
                    shadow: { enabled: true, color: { r: 0, g: 0, b: 0, a: 210 } },
                    glow: { enabled: Boolean(opts.glow), color: hexRgb(opts.glowColor || opts.hl || "#FF3DF0"), radius: 0.14 }
                },
                box: {
                    color: hexRgb(opts.boxColor || "#121218"),
                    opacity: opts.boxOpacity || 0.0,
                    rounded: !opts.sharpBox,
                    radius_frac: 0.2,
                    padding_x: 0.45,
                    padding_y: 0.22
                },
                layout: { position_pct: 70.0, max_lines: 2, overlap_stack: Boolean(opts.overlapStack) },
                highlight: {
                    scale: opts.scale || 1.12,
                    pill: {
                        enabled: Boolean(opts.pill),
                        color: hexRgb(opts.pillColor || "#EBEBED"),
                        tilt_deg: opts.tiltDeg || 0,
                        sharp: Boolean(opts.sharpPill)
                    },
                    underline: { enabled: Boolean(opts.underline), color: hexRgb(opts.underlineColor || opts.hl || "#FF3DF0") }
                },
                motion: { popup: opts.motion || "3d-flip", exit: "pop", duration_ms: 220 }
            },
            grouping: { words_per_popup: opts.words || 3 }
        };
    }

    // 1. Exact Uploaded Reference Styles + Dual-Layer Overlap Styles
    var SIGNATURE_PRESETS = [
        buildPreset({
            id: "sig-ig-attention-ae",
            name: "Attention AE Glow",
            category: "Signature",
            sampleWords: ["Aise", "Caption"],
            font: "Montserrat",
            emphasisItalic: true,
            hl: "#FF6D00",
            dim: "#FFFFFF",
            glow: true,
            glowColor: "#FF6D00",
            outline: false,
            scale: 1.24,
            uppercase: false,
            motion: "at-blur",
            words: 2,
            sizePct: 5.2,
            desc: "Instagram Reel AE style: Montserrat ExtraBold white + larger italic #FF6D00 orange glow."
        }),
        buildPreset({
            id: "sig-ig-attention-hinglish",
            name: "Attention Hinglish",
            category: "Signature",
            sampleWords: ["did you", "hear that"],
            font: "Montserrat",
            emphasisItalic: true,
            hl: "#FF6D00",
            dim: "#FFFFFF",
            glow: true,
            glowColor: "#FF6D00",
            outline: false,
            scale: 1.22,
            uppercase: false,
            motion: "at-blur",
            words: 2,
            sizePct: 5.0,
            desc: "Samsaam.io Attention style: soft blur rise + warm orange emphasis."
        }),
        buildPreset({
            id: "sig-ig-attention-marathi",
            name: "Attention Marathi",
            category: "Marathi",
            sampleWords: ["एकदम", "कडक"],
            font: "Poppins",
            emphasisItalic: true,
            hl: "#FF6D00",
            dim: "#FFFFFF",
            glow: true,
            glowColor: "#FF6D00",
            outline: false,
            scale: 1.22,
            uppercase: false,
            motion: "at-blur",
            words: 2,
            sizePct: 5.2,
            desc: "Marathi Attention AE Glow: crisp white + italic orange bloom."
        }),
        buildPreset({
            id: "sig-ig-attention-cyan",
            name: "Attention Cyan AE",
            category: "Signature",
            sampleWords: ["Now pay", "ATTENTION"],
            font: "Montserrat",
            emphasisItalic: true,
            hl: "#00F5FF",
            dim: "#FFFFFF",
            glow: true,
            glowColor: "#00F5FF",
            outline: false,
            scale: 1.24,
            uppercase: false,
            motion: "at-blur",
            words: 2,
            sizePct: 5.2,
            desc: "Montserrat ExtraBold white + italic electric cyan AE glow."
        }),
        buildPreset({
            id: "sig-montserrat-minglish-orange",
            name: "Montserrat Minglish",
            category: "Minglish Mix",
            sampleWords: ["Ekdum", "Kadak!"],
            font: "Montserrat",
            emphasisItalic: true,
            hl: "#FF6D00",
            dim: "#FFFFFF",
            glow: true,
            glowColor: "#FF6D00",
            outline: false,
            scale: 1.24,
            uppercase: false,
            motion: "at-blur",
            words: 2,
            sizePct: 5.2,
            desc: "Montserrat ExtraBold Minglish ready: crisp white + italic orange glow."
        }),
        buildPreset({
            id: "sig-montserrat-minglish-lime",
            name: "Minglish Lime Pop",
            category: "Minglish Mix",
            sampleWords: ["Aaj apan", "Baghnar"],
            font: "Montserrat",
            emphasisItalic: true,
            hl: "#C6FF00",
            dim: "#FFFFFF",
            glow: true,
            glowColor: "#C6FF00",
            outline: true,
            scale: 1.2,
            uppercase: false,
            motion: "pop",
            words: 2,
            sizePct: 5.2,
            desc: "Montserrat ExtraBold Minglish with electric lime italic emphasis."
        }),
        buildPreset({
            id: "sig-montserrat-hinglish-orange",
            name: "Montserrat Hinglish",
            category: "Hinglish",
            sampleWords: ["Comment", "Karo!"],
            font: "Montserrat",
            emphasisItalic: true,
            hl: "#FF6D00",
            dim: "#FFFFFF",
            glow: true,
            glowColor: "#FF6D00",
            outline: false,
            scale: 1.24,
            uppercase: false,
            motion: "at-blur",
            words: 2,
            sizePct: 5.2,
            desc: "Montserrat ExtraBold Hinglish ready: white + italic orange AE glow."
        }),
        buildPreset({
            id: "sig-montserrat-hinglish-cyan",
            name: "Hinglish Viral AE",
            category: "Hinglish",
            sampleWords: ["Aaj hum", "Sikhenge"],
            font: "Montserrat",
            emphasisItalic: true,
            hl: "#00F5FF",
            dim: "#FFFFFF",
            glow: true,
            glowColor: "#00F5FF",
            outline: false,
            scale: 1.22,
            uppercase: false,
            motion: "3d-flip",
            words: 2,
            sizePct: 5.2,
            desc: "Montserrat ExtraBold Hinglish with 3D flip & cyan glow."
        }),
        buildPreset({
            id: "sig-montserrat-hinglish-pink",
            name: "Hinglish Neon Mix",
            category: "Hinglish",
            sampleWords: ["Reels", "Viral!"],
            font: "Montserrat",
            mixFont: "Kaushan Script",
            hl: "#FF2CDF",
            dim: "#FFFFFF",
            gradient: "linear-gradient(90deg, #00F5FF, #FF2CDF)",
            outline: true,
            scale: 1.2,
            uppercase: false,
            motion: "elastic-wave",
            words: 2,
            sizePct: 5.2,
            desc: "Montserrat × Brush Script Hinglish ready neon gradient."
        }),
        buildPreset({
            id: "sig-montserrat-hinglish-gold",
            name: "Hinglish Gold 3D",
            category: "Hinglish",
            sampleWords: ["Sabse", "Best!"],
            font: "Montserrat",
            emphasisItalic: true,
            hl: "#FFD000",
            dim: "#FFFFFF",
            extrude3d: true,
            extrudeColor: "#261600",
            outline: true,
            scale: 1.2,
            uppercase: true,
            motion: "3d-extrude",
            words: 2,
            sizePct: 5.4,
            desc: "Montserrat ExtraBold 3D extruded gold Hinglish hook."
        }),
        buildPreset({
            id: "sig-believe-letter-slice",
            name: "BELIEVE Letter Slice",
            category: "Signature",
            sampleWords: ["BELIEVE", "YOURSELF"],
            font: "Inter",
            hl: "#FFFFFF",
            dim: "#EF4444",
            uppercase: true,
            motion: "letter-slice",
            words: 2,
            sizePct: 5.6,
            desc: "Sliced 3D letter-by-letter shadow gradient reveal (BELIEVE)."
        }),
        buildPreset({
            id: "sig-letter-3d-flip",
            name: "Letter 3D Flip",
            category: "3D",
            sampleWords: ["WORD", "REVEAL"],
            font: "Bebas Neue",
            hl: "#00F5FF",
            dim: "#FFFFFF",
            uppercase: true,
            motion: "letter-3d",
            words: 2,
            sizePct: 5.4,
            desc: "Each letter flips in 3D sequentially."
        }),
        buildPreset({
            id: "sig-letter-neon-cyber",
            name: "Letter Neon Reveal",
            category: "Gradient",
            sampleWords: ["NEXT", "LEVEL"],
            font: "Oswald",
            hl: "#FF3DF0",
            dim: "#FFFFFF",
            gradient: "linear-gradient(90deg, #00F5FF, #FF2CDF)",
            uppercase: true,
            motion: "letter-reveal",
            words: 2,
            sizePct: 5.2,
            desc: "Letter-by-letter staggered reveal with neon highlight."
        }),
        buildPreset({
            id: "sig-letter-marathi",
            name: "Marathi Letter Reveal",
            category: "Marathi",
            sampleWords: ["मराठी", "कडक"],
            font: "BakbakOne",
            hl: "#FFB703",
            dim: "#FFFFFF",
            uppercase: false,
            motion: "letter-reveal",
            words: 2,
            sizePct: 5.2,
            desc: "Grapheme-safe Marathi letter-by-letter caption reveal."
        }),
        buildPreset({
            id: "sig-letter-minglish",
            name: "Minglish Letter Slice",
            category: "Minglish Mix",
            sampleWords: ["VIRAL", "Reels"],
            font: "Bebas Neue",
            mixFont: "Poppins",
            hl: "#FFFFFF",
            dim: "#FF9933",
            uppercase: false,
            motion: "letter-slice",
            words: 2,
            sizePct: 5.4,
            desc: "Sliced shadow-gradient letter reveal for Minglish hooks."
        }),
        buildPreset({
            id: "sig-think-different",
            name: "THINK × Different",
            category: "Signature",
            sampleWords: ["THINK", "Different"],
            overlapStack: true,
            font: "Bebas Neue",
            mixFont: "Kaushan Script",
            hl: "#FFFFFF",
            dim: "#FF1E2D",
            hollow: true,
            hollowColor: "#FF1E2D",
            uppercase: false,
            motion: "brush-swipe",
            words: 2,
            sizePct: 5.2,
            desc: "Red hollow condensed THINK behind white Kaushan brush Different."
        }),
        buildPreset({
            id: "sig-viral-kadak-overlap",
            name: "VIRAL × कडक",
            category: "Signature",
            sampleWords: ["VIRAL", "कडक"],
            overlapStack: true,
            font: "Bebas Neue",
            mixFont: "Kalam",
            hl: "#FFFFFF",
            dim: "#FF9933",
            hollow: true,
            hollowColor: "#FF9933",
            uppercase: false,
            motion: "3d-extrude",
            words: 2,
            sizePct: 5.2,
            desc: "Saffron hollow VIRAL behind bold Marathi Kalam brush."
        }),
        buildPreset({
            id: "sig-gold-brush-overlap",
            name: "GOLD × Hustle",
            category: "Signature",
            sampleWords: ["HUSTLE", "Daily"],
            overlapStack: true,
            font: "Oswald",
            mixFont: "Kaushan Script",
            hl: "#FFFFFF",
            dim: "#FFD700",
            hollow: true,
            hollowColor: "#FFD700",
            uppercase: false,
            motion: "3d-flip",
            words: 2,
            sizePct: 5.2,
            desc: "Gold hollow Oswald behind white brush script."
        }),
        buildPreset({
            id: "sig-cyan-neon-overlap",
            name: "CYBER × Overlap",
            category: "Signature",
            sampleWords: ["CREATE", "Magic"],
            overlapStack: true,
            font: "Bebas Neue",
            mixFont: "Kaushan Script",
            hl: "#FFFFFF",
            dim: "#00F5FF",
            hollow: true,
            hollowColor: "#00F5FF",
            uppercase: false,
            motion: "elastic-wave",
            words: 2,
            sizePct: 5.2,
            desc: "Electric cyan hollow condensed behind white script."
        }),
        buildPreset({
            id: "sig-violet-3d-overlap",
            name: "NEON × Feel",
            category: "Signature",
            sampleWords: ["DREAM", "Big."],
            overlapStack: true,
            font: "Bebas Neue",
            mixFont: "Kaushan Script",
            hl: "#FFF01F",
            gradient: "linear-gradient(180deg, #FFF01F 0%, #FFA800 50%, #FF5E00 100%)",
            dim: "#B735FF",
            hollow: true,
            hollowColor: "#B735FF",
            uppercase: false,
            motion: "3d-swing",
            words: 2,
            sizePct: 5.2,
            desc: "Violet hollow DREAM behind yellow-orange gradient script."
        }),
        buildPreset({
            id: "sig-social-3d-stack",
            name: "Social 3D Stack",
            category: "Signature",
            font: "Bebas Neue",
            mixFont: "Oswald",
            hl: "#FFB800",
            dim: "#FFB800",
            extrude3d: true,
            extrudeColor: "#3D2600",
            hollow: false,
            motion: "3d-extrude",
            words: 3,
            sizePct: 5.8,
            desc: "Stacked amber 3D block with deep shadow & hollow accent."
        }),
        buildPreset({
            id: "sig-new-post-hollow",
            name: "Hollow × Brush",
            category: "Signature",
            font: "Bebas Neue",
            mixFont: "Kaushan Script",
            hl: "#FFFFFF",
            dim: "#FF2A2A",
            hollow: true,
            hollowColor: "#FF2A2A",
            uppercase: false,
            motion: "brush-swipe",
            words: 3,
            sizePct: 5.4,
            desc: "Red hollow outline condensed behind white brush script."
        }),
        buildPreset({
            id: "sig-unlimited-overlap",
            name: "Unlimited Overlap",
            category: "Signature",
            font: "Inter",
            mixFont: "Kaushan Script",
            hl: "#FF1E2D",
            dim: "#FFFFFF",
            uppercase: false,
            motion: "elastic-wave",
            words: 3,
            sizePct: 5.2,
            desc: "Heavy white geometric sans overlapped by crimson brush."
        }),
        buildPreset({
            id: "sig-script-story",
            name: "Multi-Color Story",
            category: "Signature",
            font: "Kaushan Script",
            hl: "#FF2E3B",
            dim: "#FFFFFF",
            multiColors: ["#FFFFFF", "#FFB800", "#2F80FF", "#FF2E3B"],
            uppercase: false,
            underline: true,
            underlineColor: "#FFFFFF",
            motion: "stagger-bounce",
            words: 4,
            sizePct: 5.0,
            desc: "Each word in a distinct brush color with underline."
        }),
        buildPreset({
            id: "sig-split-do-it",
            name: "Split DO IT",
            category: "Signature",
            font: "Bebas Neue",
            mixFont: "Kaushan Script",
            hl: "#0D0D10",
            dim: "#FFFFFF",
            boxColor: "#EA580C",
            boxOpacity: 0.92,
            sharpBox: true,
            uppercase: true,
            motion: "tape-slap",
            words: 3,
            sizePct: 5.4,
            desc: "High-contrast black & white split on burnt orange."
        }),
        buildPreset({
            id: "sig-hey-warrior",
            name: "3-Font Warrior",
            category: "Signature",
            font: "Nunito",
            mixFont: "Kaushan Script",
            thirdFont: "Libre Baskerville",
            hl: "#0D0D10",
            dim: "#18181B",
            boxColor: "#E5EC2B",
            boxOpacity: 0.95,
            uppercase: false,
            motion: "kinetic-zoom",
            words: 3,
            sizePct: 5.0,
            desc: "Light sans + script + bold brush 3-font mix on acid yellow."
        })
    ];

    // 2. Combinatorial Generator for 90+ Additional Unique Presets
    var FONTS = [
        { name: "Bebas Neue", label: "Condensed", up: true },
        { name: "Oswald", label: "Tall", up: true },
        { name: "Kaushan Script", label: "Brush", up: false },
        { name: "Inter", label: "Modern", up: true },
        { name: "Libre Baskerville", label: "Serif", up: false },
        { name: "Nunito", label: "Round", up: false },
        { name: "Noto Sans Devanagari", label: "Desi", up: false }
    ];

    var PALETTES = [
        { name: "Cyber", hl: "#00F5FF", dim: "#FFFFFF", grad: "linear-gradient(90deg, #00F5FF, #FF2CDF)", cat: "Gradient" },
        { name: "Mango", hl: "#FFD166", dim: "#FFF8F0", grad: "linear-gradient(180deg, #FFF01F, #FF5E00)", cat: "Gradient" },
        { name: "Saffron", hl: "#FF9933", dim: "#FFFFFF", grad: "linear-gradient(90deg, #FF9933, #FFE066)", cat: "Desi / Minglish" },
        { name: "Emerald", hl: "#00F5A0", dim: "#F4F4F8", grad: "linear-gradient(90deg, #00F5A0, #C6FF00)", cat: "Gradient" },
        { name: "Magenta", hl: "#FF3DF0", dim: "#F4F4F6", grad: "linear-gradient(180deg, #FF3DF0, #4E3BFF)", cat: "Gradient" },
        { name: "Crimson", hl: "#FF2E3B", dim: "#FFFFFF", grad: "", cat: "Hollow & Split" },
        { name: "Electric", hl: "#3B82F6", dim: "#E2E8F0", grad: "linear-gradient(90deg, #60A5FA, #A855F7)", cat: "3D" },
        { name: "Acid", hl: "#D9F99D", dim: "#FFFFFF", grad: "linear-gradient(90deg, #BEF264, #22D3EE)", cat: "3D" },
        { name: "Gold", hl: "#FBBF24", dim: "#FEF3C7", grad: "linear-gradient(180deg, #FDE68A, #D97706)", cat: "3D" },
        { name: "Rose", hl: "#FB7185", dim: "#FFF1F2", grad: "linear-gradient(90deg, #FB7185, #F472B6)", cat: "Mix Font" },
        { name: "Ice", hl: "#38BDF8", dim: "#F0F9FF", grad: "linear-gradient(90deg, #BAE6FD, #38BDF8)", cat: "3D" },
        { name: "Tape", hl: "#0D0D10", dim: "#FFFFFF", grad: "", pill: true, pillColor: "#EBEBED", tiltDeg: 3, sharpPill: true, cat: "Hollow & Split" },
        { name: "Highlighter", hl: "#111111", dim: "#FFFFFF", grad: "", pill: true, pillColor: "#FACC15", tiltDeg: -2, sharpPill: false, cat: "Mix Font" }
    ];

    var MOTIONS_3D_MODERN = [
        { key: "3d-flip", label: "3D Flip" },
        { key: "3d-cube", label: "3D Cube" },
        { key: "3d-extrude", label: "3D Extrude" },
        { key: "3d-swing", label: "3D Swing" },
        { key: "3d-depth-pop", label: "3D Depth" },
        { key: "elastic-wave", label: "Elastic" },
        { key: "kinetic-zoom", label: "Kinetic" },
        { key: "slam", label: "Slam" },
        { key: "tape-slap", label: "Slap" },
        { key: "brush-swipe", label: "Swipe" }
    ];

    function getPresets() {
        var list = SIGNATURE_PRESETS.slice();
        var count = 0;

        for (var p = 0; p < PALETTES.length; p++) {
            for (var f = 0; f < FONTS.length; f++) {
                var pal = PALETTES[p];
                var fnt = FONTS[f];
                var mot = MOTIONS_3D_MODERN[(p + f) % MOTIONS_3D_MODERN.length];
                var is3D = mot.key.indexOf("3d-") === 0;
                var isHollow = (p + f) % 5 === 0 && !pal.pill;
                var mixFont = (p + f) % 2 === 0 ? FONTS[(f + 2) % FONTS.length].name : "";

                var cat = pal.cat;
                if (is3D) cat = "3D";
                else if (fnt.name === "Noto Sans Devanagari") cat = "Desi / Minglish";
                else if (mixFont) cat = "Mix Font";
                else if (isHollow) cat = "Hollow & Split";

                count++;
                list.push(buildPreset({
                    id: "gen-" + count + "-" + pal.name.toLowerCase() + "-" + fnt.label.toLowerCase(),
                    name: pal.name + " " + fnt.label + " " + mot.label,
                    category: cat,
                    font: fnt.name,
                    mixFont: mixFont,
                    mixItalic: mixFont === "Libre Baskerville",
                    hl: pal.hl,
                    dim: pal.dim,
                    gradient: pal.grad,
                    hollow: isHollow,
                    hollowColor: pal.hl,
                    extrude3d: is3D,
                    extrudeColor: "#09090D",
                    glow: (p % 3 === 0),
                    pill: pal.pill,
                    pillColor: pal.pillColor,
                    tiltDeg: pal.tiltDeg || 0,
                    sharpPill: pal.sharpPill,
                    uppercase: fnt.up,
                    motion: mot.key,
                    words: (count % 3) + 2,
                    sizePct: 4.8 + ((count % 3) * 0.4),
                    desc: mot.label + " • " + fnt.name + (mixFont ? (" × " + mixFont) : "")
                }));
            }
        }

        return list;
    }

    global.CaptionPresets100 = {
        getPresets: getPresets
    };
})(window);
