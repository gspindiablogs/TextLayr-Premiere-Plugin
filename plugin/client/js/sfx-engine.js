/**
 * TextLayr Studio — Sound FX Engine
 * Synthesizes studio-grade Sound FX with Web Audio API, renders hover waveform previews,
 * and writes 48kHz 16-bit PCM .wav files for Premiere Pro timeline insertion.
 */
(function (global) {
    "use strict";

    var SAMPLE_RATE = 48000;

    var BUILTIN_SFX = [
        { id: "whoosh-fast", name: "Whoosh", category: "transition", genre: "Vlog", duration: 0.42 },
        { id: "cinematic-swoosh", name: "Cinematic Whoosh", category: "transition", genre: "Cinematic", duration: 0.75 },
        { id: "crisp-pop", name: "Crisp Pop", category: "ui", genre: "Vlog", duration: 0.16 },
        { id: "subtle-tick", name: "Click", category: "ui", genre: "Tech", duration: 0.09 },
        { id: "bass-sub-drop", name: "Bass Sub Drop", category: "impact", genre: "Cinematic", duration: 1.1 },
        { id: "riser-sweep", name: "Riser Sweep", category: "riser", genre: "Cinematic", duration: 1.35 },
        { id: "notification-ding", name: "Notification Ding", category: "ui", genre: "YouTube", duration: 0.65 },
        { id: "glitch-snap", name: "Glitch Snap", category: "impact", genre: "Gaming", duration: 0.28 },
        { id: "typewriter-click", name: "Typewriter", category: "ui", genre: "Tech", duration: 0.11 },
        { id: "camera-shutter", name: "Camera Shutter", category: "transition", genre: "Vlog", duration: 0.24 },
        { id: "ui-confirm", name: "UI Confirm", category: "ui", genre: "Tech", duration: 0.35 },
        { id: "vinyl-stop", name: "Vinyl Stop", category: "transition", genre: "Comedy", duration: 0.85 },
        { id: "paper-slap", name: "Paper Tape Slap", category: "impact", genre: "Vlog", duration: 0.22 },
        { id: "spring-boing", name: "Spring Pop Boing", category: "ui", genre: "Comedy", duration: 0.32 },
        { id: "chime-bell", name: "Chime Bell Sparkle", category: "ui", genre: "Podcast", duration: 0.72 },
        { id: "laser-whoosh", name: "Kinetic Laser Whoosh", category: "transition", genre: "Gaming", duration: 0.48 },
        { id: "corporate-sting", name: "Upbeat Corporate Sting", category: "music", genre: "Podcast", duration: 1.45 },
        { id: "lofi-chord", name: "Lo-Fi Chill Chord", category: "music", genre: "Lo-Fi", duration: 1.60 },
        { id: "epic-hit", name: "Cinematic Epic Hit", category: "impact", genre: "Cinematic", duration: 1.25 },
        { id: "tech-pulse", name: "Tech Synth Pulse", category: "music", genre: "Tech", duration: 1.15 },
        { id: "page-flip", name: "Paper Page Flip", category: "foley", genre: "Vlog", duration: 0.26 },
        { id: "coin-collect", name: "Retro Coin Ding", category: "ui", genre: "Gaming", duration: 0.42 },
        { id: "swipe-card", name: "Card Swipe Air", category: "foley", genre: "YouTube", duration: 0.30 },
        { id: "vinyl-crackle", name: "Warm Vinyl Ambience", category: "ambience", genre: "Lo-Fi", duration: 1.80 },
        { id: "deep-drone", name: "Deep Cinematic Drone", category: "ambience", genre: "Cinematic", duration: 1.80 },
        { id: "yt-sub-bell", name: "YouTube Subscribe Bell", category: "ui", genre: "YouTube", duration: 1.20 },
        { id: "yt-like-pop", name: "YouTube Like Pop", category: "ui", genre: "YouTube", duration: 0.25 },
        { id: "yt-intro-whoosh", name: "YouTube Intro Whoosh", category: "transition", genre: "YouTube", duration: 0.85 },
        { id: "yt-outro-beat", name: "YouTube Endscreen Beat", category: "music", genre: "YouTube", duration: 3.20 },
        { id: "yt-record-scratch", name: "Meme Record Scratch", category: "foley", genre: "Comedy", duration: 0.55 },
        { id: "yt-level-up", name: "Gaming Level Up", category: "ui", genre: "Gaming", duration: 1.10 },
        { id: "yt-vlog-drop", name: "Vlog Beat Drop", category: "music", genre: "Vlog", duration: 2.40 },
        { id: "yt-cine-boom", name: "YouTube Trailer Boom", category: "impact", genre: "Cinematic", duration: 3.50 }
    ];

    var CATEGORY_META = {
        transition: { icon: "💨", label: "Transition", color: "#38BDF8" },
        ui: { icon: "✨", label: "UI & Pop", color: "#FACC15" },
        impact: { icon: "💥", label: "Impact", color: "#FB7185" },
        riser: { icon: "📈", label: "Riser", color: "#A855F7" },
        music: { icon: "🎵", label: "Music Sting", color: "#34D399" },
        foley: { icon: "🎬", label: "Foley", color: "#FB923C" },
        ambience: { icon: "🌌", label: "Ambience", color: "#818CF8" },
        local: { icon: "📁", label: "Local", color: "#94A3B8" }
    };

    var CAPTION_SFX_IDS = ["typewriter-click", "whoosh-fast", "cinematic-swoosh", "subtle-tick"];

    var MOTION_TO_SFX = {
        "pop": "subtle-tick",
        "slide": "whoosh-fast",
        "fade": "cinematic-swoosh",
        "slam": "cinematic-swoosh",
        "tape-slap": "subtle-tick",
        "brush-swipe": "whoosh-fast",
        "glitch-flicker": "subtle-tick",
        "stagger-bounce": "subtle-tick",
        "3d-flip": "whoosh-fast",
        "3d-cube": "cinematic-swoosh",
        "3d-extrude": "cinematic-swoosh",
        "3d-swing": "whoosh-fast",
        "3d-depth-pop": "subtle-tick",
        "elastic-wave": "whoosh-fast",
        "kinetic-zoom": "cinematic-swoosh",
        "letter-reveal": "typewriter-click",
        "letter-slice": "typewriter-click",
        "letter-3d": "typewriter-click",
        "at-chain": "subtle-tick",
        "at-chime": "subtle-tick",
        "at-curtain": "cinematic-swoosh",
        "at-drop": "subtle-tick",
        "at-hang": "whoosh-fast",
        "at-paper": "whoosh-fast",
        "at-spring": "subtle-tick",
        "at-twist": "cinematic-swoosh",
        "at-blur": "cinematic-swoosh",
        "at-typo": "typewriter-click"
    };

    var audioCtx = null;
    var activeSource = null;
    var activeHtmlAudio = null;
    var bufferCache = {};
    var masterVolume = 0.7;
    var waveAnimId = null;

    function getAudioContext() {
        if (!audioCtx) {
            var Ctx = global.AudioContext || global.webkitAudioContext;
            audioCtx = new Ctx();
        }
        if (audioCtx.state === "suspended") {
            audioCtx.resume();
        }
        return audioCtx;
    }

    function createNoiseBuffer(ctx, duration) {
        var length = Math.floor(SAMPLE_RATE * duration);
        var buf = ctx.createBuffer(1, length, SAMPLE_RATE);
        var data = buf.getChannelData(0);
        for (var i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buf;
    }

    function renderBuiltinBuffer(sfxItem) {
        if (bufferCache[sfxItem.id]) {
            return Promise.resolve(bufferCache[sfxItem.id]);
        }
        var length = Math.floor(SAMPLE_RATE * sfxItem.duration);
        var offline = new (global.OfflineAudioContext || global.webkitOfflineAudioContext)(1, length, SAMPLE_RATE);
        var now = 0;
        var dur = sfxItem.duration;

        if (sfxItem.id === "whoosh-fast" || sfxItem.id === "cinematic-swoosh") {
            var noise = offline.createBufferSource();
            noise.buffer = createNoiseBuffer(offline, dur);
            var filter = offline.createBiquadFilter();
            filter.type = "bandpass";
            filter.Q.setValueAtTime(sfxItem.id === "whoosh-fast" ? 2.4 : 1.6, now);
            filter.frequency.setValueAtTime(160, now);
            filter.frequency.exponentialRampToValueAtTime(2400, dur * 0.48);
            filter.frequency.exponentialRampToValueAtTime(220, dur);

            var gain = offline.createGain();
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.exponentialRampToValueAtTime(0.85, dur * 0.42);
            gain.gain.exponentialRampToValueAtTime(0.001, dur);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(offline.destination);
            noise.start(now);
        } else if (sfxItem.id === "crisp-pop" || sfxItem.id === "subtle-tick") {
            var osc = offline.createOscillator();
            osc.type = "sine";
            var startFreq = sfxItem.id === "crisp-pop" ? 580 : 1250;
            var endFreq = sfxItem.id === "crisp-pop" ? 140 : 420;
            osc.frequency.setValueAtTime(startFreq, now);
            osc.frequency.exponentialRampToValueAtTime(endFreq, dur);

            var g = offline.createGain();
            g.gain.setValueAtTime(0.9, now);
            g.gain.exponentialRampToValueAtTime(0.001, dur);

            osc.connect(g);
            g.connect(offline.destination);
            osc.start(now);
            osc.stop(dur);
        } else if (sfxItem.id === "bass-sub-drop") {
            var sub = offline.createOscillator();
            sub.type = "sine";
            sub.frequency.setValueAtTime(135, now);
            sub.frequency.exponentialRampToValueAtTime(34, dur * 0.85);

            var subGain = offline.createGain();
            subGain.gain.setValueAtTime(0.01, now);
            subGain.gain.linearRampToValueAtTime(0.95, 0.025);
            subGain.gain.exponentialRampToValueAtTime(0.001, dur);

            sub.connect(subGain);
            subGain.connect(offline.destination);
            sub.start(now);
            sub.stop(dur);
        } else if (sfxItem.id === "riser-sweep") {
            var rNoise = offline.createBufferSource();
            rNoise.buffer = createNoiseBuffer(offline, dur);
            var rFilter = offline.createBiquadFilter();
            rFilter.type = "bandpass";
            rFilter.Q.setValueAtTime(4.0, now);
            rFilter.frequency.setValueAtTime(180, now);
            rFilter.frequency.exponentialRampToValueAtTime(4800, dur * 0.95);

            var rGain = offline.createGain();
            rGain.gain.setValueAtTime(0.01, now);
            rGain.gain.exponentialRampToValueAtTime(0.85, dur * 0.9);
            rGain.gain.linearRampToValueAtTime(0.001, dur);

            rNoise.connect(rFilter);
            rFilter.connect(rGain);
            rGain.connect(offline.destination);
            rNoise.start(now);
        } else if (sfxItem.id === "notification-ding" || sfxItem.id === "ui-confirm") {
            var f1 = sfxItem.id === "notification-ding" ? 880 : 523.25;
            var f2 = sfxItem.id === "notification-ding" ? 1318.5 : 783.99;
            [f1, f2].forEach(function (freq, idx) {
                var o = offline.createOscillator();
                o.type = "triangle";
                var t0 = idx === 0 ? 0 : 0.08;
                o.frequency.setValueAtTime(freq, t0);
                var og = offline.createGain();
                og.gain.setValueAtTime(0.001, t0);
                og.gain.linearRampToValueAtTime(0.45, t0 + 0.015);
                og.gain.exponentialRampToValueAtTime(0.001, dur);
                o.connect(og);
                og.connect(offline.destination);
                o.start(t0);
                o.stop(dur);
            });
        } else if (sfxItem.id === "glitch-snap" || sfxItem.id === "camera-shutter" || sfxItem.id === "typewriter-click") {
            var clickBuf = createNoiseBuffer(offline, dur);
            var src = offline.createBufferSource();
            src.buffer = clickBuf;
            var hp = offline.createBiquadFilter();
            hp.type = "highpass";
            hp.frequency.setValueAtTime(sfxItem.id === "typewriter-click" ? 1600 : 900, now);
            var cg = offline.createGain();
            cg.gain.setValueAtTime(0.9, now);
            cg.gain.exponentialRampToValueAtTime(0.001, dur * 0.55);
            src.connect(hp);
            hp.connect(cg);
            cg.connect(offline.destination);
            src.start(now);
        } else if (sfxItem.id === "paper-slap") {
            var pBuf = createNoiseBuffer(offline, dur);
            var pSrc = offline.createBufferSource();
            pSrc.buffer = pBuf;
            var pBp = offline.createBiquadFilter();
            pBp.type = "bandpass";
            pBp.frequency.setValueAtTime(1100, now);
            pBp.Q.setValueAtTime(1.5, now);
            var pg = offline.createGain();
            pg.gain.setValueAtTime(0.95, now);
            pg.gain.exponentialRampToValueAtTime(0.001, dur * 0.7);
            pSrc.connect(pBp);
            pBp.connect(pg);
            pg.connect(offline.destination);
            pSrc.start(now);
        } else if (sfxItem.id === "spring-boing") {
            var sOsc = offline.createOscillator();
            sOsc.type = "sine";
            sOsc.frequency.setValueAtTime(240, now);
            sOsc.frequency.exponentialRampToValueAtTime(680, dur * 0.4);
            sOsc.frequency.exponentialRampToValueAtTime(320, dur);
            var sg = offline.createGain();
            sg.gain.setValueAtTime(0.85, now);
            sg.gain.exponentialRampToValueAtTime(0.001, dur);
            sOsc.connect(sg);
            sg.connect(offline.destination);
            sOsc.start(now);
            sOsc.stop(dur);
        } else if (sfxItem.id === "chime-bell") {
            [1046.5, 1567.98].forEach(function (freq, idx) {
                var co = offline.createOscillator();
                co.type = "sine";
                var t0 = idx * 0.06;
                co.frequency.setValueAtTime(freq, t0);
                var cg2 = offline.createGain();
                cg2.gain.setValueAtTime(0.001, t0);
                cg2.gain.linearRampToValueAtTime(0.4, t0 + 0.015);
                cg2.gain.exponentialRampToValueAtTime(0.001, dur);
                co.connect(cg2);
                cg2.connect(offline.destination);
                co.start(t0);
                co.stop(dur);
            });
        } else if (sfxItem.id === "laser-whoosh") {
            var lOsc = offline.createOscillator();
            lOsc.type = "triangle";
            lOsc.frequency.setValueAtTime(920, now);
            lOsc.frequency.exponentialRampToValueAtTime(180, dur);
            var lg = offline.createGain();
            lg.gain.setValueAtTime(0.01, now);
            lg.gain.linearRampToValueAtTime(0.6, 0.04);
            lg.gain.exponentialRampToValueAtTime(0.001, dur);
            lOsc.connect(lg);
            lg.connect(offline.destination);
            lOsc.start(now);
            lOsc.stop(dur);
        } else if (sfxItem.id === "corporate-sting" || sfxItem.id === "lofi-chord" || sfxItem.id === "tech-pulse") {
            var notes = sfxItem.id === "corporate-sting" ? [523.25, 659.25, 783.99, 1046.5]
                : (sfxItem.id === "lofi-chord" ? [261.63, 311.13, 392.0, 466.16] : [220, 330, 440, 660]);
            notes.forEach(function (freq, idx) {
                var mo = offline.createOscillator();
                mo.type = sfxItem.id === "tech-pulse" ? "sawtooth" : "triangle";
                var t0 = sfxItem.id === "corporate-sting" ? (idx * 0.08) : 0;
                mo.frequency.setValueAtTime(freq, t0);
                var mf = offline.createBiquadFilter();
                mf.type = "lowpass";
                mf.frequency.setValueAtTime(sfxItem.id === "lofi-chord" ? 1100 : 2800, t0);
                var mg = offline.createGain();
                mg.gain.setValueAtTime(0.001, t0);
                mg.gain.linearRampToValueAtTime(0.24, t0 + 0.03);
                mg.gain.exponentialRampToValueAtTime(0.001, dur);
                mo.connect(mf);
                mf.connect(mg);
                mg.connect(offline.destination);
                mo.start(t0);
                mo.stop(dur);
            });
        } else if (sfxItem.id === "epic-hit") {
            var ehOsc = offline.createOscillator();
            ehOsc.type = "sine";
            ehOsc.frequency.setValueAtTime(110, now);
            ehOsc.frequency.exponentialRampToValueAtTime(32, dur * 0.9);
            var ehG = offline.createGain();
            ehG.gain.setValueAtTime(0.95, now);
            ehG.gain.exponentialRampToValueAtTime(0.001, dur);
            ehOsc.connect(ehG);
            ehG.connect(offline.destination);
            ehOsc.start(now);
            ehOsc.stop(dur);

            var ehNoise = offline.createBufferSource();
            ehNoise.buffer = createNoiseBuffer(offline, dur);
            var ehLp = offline.createBiquadFilter();
            ehLp.type = "lowpass";
            ehLp.frequency.setValueAtTime(1200, now);
            var ehNg = offline.createGain();
            ehNg.gain.setValueAtTime(0.45, now);
            ehNg.gain.exponentialRampToValueAtTime(0.001, dur * 0.6);
            ehNoise.connect(ehLp);
            ehLp.connect(ehNg);
            ehNg.connect(offline.destination);
            ehNoise.start(now);
        } else if (sfxItem.id === "page-flip" || sfxItem.id === "swipe-card") {
            var fSrc = offline.createBufferSource();
            fSrc.buffer = createNoiseBuffer(offline, dur);
            var fBp = offline.createBiquadFilter();
            fBp.type = "bandpass";
            fBp.frequency.setValueAtTime(sfxItem.id === "page-flip" ? 1900 : 900, now);
            fBp.frequency.exponentialRampToValueAtTime(3200, dur);
            var fGain = offline.createGain();
            fGain.gain.setValueAtTime(0.01, now);
            fGain.gain.linearRampToValueAtTime(0.7, dur * 0.35);
            fGain.gain.exponentialRampToValueAtTime(0.001, dur);
            fSrc.connect(fBp);
            fBp.connect(fGain);
            fGain.connect(offline.destination);
            fSrc.start(now);
        } else if (sfxItem.id === "coin-collect") {
            [987.77, 1318.51].forEach(function (freq, idx) {
                var co2 = offline.createOscillator();
                co2.type = "square";
                var t0 = idx * 0.075;
                co2.frequency.setValueAtTime(freq, t0);
                var cg3 = offline.createGain();
                cg3.gain.setValueAtTime(0.22, t0);
                cg3.gain.exponentialRampToValueAtTime(0.001, dur);
                co2.connect(cg3);
                cg3.connect(offline.destination);
                co2.start(t0);
                co2.stop(dur);
            });
        } else if (sfxItem.id === "vinyl-crackle" || sfxItem.id === "deep-drone") {
            if (sfxItem.id === "deep-drone") {
                var dOsc = offline.createOscillator();
                dOsc.type = "sawtooth";
                dOsc.frequency.setValueAtTime(65.41, now);
                var dLp = offline.createBiquadFilter();
                dLp.type = "lowpass";
                dLp.frequency.setValueAtTime(240, now);
                var dG = offline.createGain();
                dG.gain.setValueAtTime(0.01, now);
                dG.gain.linearRampToValueAtTime(0.4, 0.25);
                dG.gain.exponentialRampToValueAtTime(0.001, dur);
                dOsc.connect(dLp);
                dLp.connect(dG);
                dG.connect(offline.destination);
                dOsc.start(now);
                dOsc.stop(dur);
            } else {
                var vSrc = offline.createBufferSource();
                vSrc.buffer = createNoiseBuffer(offline, dur);
                var vHp = offline.createBiquadFilter();
                vHp.type = "bandpass";
                vHp.frequency.setValueAtTime(2800, now);
                var vG = offline.createGain();
                vG.gain.setValueAtTime(0.18, now);
                vSrc.connect(vHp);
                vHp.connect(vG);
                vG.connect(offline.destination);
                vSrc.start(now);
            }
        } else if (sfxItem.id === "yt-sub-bell") {
            [1174.66, 1760.0].forEach(function (freq, idx) {
                var yb = offline.createOscillator();
                yb.type = "sine";
                var t0 = idx * 0.14;
                yb.frequency.setValueAtTime(freq, t0);
                var ybg = offline.createGain();
                ybg.gain.setValueAtTime(0.001, t0);
                ybg.gain.linearRampToValueAtTime(0.5, t0 + 0.015);
                ybg.gain.exponentialRampToValueAtTime(0.001, dur);
                yb.connect(ybg);
                ybg.connect(offline.destination);
                yb.start(t0);
                yb.stop(dur);
            });
        } else if (sfxItem.id === "yt-like-pop") {
            var ylp = offline.createOscillator();
            ylp.type = "sine";
            ylp.frequency.setValueAtTime(420, now);
            ylp.frequency.exponentialRampToValueAtTime(1120, dur * 0.6);
            var ylpg = offline.createGain();
            ylpg.gain.setValueAtTime(0.8, now);
            ylpg.gain.exponentialRampToValueAtTime(0.001, dur);
            ylp.connect(ylpg);
            ylpg.connect(offline.destination);
            ylp.start(now);
            ylp.stop(dur);
        } else if (sfxItem.id === "yt-intro-whoosh") {
            var yiw = offline.createBufferSource();
            yiw.buffer = createNoiseBuffer(offline, dur);
            var yiwf = offline.createBiquadFilter();
            yiwf.type = "bandpass";
            yiwf.Q.setValueAtTime(2.0, now);
            yiwf.frequency.setValueAtTime(180, now);
            yiwf.frequency.exponentialRampToValueAtTime(3600, dur * 0.5);
            yiwf.frequency.exponentialRampToValueAtTime(240, dur);
            var yiwg = offline.createGain();
            yiwg.gain.setValueAtTime(0.01, now);
            yiwg.gain.exponentialRampToValueAtTime(0.9, dur * 0.45);
            yiwg.gain.exponentialRampToValueAtTime(0.001, dur);
            yiw.connect(yiwf);
            yiwf.connect(yiwg);
            yiwg.connect(offline.destination);
            yiw.start(now);
        } else if (sfxItem.id === "yt-outro-beat" || sfxItem.id === "yt-vlog-drop") {
            var beatNotes = sfxItem.id === "yt-outro-beat" ? [261.63, 329.63, 392.0, 523.25, 392.0, 523.25] : [130.81, 196.0, 261.63, 392.0];
            beatNotes.forEach(function (freq, idx) {
                var bo = offline.createOscillator();
                bo.type = "triangle";
                var t0 = idx * 0.35;
                if (t0 >= dur - 0.1) return;
                bo.frequency.setValueAtTime(freq, t0);
                var bg = offline.createGain();
                bg.gain.setValueAtTime(0.001, t0);
                bg.gain.linearRampToValueAtTime(0.35, t0 + 0.02);
                bg.gain.exponentialRampToValueAtTime(0.001, Math.min(dur, t0 + 0.45));
                bo.connect(bg);
                bg.connect(offline.destination);
                bo.start(t0);
                bo.stop(Math.min(dur, t0 + 0.45));
            });
        } else if (sfxItem.id === "yt-record-scratch") {
            var rs = offline.createOscillator();
            rs.type = "sawtooth";
            rs.frequency.setValueAtTime(680, now);
            rs.frequency.exponentialRampToValueAtTime(95, dur * 0.5);
            rs.frequency.exponentialRampToValueAtTime(420, dur * 0.8);
            var rsg = offline.createGain();
            rsg.gain.setValueAtTime(0.6, now);
            rsg.gain.exponentialRampToValueAtTime(0.001, dur);
            rs.connect(rsg);
            rsg.connect(offline.destination);
            rs.start(now);
            rs.stop(dur);
        } else if (sfxItem.id === "yt-level-up") {
            [523.25, 659.25, 783.99, 1046.5].forEach(function (freq, idx) {
                var lu = offline.createOscillator();
                lu.type = "square";
                var t0 = idx * 0.11;
                lu.frequency.setValueAtTime(freq, t0);
                var lug = offline.createGain();
                lug.gain.setValueAtTime(0.22, t0);
                lug.gain.exponentialRampToValueAtTime(0.001, Math.min(dur, t0 + 0.28));
                lu.connect(lug);
                lug.connect(offline.destination);
                lu.start(t0);
                lu.stop(Math.min(dur, t0 + 0.28));
            });
        } else if (sfxItem.id === "yt-cine-boom") {
            var cb = offline.createOscillator();
            cb.type = "sine";
            cb.frequency.setValueAtTime(98, now);
            cb.frequency.exponentialRampToValueAtTime(28, dur * 0.9);
            var cbg = offline.createGain();
            cbg.gain.setValueAtTime(0.95, now);
            cbg.gain.exponentialRampToValueAtTime(0.001, dur);
            cb.connect(cbg);
            cbg.connect(offline.destination);
            cb.start(now);
            cb.stop(dur);
        } else {
            // vinyl-stop
            var vOsc = offline.createOscillator();
            vOsc.type = "sawtooth";
            vOsc.frequency.setValueAtTime(420, now);
            vOsc.frequency.exponentialRampToValueAtTime(38, dur);
            var lp = offline.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.setValueAtTime(1800, now);
            lp.frequency.exponentialRampToValueAtTime(140, dur);
            var vg = offline.createGain();
            vg.gain.setValueAtTime(0.55, now);
            vg.gain.exponentialRampToValueAtTime(0.001, dur);
            vOsc.connect(lp);
            lp.connect(vg);
            vg.connect(offline.destination);
            vOsc.start(now);
            vOsc.stop(dur);
        }

        return offline.startRendering().then(function (rendered) {
            bufferCache[sfxItem.id] = rendered;
            return rendered;
        });
    }

    function drawWaveform(canvas, audioBuffer, progressRatio) {
        if (!canvas) return;
        var ctx2d = canvas.getContext("2d");
        var w = canvas.width;
        var h = canvas.height;
        ctx2d.clearRect(0, 0, w, h);

        var data = audioBuffer ? audioBuffer.getChannelData(0) : null;
        var bars = 56;
        var barW = Math.floor(w / bars);
        for (var i = 0; i < bars; i++) {
            var amp = 0.15;
            if (data) {
                var start = Math.floor((i / bars) * data.length);
                var end = Math.min(data.length, start + Math.floor(data.length / bars));
                var peak = 0;
                for (var j = start; j < end; j++) {
                    var v = Math.abs(data[j]);
                    if (v > peak) peak = v;
                }
                amp = Math.max(0.08, Math.min(1, peak));
            }
            var barH = Math.max(4, amp * (h - 12));
            var x = i * barW + 1;
            var y = (h - barH) / 2;
            var played = i / bars <= progressRatio;
            ctx2d.fillStyle = played ? "#2f80ff" : "#3f3f4a";
            ctx2d.fillRect(x, y, Math.max(2, barW - 2), barH);
        }
    }

    function stopPreview() {
        if (waveAnimId) {
            cancelAnimationFrame(waveAnimId);
            waveAnimId = null;
        }
        if (activeSource) {
            try { activeSource.stop(); } catch (e) {}
            activeSource = null;
        }
        if (activeHtmlAudio) {
            try {
                activeHtmlAudio.pause();
                activeHtmlAudio.currentTime = 0;
            } catch (e) {}
            activeHtmlAudio = null;
        }
    }

    function previewSfx(sfxItem, canvas) {
        stopPreview();
        var ctx = getAudioContext();

        if (sfxItem.filePath) {
            var audio = new Audio("file:///" + sfxItem.filePath.replace(/\\/g, "/"));
            audio.volume = masterVolume;
            activeHtmlAudio = audio;
            audio.play().catch(function () {});
            var startMs = performance.now();
            function tickLocal() {
                if (!activeHtmlAudio) return;
                var p = audio.duration ? Math.min(1, audio.currentTime / audio.duration) : ((performance.now() - startMs) % 1000) / 1000;
                drawWaveform(canvas, null, p);
                waveAnimId = requestAnimationFrame(tickLocal);
            }
            tickLocal();
            return;
        }

        renderBuiltinBuffer(sfxItem).then(function (buf) {
            var src = ctx.createBufferSource();
            src.buffer = buf;
            var gainNode = ctx.createGain();
            gainNode.gain.value = masterVolume;
            src.connect(gainNode);
            gainNode.connect(ctx.destination);
            src.start(0);
            activeSource = src;

            var startTime = performance.now();
            var durMs = buf.duration * 1000;
            function animateWave() {
                var elapsed = performance.now() - startTime;
                var ratio = Math.min(1, elapsed / durMs);
                drawWaveform(canvas, buf, ratio);
                if (ratio < 1 && activeSource === src) {
                    waveAnimId = requestAnimationFrame(animateWave);
                }
            }
            animateWave();
        });
    }

    function audioBufferToWavArrayBuffer(audioBuffer) {
        var numSamples = audioBuffer.length;
        var dataSize = numSamples * 2;
        var buffer = new ArrayBuffer(44 + dataSize);
        var view = new DataView(buffer);

        function writeStr(offset, str) {
            for (var i = 0; i < str.length; i++) {
                view.setUint8(offset + i, str.charCodeAt(i));
            }
        }

        writeStr(0, "RIFF");
        view.setUint32(4, 36 + dataSize, true);
        writeStr(8, "WAVE");
        writeStr(12, "fmt ");
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true); // PCM
        view.setUint16(22, 1, true); // Mono
        view.setUint32(24, SAMPLE_RATE, true);
        view.setUint32(28, SAMPLE_RATE * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        writeStr(36, "data");
        view.setUint32(40, dataSize, true);

        var samples = audioBuffer.getChannelData(0);
        var offset = 44;
        for (var i = 0; i < numSamples; i++) {
            var s = Math.max(-1, Math.min(1, samples[i]));
            view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
            offset += 2;
        }
        return buffer;
    }

    function ensureWavFileOnDisk(sfxItem) {
        if (sfxItem.filePath) {
            return Promise.resolve(sfxItem.filePath);
        }
        return renderBuiltinBuffer(sfxItem).then(function (buf) {
            if (typeof require === "function") {
                var fs = require("fs");
                var path = require("path");
                var os = require("os");
                var outDir = path.join(os.tmpdir(), "TextLayr_SFX");
                if (!fs.existsSync(outDir)) {
                    fs.mkdirSync(outDir, { recursive: true });
                }
                var outPath = path.join(outDir, sfxItem.id + ".wav");
                var wavArrayBuf = audioBufferToWavArrayBuffer(buf);
                fs.writeFileSync(outPath, Buffer.from(wavArrayBuf));
                return outPath;
            }
            return sfxItem.id + ".wav";
        });
    }

    function getSfxForMotion(motionKey, overrideId) {
        if (overrideId && overrideId !== "auto" && CAPTION_SFX_IDS.indexOf(overrideId) !== -1) {
            return BUILTIN_SFX.find(function (s) { return s.id === overrideId; }) || BUILTIN_SFX[0];
        }
        var sfxId = MOTION_TO_SFX[motionKey] || "subtle-tick";
        return BUILTIN_SFX.find(function (s) { return s.id === sfxId; }) || BUILTIN_SFX[0];
    }

    global.TextLayrSFX = {
        getBuiltinList: function () { return BUILTIN_SFX.slice(); },
        getCategoryMeta: function (cat) { return CATEGORY_META[cat] || CATEGORY_META.local; },
        getSfxForMotion: getSfxForMotion,
        preview: previewSfx,
        stop: stopPreview,
        setVolume: function (v) {
            masterVolume = Math.max(0, Math.min(1, Number(v)));
            if (activeHtmlAudio) activeHtmlAudio.volume = masterVolume;
        },
        ensureWavFileOnDisk: ensureWavFileOnDisk
    };
})(window);
