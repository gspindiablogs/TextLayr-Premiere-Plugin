/**
 * TextLayr Studio — WordCaps Tools Module
 * Integrates WordCaps Safe-Zone Checker (TikTok/Reels/Shorts/All-in-One)
 * and Subtitle Converter / Timing Shifter (SRT / VTT).
 */
(function (global) {
    "use strict";

    var SAFE_ZONES = {
        tiktok: { name: "TikTok", t: 240, b: 660, r: 120, l: 120, png: "tiktok_safe_zone_1080x1920.png" },
        reels: { name: "Instagram Reels", t: 220, b: 672, r: 130, l: 60, png: "reels_safe_zone_1080x1920.png" },
        shorts: { name: "YouTube Shorts", t: 288, b: 672, r: 192, l: 48, png: "shorts_safe_zone_1080x1920.png" },
        combined: { name: "All-in-One", t: 288, b: 672, r: 192, l: 120, png: "combined_safe_zone_1080x1920.png" }
    };

    function getSafeZonePngPath(zoneKey) {
        var z = SAFE_ZONES[zoneKey];
        if (!z) return null;
        if (typeof global.CSInterface === "function" && global.SystemPath) {
            try {
                var ext = new global.CSInterface().getSystemPath(global.SystemPath.EXTENSION);
                if (ext && typeof require === "function") {
                    return require("path").join(ext.replace(/^file:\/+/i, ""), "assets", "safe-zones", "png", z.png);
                }
            } catch (e) {}
        }
        if (typeof require === "function") {
            var path = require("path");
            if (typeof window !== "undefined" && window.location && window.location.pathname) {
                var locPath = decodeURIComponent(window.location.pathname).replace(/^\/([A-Za-z]:)/, "$1");
                if (locPath.toLowerCase().indexOf("index.html") !== -1) {
                    return path.resolve(path.dirname(locPath), "..", "assets", "safe-zones", "png", z.png);
                }
            }
            return path.resolve(__dirname, "..", "..", "assets", "safe-zones", "png", z.png);
        }
        return "../assets/safe-zones/png/" + z.png;
    }

    function parseTimestampToMs(ts) {
        var m = String(ts).trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{3})$/);
        if (!m) return 0;
        var h = parseInt(m[1] || "0", 10);
        var min = parseInt(m[2], 10);
        var s = parseInt(m[3], 10);
        var ms = parseInt(m[4], 10);
        return ((h * 3600) + (min * 60) + s) * 1000 + ms;
    }

    function formatMsToSrt(ms) {
        var clamped = Math.max(0, Math.round(ms));
        var h = Math.floor(clamped / 3600000);
        var m = Math.floor((clamped % 3600000) / 60000);
        var s = Math.floor((clamped % 60000) / 1000);
        var rem = clamped % 1000;
        function pad(n, len) {
            var str = String(n);
            while (str.length < len) str = "0" + str;
            return str;
        }
        return pad(h, 2) + ":" + pad(m, 2) + ":" + pad(s, 2) + "," + pad(rem, 3);
    }

    function convertAndShiftToSrt(rawText, offsetMs) {
        var shift = parseInt(offsetMs, 10) || 0;
        var normalized = String(rawText || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
        var blocks = normalized.split(/\n{2,}/);
        var cues = [];

        blocks.forEach(function (block) {
            var lines = block.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
            if (lines.length === 0) return;
            if (lines[0].toUpperCase().indexOf("WEBVTT") === 0) return;

            var timeIdx = -1;
            for (var i = 0; i < lines.length; i++) {
                if (lines[i].indexOf("-->") !== -1) {
                    timeIdx = i;
                    break;
                }
            }
            if (timeIdx === -1) return;

            var parts = lines[timeIdx].split("-->");
            var startMs = parseTimestampToMs(parts[0]) + shift;
            var endMs = parseTimestampToMs(parts[1].trim().split(/\s+/)[0]) + shift;
            if (endMs <= startMs) endMs = startMs + 400;
            var textLines = lines.slice(timeIdx + 1).join("\r\n");
            if (textLines) {
                cues.push({ start: startMs, end: endMs, text: textLines });
            }
        });

        return cues.map(function (c, idx) {
            return (idx + 1) + "\r\n" + formatMsToSrt(c.start) + " --> " + formatMsToSrt(c.end) + "\r\n" + c.text;
        }).join("\r\n\r\n") + (cues.length ? "\r\n" : "");
    }

    function writeShiftedSrtFile(rawText, offsetMs, baseName) {
        var srt = convertAndShiftToSrt(rawText, offsetMs);
        if (!srt) return null;
        if (typeof require === "function") {
            var fs = require("fs");
            var path = require("path");
            var os = require("os");
            var dir = path.join(os.tmpdir(), "TextLayr_Captions");
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
            var safe = (baseName || "wordcaps_converted").replace(/[^a-zA-Z0-9_-]/g, "_");
            var outPath = path.join(dir, safe + ".srt");
            fs.writeFileSync(outPath, srt, "utf8");
            return outPath;
        }
        return null;
    }

    global.WordCapsTools = {
        SAFE_ZONES: SAFE_ZONES,
        getSafeZonePngPath: getSafeZonePngPath,
        convertAndShiftToSrt: convertAndShiftToSrt,
        writeShiftedSrtFile: writeShiftedSrtFile
    };
})(window);
