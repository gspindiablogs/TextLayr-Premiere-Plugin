/**
 * TextLayr Studio — MOGRT (.mogrt) Engine
 * Scans Adobe Motion Graphics Template folders, extracts embedded thumb.png / thumb.mp4 /
 * definition.json from .mogrt ZIP archives, and provides live hover previews.
 */
(function (global) {
    "use strict";

    function extractZipEntry(buffer, targetNames) {
        if (typeof require !== "function") return null;
        var zlib = require("zlib");

        // Locate End of Central Directory (0x06054b50)
        var eocdOffset = -1;
        for (var i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) {
            if (buffer.readUInt32LE(i) === 0x06054b50) {
                eocdOffset = i;
                break;
            }
        }
        if (eocdOffset < 0) return null;

        var cdOffset = buffer.readUInt32LE(eocdOffset + 16);
        var cdEntries = buffer.readUInt16LE(eocdOffset + 10);
        var pos = cdOffset;

        for (var e = 0; e < cdEntries; e++) {
            if (pos + 46 > buffer.length || buffer.readUInt32LE(pos) !== 0x02014b50) break;
            var method = buffer.readUInt16LE(pos + 10);
            var compSize = buffer.readUInt32LE(pos + 20);
            var nameLen = buffer.readUInt16LE(pos + 28);
            var extraLen = buffer.readUInt16LE(pos + 30);
            var commentLen = buffer.readUInt16LE(pos + 32);
            var localHeaderOffset = buffer.readUInt32LE(pos + 42);
            var fileName = buffer.toString("utf8", pos + 46, pos + 46 + nameLen);
            pos += 46 + nameLen + extraLen + commentLen;

            var baseName = fileName.split("/").pop().toLowerCase();
            if (targetNames.indexOf(baseName) !== -1) {
                if (localHeaderOffset + 30 > buffer.length) continue;
                var lhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
                var lhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
                var dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
                var compressed = buffer.subarray(dataStart, dataStart + compSize);
                try {
                    var data = method === 0 ? compressed : (method === 8 ? zlib.inflateRawSync(compressed) : null);
                    if (data) {
                        return { name: baseName, data: data };
                    }
                } catch (err) {}
            }
        }
        return null;
    }

    function inspectMogrtFile(filePath) {
        var name = filePath.split(/[\\/]/).pop().replace(/\.mogrt$/i, "");
        var item = {
            id: "mogrt:" + filePath,
            name: name,
            filePath: filePath,
            thumbUrl: null,
            videoUrl: null,
            meta: "MOGRT Template"
        };

        if (typeof require === "function") {
            try {
                var fs = require("fs");
                var buf = fs.readFileSync(filePath);
                var defEntry = extractZipEntry(buf, ["definition.json"]);
                if (defEntry) {
                    try {
                        var def = JSON.parse(defEntry.data.toString("utf8"));
                        if (def.capsuleName) item.name = def.capsuleName;
                        if (def.sourceInfo && def.sourceInfo.width && def.sourceInfo.height) {
                            item.meta = def.sourceInfo.width + "×" + def.sourceInfo.height + " • MOGRT";
                        }
                    } catch (e) {}
                }

                var thumbPng = extractZipEntry(buf, ["thumb.png", "thumbnail.png"]);
                if (thumbPng) {
                    item.thumbUrl = "data:image/png;base64," + thumbPng.data.toString("base64");
                }

                var thumbMp4 = extractZipEntry(buf, ["thumb.mp4", "thumbnail.mp4"]);
                if (thumbMp4) {
                    var path = require("path");
                    var os = require("os");
                    var cacheDir = path.join(os.tmpdir(), "TextLayr_MOGRT_Thumbs");
                    if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
                    var safe = name.replace(/[^a-zA-Z0-9_-]/g, "_");
                    var vidPath = path.join(cacheDir, safe + ".mp4");
                    fs.writeFileSync(vidPath, thumbMp4.data);
                    item.videoUrl = "file:///" + vidPath.replace(/\\/g, "/");
                }
            } catch (e) {}
        }

        return item;
    }

    function scanSystemMogrtFolders() {
        var found = [];
        if (typeof require !== "function") return found;
        var fs = require("fs");
        var path = require("path");
        var os = require("os");

        var candidateDirs = [];
        if (process.env.APPDATA) {
            candidateDirs.push(path.join(process.env.APPDATA, "Adobe", "Common", "Motion Graphics Templates"));
        }
        candidateDirs.push(path.join(os.homedir(), "Documents", "Adobe", "Premiere Pro"));
        candidateDirs.push(path.join(os.homedir(), "Library", "Application Support", "Adobe", "Common", "Motion Graphics Templates"));
        candidateDirs.push("E:\\ALL FILES\\Studios_Planet_4000_Deluxe_Bundle_Collection");

        function walk(dir, depth) {
            if (depth > 4 || !fs.existsSync(dir)) return;
            try {
                var entries = fs.readdirSync(dir, { withFileTypes: true });
                entries.forEach(function (ent) {
                    var full = path.join(dir, ent.name);
                    if (ent.isDirectory()) {
                        walk(full, depth + 1);
                    } else if (ent.isFile() && ent.name.toLowerCase().endsWith(".mogrt")) {
                        found.push(inspectMogrtFile(full));
                    }
                });
            } catch (e) {}
        }

        candidateDirs.forEach(function (d) { walk(d, 0); });
        return found;
    }

    global.TextLayrMOGRT = {
        inspectFile: inspectMogrtFile,
        scanSystemFolders: scanSystemMogrtFolders
    };
})(window);
