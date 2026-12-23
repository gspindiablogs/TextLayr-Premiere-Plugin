/**
 * TextLayr Studio — Premiere Pro ExtendScript Host Bridge
 * ES3-compatible ExtendScript for Adobe Premiere Pro CEP Panel.
 */

function _tlJsonEscape(str) {
    if (str === null || str === undefined) {
        return "";
    }
    return String(str)
        .replace(/\\/g, "\\\\")
        .replace(/"/g, '\\"')
        .replace(/\r/g, "\\r")
        .replace(/\n/g, "\\n")
        .replace(/\t/g, "\\t");
}

function _tlJsonResult(ok, dataObj) {
    var parts = ['"ok":' + (ok ? "true" : "false")];
    if (dataObj) {
        for (var k in dataObj) {
            if (dataObj.hasOwnProperty(k)) {
                var v = dataObj[k];
                if (typeof v === "number" || typeof v === "boolean") {
                    parts.push('"' + _tlJsonEscape(k) + '":' + String(v));
                } else {
                    parts.push('"' + _tlJsonEscape(k) + '":"' + _tlJsonEscape(v) + '"');
                }
            }
        }
    }
    return "{" + parts.join(",") + "}";
}

function _tlFindOrCreateBin(parentItem, binName) {
    if (!parentItem) {
        return null;
    }
    for (var i = 0; i < parentItem.children.numItems; i++) {
        var child = parentItem.children[i];
        if (child.type === ProjectItemType.BIN && child.name === binName) {
            return child;
        }
    }
    return parentItem.createBin(binName);
}

function _tlFindItemByMediaPath(bin, targetPath) {
    if (!bin) {
        return null;
    }
    var normalizedTarget = String(targetPath).replace(/\\/g, "/").toLowerCase();
    for (var i = 0; i < bin.children.numItems; i++) {
        var item = bin.children[i];
        if (item.type === ProjectItemType.BIN) {
            var nested = _tlFindItemByMediaPath(item, targetPath);
            if (nested) {
                return nested;
            }
        } else if (item.getMediaPath) {
            var mp = String(item.getMediaPath()).replace(/\\/g, "/").toLowerCase();
            if (mp === normalizedTarget) {
                return item;
            }
        }
    }
    return null;
}

function TextLayr_getEnvironmentInfo() {
    try {
        if (!app || !app.project) {
            return _tlJsonResult(false, { error: "No open Premiere Pro project." });
        }
        var seq = app.project.activeSequence;
        if (!seq) {
            return _tlJsonResult(true, {
                hasSequence: false,
                projectName: app.project.name || "Untitled"
            });
        }
        var pos = seq.getPlayerPosition();
        var playheadSeconds = pos ? pos.seconds : 0;
        var vTracks = seq.videoTracks ? seq.videoTracks.numTracks : 0;
        var aTracks = seq.audioTracks ? seq.audioTracks.numTracks : 0;
        var seqFps = 30;
        try {
            var stg = seq.getSettings ? seq.getSettings() : null;
            if (stg && stg.videoFrameRate && stg.videoFrameRate.seconds > 0) {
                seqFps = Math.round(1 / stg.videoFrameRate.seconds);
            }
        } catch (efps) {}

        return _tlJsonResult(true, {
            hasSequence: true,
            projectName: app.project.name || "Untitled",
            sequenceName: seq.name || "Sequence",
            playheadSeconds: playheadSeconds,
            videoTracks: vTracks,
            audioTracks: aTracks,
            width: seq.frameSizeHorizontal || 1080,
            height: seq.frameSizeVertical || 1920,
            fps: seqFps
        });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}

function _tlClipPayload(clip, path) {
    return {
        mediaPath: path,
        clipName: clip.name || clip.projectItem.name || "Clip",
        timelineStartSec: (clip.start && typeof clip.start.seconds === "number") ? clip.start.seconds : 0,
        inPointSec: (clip.inPoint && typeof clip.inPoint.seconds === "number") ? clip.inPoint.seconds : 0,
        outPointSec: (clip.outPoint && typeof clip.outPoint.seconds === "number") ? clip.outPoint.seconds : 0
    };
}

function TextLayr_getSelectedClipPath() {
    try {
        if (!app || !app.project || !app.project.activeSequence) {
            return _tlJsonResult(false, { error: "No active sequence." });
        }
        var seq = app.project.activeSequence;
        var selection = seq.getSelection();
        if (selection && selection.length > 0) {
            for (var i = 0; i < selection.length; i++) {
                var clip = selection[i];
                if (clip && clip.projectItem && clip.projectItem.getMediaPath) {
                    var path = clip.projectItem.getMediaPath();
                    if (path && path.length > 0) {
                        return _tlJsonResult(true, _tlClipPayload(clip, path));
                    }
                }
            }
        }

        // Fallback: find clip under playhead or first clip on video/audio tracks
        var pos = seq.getPlayerPosition();
        var playSec = pos ? pos.seconds : 0;
        var trackGroups = [seq.videoTracks, seq.audioTracks];
        for (var g = 0; g < trackGroups.length; g++) {
            var tracks = trackGroups[g];
            if (!tracks) continue;
            for (var t = 0; t < tracks.numTracks; t++) {
                var tr = tracks[t];
                if (!tr || !tr.clips) continue;
                for (var c = 0; c < tr.clips.numItems; c++) {
                    var cl = tr.clips[c];
                    if (cl && cl.projectItem && cl.projectItem.getMediaPath) {
                        var mp = cl.projectItem.getMediaPath();
                        if (mp && mp.length > 0 && cl.start.seconds <= playSec && cl.end.seconds >= playSec) {
                            return _tlJsonResult(true, _tlClipPayload(cl, mp));
                        }
                    }
                }
            }
        }
        for (var g2 = 0; g2 < trackGroups.length; g2++) {
            var tracks2 = trackGroups[g2];
            if (!tracks2) continue;
            for (var t2 = 0; t2 < tracks2.numTracks; t2++) {
                var tr2 = tracks2[t2];
                if (!tr2 || !tr2.clips) continue;
                for (var c2 = 0; c2 < tr2.clips.numItems; c2++) {
                    var cl2 = tr2.clips[c2];
                    if (cl2 && cl2.projectItem && cl2.projectItem.getMediaPath) {
                        var mp2 = cl2.projectItem.getMediaPath();
                        if (mp2 && mp2.length > 0) {
                            return _tlJsonResult(true, _tlClipPayload(cl2, mp2));
                        }
                    }
                }
            }
        }
        return _tlJsonResult(false, { error: "Add a video or audio clip to the timeline first." });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}

function TextLayr_importAndInsertAudio(filePath, targetTrackIndex) {
    try {
        if (!app || !app.project) {
            return _tlJsonResult(false, { error: "No open Premiere Pro project." });
        }
        var seq = app.project.activeSequence;
        if (!seq) {
            return _tlJsonResult(false, { error: "Open a sequence before inserting Sound FX." });
        }
        var trackIdx = parseInt(targetTrackIndex, 10);
        if (isNaN(trackIdx) || trackIdx < 0) {
            trackIdx = 0;
        }
        if (trackIdx >= seq.audioTracks.numTracks) {
            trackIdx = seq.audioTracks.numTracks - 1;
        }
        if (trackIdx < 0) {
            return _tlJsonResult(false, { error: "No audio tracks available in active sequence." });
        }

        var bin = _tlFindOrCreateBin(app.project.rootItem, "TextLayr Sound FX");
        var item = _tlFindItemByMediaPath(app.project.rootItem, filePath);
        if (!item) {
            var importOk = app.project.importFiles([filePath], true, bin, false);
            if (!importOk) {
                return _tlJsonResult(false, { error: "Failed to import audio file: " + filePath });
            }
            item = _tlFindItemByMediaPath(bin, filePath) || _tlFindItemByMediaPath(app.project.rootItem, filePath);
        }
        if (!item) {
            return _tlJsonResult(false, { error: "Imported audio item not found in project." });
        }

        var pos = seq.getPlayerPosition();
        var track = seq.audioTracks[trackIdx];
        track.insertClip(item, pos.seconds);

        return _tlJsonResult(true, {
            message: "Inserted Sound FX on A" + (trackIdx + 1),
            track: "A" + (trackIdx + 1),
            time: pos.seconds
        });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}

function TextLayr_insertSfxAtOffsets(filePath, targetTrackIndex, offsetSecondsCsv) {
    try {
        if (!app || !app.project || !app.project.activeSequence) {
            return _tlJsonResult(false, { error: "Open a sequence before inserting word-by-word Sound FX." });
        }
        var seq = app.project.activeSequence;
        var trackIdx = parseInt(targetTrackIndex, 10);
        if (isNaN(trackIdx) || trackIdx < 0) trackIdx = 0;
        if (trackIdx >= seq.audioTracks.numTracks) trackIdx = seq.audioTracks.numTracks - 1;
        if (trackIdx < 0) return _tlJsonResult(false, { error: "No audio tracks available." });

        var bin = _tlFindOrCreateBin(app.project.rootItem, "TextLayr Sound FX");
        var item = _tlFindItemByMediaPath(app.project.rootItem, filePath);
        if (!item) {
            app.project.importFiles([filePath], true, bin, false);
            item = _tlFindItemByMediaPath(bin, filePath) || _tlFindItemByMediaPath(app.project.rootItem, filePath);
        }
        if (!item) return _tlJsonResult(false, { error: "Imported SFX item not found." });

        var pos = seq.getPlayerPosition();
        var baseSec = pos ? pos.seconds : 0;
        var track = seq.audioTracks[trackIdx];
        var parts = String(offsetSecondsCsv || "0").split(",");
        var count = 0;
        for (var i = 0; i < parts.length; i++) {
            var off = parseFloat(parts[i]);
            if (!isNaN(off)) {
                track.insertClip(item, baseSec + off);
                count++;
            }
        }
        return _tlJsonResult(true, {
            message: "Inserted " + count + " word-synced Sound FX on A" + (trackIdx + 1),
            count: count
        });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}

function _tlFindAvailableVideoTrack(seq, preferredIdx, startSec) {
    if (!seq || !seq.videoTracks || seq.videoTracks.numTracks === 0) return 0;
    var num = seq.videoTracks.numTracks;
    var startIdx = (typeof preferredIdx === "number" && preferredIdx >= 0 && preferredIdx < num) ? preferredIdx : 1;
    if (startIdx >= num) startIdx = num - 1;

    // Check preferredIdx upward for a track with no clip overlapping startSec
    for (var t = startIdx; t < num; t++) {
        var tr = seq.videoTracks[t];
        var busy = false;
        if (tr && tr.clips) {
            for (var c = 0; c < tr.clips.numItems; c++) {
                var cl = tr.clips[c];
                if (cl.start.seconds <= startSec && cl.end.seconds >= startSec) {
                    busy = true;
                    break;
                }
            }
        }
        if (!busy) return t;
    }
    return num - 1;
}

function TextLayr_insertMogrt(mogrtPath, targetVideoTrackIndex, targetAudioTrackIndex) {
    try {
        if (!app || !app.project) {
            return _tlJsonResult(false, { error: "No open Premiere Pro project." });
        }
        var seq = app.project.activeSequence;
        if (!seq) {
            return _tlJsonResult(false, { error: "Open a sequence before inserting a MOGRT." });
        }
        var pos = seq.getPlayerPosition();
        var vIdx = _tlFindAvailableVideoTrack(seq, parseInt(targetVideoTrackIndex, 10), pos ? pos.seconds : 0);
        var aIdx = parseInt(targetAudioTrackIndex, 10);
        if (isNaN(aIdx) || aIdx < 0) {
            aIdx = 0;
        }
        if (aIdx >= seq.audioTracks.numTracks) {
            aIdx = seq.audioTracks.numTracks - 1;
        }

        var ticks = pos.ticks;
        var trackItem = seq.importMGT(mogrtPath, ticks, vIdx, aIdx);
        if (!trackItem) {
            return _tlJsonResult(false, { error: "Premiere Pro could not import MOGRT: " + mogrtPath });
        }

        return _tlJsonResult(true, {
            message: "Inserted MOGRT on V" + (vIdx + 1),
            track: "V" + (vIdx + 1),
            time: pos.seconds
        });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}

function TextLayr_importCaptionSrt(srtPath, binName) {
    try {
        if (!app || !app.project) {
            return _tlJsonResult(false, { error: "No open Premiere Pro project." });
        }
        var targetBinName = binName || "TextLayr Captions";
        var bin = _tlFindOrCreateBin(app.project.rootItem, targetBinName);
        var importOk = app.project.importFiles([srtPath], true, bin, false);
        if (!importOk) {
            return _tlJsonResult(false, { error: "Failed to import SRT file." });
        }
        return _tlJsonResult(true, {
            message: "Imported SRT into bin '" + targetBinName + "'"
        });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}

function TextLayr_applySrtToTimeline(srtPath, binName, startSecOverride) {
    try {
        if (!app || !app.project) {
            return _tlJsonResult(false, { error: "No open Premiere Pro project." });
        }
        var seq = app.project.activeSequence;
        if (!seq) {
            return _tlJsonResult(false, { error: "Open a sequence before applying captions to timeline." });
        }
        var srtFile = new File(srtPath);
        if (!srtFile.exists || srtFile.length < 10) {
            return _tlJsonResult(false, { error: "Generated SRT file is empty (no speech detected)." });
        }
        var targetBinName = binName || "TextLayr Captions";
        var bin = _tlFindOrCreateBin(app.project.rootItem, targetBinName);
        var importOk = app.project.importFiles([srtPath], true, bin, false);
        if (!importOk) {
            return _tlJsonResult(false, { error: "Premiere Pro could not import SRT file: " + srtPath });
        }
        var item = _tlFindItemByMediaPath(bin, srtPath) || _tlFindItemByMediaPath(app.project.rootItem, srtPath);
        if (!item) {
            return _tlJsonResult(false, { error: "Imported SRT item not found." });
        }

        var pos = seq.getPlayerPosition();
        var startSec = (typeof startSecOverride === "number" && !isNaN(startSecOverride)) ? startSecOverride : (pos ? pos.seconds : 0);

        if (typeof seq.createCaptionTrack === "function") {
            var created = false;
            try { created = seq.createCaptionTrack(item, startSec, "Subtitle"); } catch (e1) {}
            if (!created) {
                try { created = seq.createCaptionTrack(item, startSec); } catch (e2) {}
            }
            if (!created) {
                try { created = seq.createCaptionTrack(item, 0); } catch (e3) {}
            }
            if (created) {
                return _tlJsonResult(true, {
                    message: "Added captions on new Caption layer at " + startSec.toFixed(1) + "s"
                });
            }
        }

        return _tlJsonResult(true, {
            message: "Imported SRT into '" + targetBinName + "' bin (drag onto Caption track)"
        });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}

function TextLayr_importEditableGraphicsXml(xmlPath, targetVideoTrackIndex, startSecOverride, seqName) {
    try {
        if (!app || !app.project) {
            return _tlJsonResult(false, { error: "No open Premiere Pro project." });
        }
        var seq = app.project.activeSequence;
        if (!seq) {
            return _tlJsonResult(false, { error: "Open a sequence before applying captions." });
        }
        var beforeSeqCount = app.project.sequences ? app.project.sequences.numSequences : 0;
        var importOk = app.project.importFiles([xmlPath], true, app.project.rootItem, false);
        if (!importOk) {
            importOk = app.project.importFiles([xmlPath], false, app.project.rootItem, false);
        }
        if (!importOk) {
            return _tlJsonResult(false, { error: "Premiere Pro could not import AutoCaptions XML: " + xmlPath });
        }

        // Find the newly imported sequence ProjectItem
        var foundItem = null;
        if (app.project.sequences && app.project.sequences.numSequences > beforeSeqCount) {
            var newSeq = app.project.sequences[app.project.sequences.numSequences - 1];
            if (newSeq && newSeq.projectItem) {
                foundItem = newSeq.projectItem;
            }
        }
        if (!foundItem && seqName && app.project.rootItem && app.project.rootItem.children) {
            for (var j = app.project.rootItem.children.numItems - 1; j >= 0; j--) {
                var rChild = app.project.rootItem.children[j];
                if (rChild && (rChild.name === seqName || (typeof rChild.isSequence === "function" && rChild.isSequence() && rChild.name.indexOf("AutoCaptions") !== -1))) {
                    foundItem = rChild;
                    break;
                }
            }
        }
        if (!foundItem) {
            return _tlJsonResult(false, { error: "Imported AutoCaptions sequence not found in bin." });
        }

        var pos = seq.getPlayerPosition();
        var insertAt = (typeof startSecOverride === "number" && !isNaN(startSecOverride)) ? startSecOverride : (pos ? pos.seconds : 0);
        var reqIdx = parseInt(targetVideoTrackIndex, 10);
        if (isNaN(reqIdx) || reqIdx < 0) reqIdx = 1;
        var vIdx = _tlFindAvailableVideoTrack(seq, reqIdx, insertAt);
        seq.videoTracks[vIdx].insertClip(foundItem, insertAt);

        return _tlJsonResult(true, {
            message: "Added Editable Essential Graphics (AutoCaptions) on V" + (vIdx + 1) + " — double-click to edit!",
            track: "V" + (vIdx + 1),
            trackIndex: vIdx,
            time: insertAt
        });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}

function TextLayr_openPrfpsetFolder(prfpsetPath) {
    try {
        var f = new File(prfpsetPath);
        if (f.exists && f.parent) {
            f.parent.execute();
            return _tlJsonResult(true, { message: "Opened .prfpset folder — drag '600 + Effects - Premiere Pro.prfpset' into Effects -> Presets!" });
        }
        return _tlJsonResult(false, { error: "File not found: " + prfpsetPath });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}

function _tlResolveFallbackEffectName(presetName, folderName) {
    var s = ((presetName || "") + " " + (folderName || "")).toLowerCase();
    if (s.indexOf("black & white") !== -1 || s.indexOf("b&w") !== -1) return "Black & White";
    if (s.indexOf("mirror") !== -1) return "Mirror";
    if (s.indexOf("chromatic") !== -1 || s.indexOf("rgb") !== -1) return "VR Chromatic Aberrations";
    if (s.indexOf("glitch") !== -1) return "VR Digital Glitch";
    if (s.indexOf("dof") !== -1 || s.indexOf("blur") !== -1) return "Gaussian Blur";
    if (s.indexOf("turbulent") !== -1) return "Turbulent Displace";
    if (s.indexOf("fisheye") !== -1) return "Twirl";
    if (s.indexOf("strobe") !== -1) return "Invert";
    if (s.indexOf("cinematic") !== -1 || s.indexOf("vintage") !== -1 || s.indexOf("warm") !== -1 || s.indexOf("hollywood") !== -1 || s.indexOf("hipster") !== -1 || s.indexOf("nature") !== -1 || s.indexOf("contrast") !== -1) return "Lumetri Color";
    if (s.indexOf("zoom") !== -1 || s.indexOf("down") !== -1 || s.indexOf("left") !== -1 || s.indexOf("right") !== -1 || s.indexOf("up") !== -1) return "Transform";
    return "";
}

function TextLayr_applyBjkEffect(presetName, prfpsetPath, folderName) {
    try {
        if (!app || !app.project || !app.project.activeSequence) {
            return _tlJsonResult(false, { error: "Open a sequence and select a clip first." });
        }
        try { app.enableQE(); } catch (e0) {}
        if (typeof qe === "undefined" || !qe || !qe.project) {
            return _tlJsonResult(false, { needImport: true, error: "QE unavailable — click Import .prfpset to load in Effects -> Presets." });
        }
        var qeSeq = qe.project.getActiveSequence();
        var fx = null;
        try { fx = qe.project.getVideoEffectByName(presetName); } catch (e1) { fx = null; }
        var usedName = presetName;
        if (!fx) {
            var fbName = _tlResolveFallbackEffectName(presetName, folderName);
            if (fbName) {
                try { fx = qe.project.getVideoEffectByName(fbName); usedName = fbName + " (" + presetName + ")"; } catch (e2) { fx = null; }
            }
        }
        if (!fx) {
            return _tlJsonResult(false, {
                needImport: true,
                error: "Preset '" + presetName + "' not in Effects panel yet — opening .prfpset folder."
            });
        }
        var seq = app.project.activeSequence;
        var applied = 0;
        for (var t = 0; t < seq.videoTracks.numTracks; t++) {
            var tr = seq.videoTracks[t];
            var qeTr = qeSeq ? qeSeq.getVideoTrackAt(t) : null;
            if (!qeTr) continue;
            for (var c = 0; c < tr.clips.numItems; c++) {
                var cl = tr.clips[c];
                if (cl && cl.isSelected && cl.isSelected()) {
                    try {
                        // Find matching QE TrackItem by start time to avoid gap-index mismatch
                        for (var q = 0; q < qeTr.numItems; q++) {
                            var qeCl = qeTr.getItemAt(q);
                            if (qeCl && qeCl.start && Math.abs(qeCl.start.seconds - cl.start.seconds) < 0.05 && qeCl.addVideoEffect) {
                                qeCl.addVideoEffect(fx);
                                applied++;
                                break;
                            }
                        }
                    } catch (e3) {}
                }
            }
        }
        if (applied === 0) {
            return _tlJsonResult(false, { error: "Select a video clip on the timeline first." });
        }
        return _tlJsonResult(true, { message: "Applied '" + usedName + "' to " + applied + " clip(s)!" });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}

function TextLayr_importMediaAtPlayhead(mediaPath, targetVideoTrackIndex, startSecOverride, lockTrack, setScreenBlend) {
    try {
        if (!app || !app.project) {
            return _tlJsonResult(false, { error: "No open Premiere Pro project." });
        }
        var seq = app.project.activeSequence;
        if (!seq) {
            return _tlJsonResult(false, { error: "Open a sequence before inserting media." });
        }
        var pos = seq.getPlayerPosition();
        var insertAt = (typeof startSecOverride === "number" && !isNaN(startSecOverride)) ? startSecOverride : (pos ? pos.seconds : 0);
        var reqIdx = parseInt(targetVideoTrackIndex, 10);
        if (isNaN(reqIdx) || reqIdx < 0) reqIdx = 1;
        var vIdx = (lockTrack && reqIdx < seq.videoTracks.numTracks) ? reqIdx : _tlFindAvailableVideoTrack(seq, reqIdx, insertAt);
        var bin = _tlFindOrCreateBin(app.project.rootItem, "TextLayr Exports");
        var importOk = app.project.importFiles([mediaPath], true, bin, false);
        if (!importOk) {
            return _tlJsonResult(false, { error: "Failed to import rendered media: " + mediaPath });
        }
        var item = _tlFindItemByMediaPath(bin, mediaPath) || _tlFindItemByMediaPath(app.project.rootItem, mediaPath);
        if (!item) {
            return _tlJsonResult(false, { error: "Imported media item not found." });
        }
        if (lockTrack && typeof seq.videoTracks[vIdx].overwriteClip === "function") {
            seq.videoTracks[vIdx].overwriteClip(item, insertAt);
        } else {
            seq.videoTracks[vIdx].insertClip(item, insertAt);
        }
        if (setScreenBlend) {
            try {
                var tr = seq.videoTracks[vIdx];
                for (var ci = tr.clips.numItems - 1; ci >= 0; ci--) {
                    var cl = tr.clips[ci];
                    if (cl && Math.abs(cl.start.seconds - insertAt) < 0.1 && cl.components) {
                        for (var compI = 0; compI < cl.components.numItems; compI++) {
                            var comp = cl.components[compI];
                            if (comp && (comp.matchName === "ADBE Opacity" || comp.displayName === "Opacity") && comp.properties) {
                                for (var pi = 0; pi < comp.properties.numItems; pi++) {
                                    var prop = comp.properties[pi];
                                    if (prop && prop.displayName === "Blend Mode") {
                                        prop.setValue(10, true); // Screen blend mode for black-bg light/flare overlays
                                        break;
                                    }
                                }
                                break;
                            }
                        }
                        break;
                    }
                }
            } catch (eb) {}
        }
        return _tlJsonResult(true, {
            message: "Added media on layer V" + (vIdx + 1),
            track: "V" + (vIdx + 1),
            trackIndex: vIdx,
            time: insertAt
        });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}

function TextLayr_nestTrackClips(trackIndex, baseStartSec, nestName) {
    try {
        if (!app || !app.project || !app.project.activeSequence) {
            return _tlJsonResult(false, { error: "No active sequence." });
        }
        var seq = app.project.activeSequence;
        var vIdx = parseInt(trackIndex, 10);
        if (isNaN(vIdx) || vIdx < 0 || vIdx >= seq.videoTracks.numTracks) {
            return _tlJsonResult(false, { error: "Invalid track index." });
        }
        var tr = seq.videoTracks[vIdx];
        var baseSec = Number(baseStartSec) || 0;
        var matched = [];
        for (var i = 0; i < tr.clips.numItems; i++) {
            var cl = tr.clips[i];
            if (cl && cl.projectItem && cl.projectItem.name && cl.projectItem.name.indexOf("textlayr_overlay_") === 0 && cl.start.seconds >= (baseSec - 0.1)) {
                matched.push({
                    clip: cl,
                    item: cl.projectItem,
                    relStart: Math.max(0, cl.start.seconds - baseSec)
                });
            }
        }
        if (matched.length <= 1) {
            return _tlJsonResult(true, { message: "Single caption clip ready on V" + (vIdx + 1), nested: false });
        }

        matched.sort(function (a, b) { return a.relStart - b.relStart; });
        var bin = _tlFindOrCreateBin(app.project.rootItem, "TextLayr Exports");
        var seqLabel = (nestName || "TextLayr Captions") + " " + Math.floor((new Date().getTime()) / 1000);
        var nestSeq = app.project.createNewSequenceFromClips(seqLabel, [matched[0].item], bin);
        if (!nestSeq || !nestSeq.projectItem) {
            return _tlJsonResult(false, { error: "Could not create nested sequence." });
        }

        // Rebuild exact relative offsets inside the nested sequence
        var nTr = nestSeq.videoTracks[0];
        while (nTr.clips.numItems > 0) {
            nTr.clips[0].remove(false, false);
        }
        for (var k = 0; k < matched.length; k++) {
            if (typeof nTr.overwriteClip === "function") {
                nTr.overwriteClip(matched[k].item, matched[k].relStart);
            } else {
                nTr.insertClip(matched[k].item, matched[k].relStart);
            }
        }

        // Remove individual part clips from main track (reverse order)
        for (var r = matched.length - 1; r >= 0; r--) {
            matched[r].clip.remove(false, false);
        }
        // Insert single nested sequence clip onto main track without shifting later clips
        if (typeof tr.overwriteClip === "function") {
            tr.overwriteClip(nestSeq.projectItem, baseSec);
        } else {
            tr.insertClip(nestSeq.projectItem, baseSec);
        }

        return _tlJsonResult(true, {
            message: "Nested " + matched.length + " caption parts on V" + (vIdx + 1),
            nested: true,
            parts: matched.length,
            track: "V" + (vIdx + 1)
        });
    } catch (e) {
        return _tlJsonResult(false, { error: e.toString() });
    }
}
