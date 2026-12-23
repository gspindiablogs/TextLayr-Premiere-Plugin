/**
 * TextLayr Studio — Main Panel Controller
 */
(function () {
    "use strict";

    var cs = new CSInterface();
    var state = {
        activeTab: "captions",
        searchQuery: "",
        profiles: [],
        captionCategory: "all",
        captionLimit: 60,
        selectedProfileId: null,
        wbwIndex: 0,
        sfxList: [],
        sfxCategory: "all",
        sfxGenre: "all",
        mogrtList: [],
        autoView: localStorage.getItem("textlayr_autoview") !== "false",
        lastGenerated: null,
        micRec: null
    };

    // DOM Elements
    var envStatus = document.getElementById("envStatus");
    var statusDot = document.getElementById("statusDot");
    var statusLabel = document.getElementById("statusLabel");
    var searchInput = document.getElementById("searchInput");
    var videoTrackSelect = document.getElementById("videoTrackSelect");
    var audioTrackSelect = document.getElementById("audioTrackSelect");
    var sfxVolume = document.getElementById("sfxVolume");
    var safeZoneSelect = document.getElementById("safeZoneSelect");
    var btnDropSafeZone = document.getElementById("btnDropSafeZone");
    var safeZoneOverlay = document.getElementById("safeZoneOverlay");
    var toastEl = document.getElementById("toast");

    // Preview Stage Elements
    var previewStage = document.getElementById("previewStage");
    var previewBadge = document.getElementById("previewBadge");
    var previewPlaceholder = document.getElementById("previewPlaceholder");
    var captionStage = document.getElementById("captionStage");
    var captionStageBox = document.getElementById("captionStageBox");
    var sfxStage = document.getElementById("sfxStage");
    var sfxWaveCanvas = document.getElementById("sfxWaveCanvas");
    var sfxStageName = document.getElementById("sfxStageName");
    var sfxStageDur = document.getElementById("sfxStageDur");
    var mogrtStage = document.getElementById("mogrtStage");
    var mogrtStageMedia = document.getElementById("mogrtStageMedia");
    var mogrtStageName = document.getElementById("mogrtStageName");
    var mogrtStageInfo = document.getElementById("mogrtStageInfo");
    var selectedPresetLabel = document.getElementById("selectedPresetLabel");
    var tileActionMenu = document.getElementById("tileActionMenu");
    var tileActionTitle = document.getElementById("tileActionTitle");
    var activeMenuProfile = null;

    var procOverlay = document.getElementById("procOverlay");
    var procTitle = document.getElementById("procTitle");
    var procSub = document.getElementById("procSub");
    var procBarFill = document.getElementById("procBarFill");

    var procTimer = null;
    var procStartMs = 0;

    function showProcessing(title, sub, pct) {
        if (!procOverlay) return;
        if (!procStartMs) procStartMs = Date.now();
        procTitle.textContent = title || "Processing…";
        procSub.textContent = (sub || "Please wait…") + " (" + Math.floor((Date.now() - procStartMs) / 1000) + "s)";
        procBarFill.style.width = (pct || 30) + "%";
        procOverlay.classList.remove("hidden");
        if (!procTimer) {
            procTimer = setInterval(function () {
                if (procOverlay.classList.contains("hidden")) return;
                var sec = Math.floor((Date.now() - procStartMs) / 1000);
                procSub.textContent = procSub.textContent.replace(/\s*\(\d+s\)$/, "") + " (" + sec + "s)";
            }, 1000);
        }
    }

    function hideProcessing() {
        if (procTimer) { clearInterval(procTimer); procTimer = null; }
        procStartMs = 0;
        if (procOverlay) procOverlay.classList.add("hidden");
    }

    var toastTimer = null;
    function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.remove("hidden");
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            toastEl.classList.add("hidden");
        }, 2800);
    }

    function evalHost(fnCall, _retried) {
        return new Promise(function (resolve) {
            cs.evalScript(fnCall, function (res) {
                if (typeof res === "string" && res.indexOf("EvalScript error") !== -1 && !_retried && cs.isCEP()) {
                    try {
                        var extPath = cs.getSystemPath(SystemPath.EXTENSION).replace(/^file:\/+/i, "").replace(/\\/g, "/");
                        var jsxPath = extPath + "/host/index.jsx";
                        cs.evalScript('$.evalFile("' + jsxPath + '")', function () {
                            evalHost(fnCall, true).then(resolve);
                        });
                        return;
                    } catch (re) {}
                }
                try {
                    resolve(JSON.parse(res));
                } catch (e) {
                    resolve({ ok: false, error: res || "Invalid host response" });
                }
            });
        });
    }

    function refreshEnvStatus() {
        if (!cs.isCEP()) {
            statusDot.classList.remove("connected");
            statusLabel.textContent = "Preview Mode (Outside PPRO)";
            return;
        }
        evalHost("TextLayr_getEnvironmentInfo()").then(function (info) {
            if (info && info.ok && info.hasSequence) {
                statusDot.classList.add("connected");
                statusLabel.textContent = info.sequenceName + " • " + Number(info.playheadSeconds || 0).toFixed(1) + "s";
            } else if (info && info.ok) {
                statusDot.classList.remove("connected");
                statusLabel.textContent = "No Active Sequence";
            } else {
                statusDot.classList.remove("connected");
                statusLabel.textContent = "Premiere Pro Disconnected";
            }
        });
    }

    function resetPreviewStage(force) {
        if (state.autoView && !force) {
            return;
        }
        TextLayrCaptions.stopHoverPreview();
        TextLayrSFX.stop();
        previewBadge.textContent = "HOVER ANY ITEM TO PREVIEW";
        previewPlaceholder.classList.remove("hidden");
        captionStage.classList.add("hidden");
        sfxStage.classList.add("hidden");
        mogrtStage.classList.add("hidden");
        if (previewStage) previewStage.classList.add("hidden");
    }

    function positionFloatingPreview(anchorEl) {
        if (!previewStage) return;
        previewStage.classList.remove("hidden");
        if (!anchorEl || !anchorEl.getBoundingClientRect) {
            previewStage.style.right = "18px";
            previewStage.style.top = "56px";
            previewStage.style.left = "auto";
            return;
        }
        var rect = anchorEl.getBoundingClientRect();
        var popW = 288;
        var popH = 172;
        var left = rect.right + 10;
        if (left + popW > window.innerWidth - 10) {
            left = Math.max(10, rect.left - popW - 10);
        }
        if (left + popW > window.innerWidth - 10) {
            left = Math.max(10, window.innerWidth - popW - 12);
        }
        var top = Math.max(48, Math.min(window.innerHeight - popH - 54, rect.top - 10));
        previewStage.style.left = left + "px";
        previewStage.style.top = top + "px";
        previewStage.style.right = "auto";
    }

    function getSelectedCaptionSfx() {
        var sel = document.getElementById("custSound");
        var val = sel ? sel.value : "none";
        if (!val || val === "none") return null;
        return TextLayrSFX.getSfxForMotion("pop", val);
    }

    function showCaptionPreview(profile, anchorEl) {
        TextLayrSFX.stop();
        positionFloatingPreview(anchorEl);
        previewPlaceholder.classList.add("hidden");
        sfxStage.classList.add("hidden");
        mogrtStage.classList.add("hidden");
        captionStage.classList.remove("hidden");

        var relSfx = getSelectedCaptionSfx();
        previewBadge.textContent = (profile.name || "Style") + (relSfx ? (" • ♪ " + relSfx.name) : "");
        TextLayrCaptions.startHoverPreview(captionStageBox, profile, function () {
            var liveSfx = getSelectedCaptionSfx();
            if (liveSfx) {
                TextLayrSFX.preview(liveSfx, null);
            }
        });
    }

    function showSfxPreview(sfxItem, anchorEl) {
        TextLayrCaptions.stopHoverPreview();
        positionFloatingPreview(anchorEl);
        previewPlaceholder.classList.add("hidden");
        captionStage.classList.add("hidden");
        mogrtStage.classList.add("hidden");
        sfxStage.classList.remove("hidden");
        previewBadge.textContent = sfxItem.genre || sfxItem.category;
        sfxStageName.textContent = sfxItem.name;
        sfxStageDur.textContent = sfxItem.duration ? (sfxItem.duration.toFixed(2) + "s • 48kHz WAV") : "Local Audio";
        TextLayrSFX.preview(sfxItem, sfxWaveCanvas);
    }

    function showMogrtPreview(mogrtItem, anchorEl) {
        TextLayrCaptions.stopHoverPreview();
        TextLayrSFX.stop();
        positionFloatingPreview(anchorEl);
        previewPlaceholder.classList.add("hidden");
        captionStage.classList.add("hidden");
        sfxStage.classList.add("hidden");
        mogrtStage.classList.remove("hidden");
        previewBadge.textContent = "MOGRT";
        mogrtStageName.textContent = mogrtItem.name;
        mogrtStageInfo.textContent = mogrtItem.meta || "MOGRT";

        mogrtStageMedia.innerHTML = "";
        if (mogrtItem.videoUrl) {
            var vid = document.createElement("video");
            vid.src = mogrtItem.videoUrl;
            vid.autoplay = true;
            vid.loop = true;
            vid.muted = true;
            mogrtStageMedia.appendChild(vid);
        } else if (mogrtItem.thumbUrl) {
            var img = document.createElement("img");
            img.src = mogrtItem.thumbUrl;
            mogrtStageMedia.appendChild(img);
        } else {
            var badge = document.createElement("div");
            badge.className = "mogrt-fallback-badge";
            badge.textContent = "❖ " + mogrtItem.name;
            mogrtStageMedia.appendChild(badge);
        }
    }

    // --- Render Caption Styles ---
    function renderCaptionGrid() {
        var grid = document.getElementById("captionGrid");
        grid.innerHTML = "";
        var q = state.searchQuery.toLowerCase();
        var badge = document.getElementById("presetCountBadge");
        if (badge) badge.textContent = state.profiles.length;

        var filtered = state.profiles.filter(function (p) {
            var catOk = state.captionCategory === "all" || (p.category || "") === state.captionCategory;
            var qOk = !q || (p.name || "").toLowerCase().indexOf(q) !== -1 ||
                (p.description || "").toLowerCase().indexOf(q) !== -1 ||
                (p.category || "").toLowerCase().indexOf(q) !== -1;
            return catOk && qOk;
        });

        var visible = filtered.slice(0, state.captionLimit);
        visible.forEach(function (profile) {
            var card = document.createElement("div");
            card.className = "style-card" + (state.selectedProfileId === profile.id ? " selected" : "");
            card.title = (profile.name || profile.id) + " — " + (profile.description || "");

            var thumb = document.createElement("div");
            thumb.className = "style-thumb";
            var thumbBox = document.createElement("div");
            thumbBox.className = "caption-stage-box";
            var thumbWords = (profile.sampleWords && profile.sampleWords.length >= 2)
                ? profile.sampleWords.slice(0, 2)
                : [(profile.name || "TEXT").split(" ")[0], "STYLE"];
            TextLayrCaptions.applyStyleToContainer(thumbBox, profile, thumbWords, 1, 0.56);
            thumb.appendChild(thumbBox);

            card.appendChild(thumb);

            card.addEventListener("mouseenter", function () {
                showCaptionPreview(profile, card);
            });
            card.addEventListener("mouseleave", function () {
                resetPreviewStage();
            });
            card.addEventListener("click", function (e) {
                e.stopPropagation();
                selectProfile(profile);
                openTileActionMenu(profile, card);
            });

            grid.appendChild(card);
        });

        if (filtered.length > visible.length) {
            var moreWrap = document.createElement("div");
            moreWrap.style.gridColumn = "1 / -1";
            moreWrap.style.textAlign = "center";
            moreWrap.style.padding = "8px 0";
            var moreBtn = document.createElement("button");
            moreBtn.className = "btn btn-secondary btn-xs";
            moreBtn.textContent = "Load More (" + visible.length + " of " + filtered.length + ")";
            moreBtn.addEventListener("click", function () {
                state.captionLimit += 60;
                renderCaptionGrid();
            });
            moreWrap.appendChild(moreBtn);
            grid.appendChild(moreWrap);
        }
    }

    function selectProfile(profile) {
        state.selectedProfileId = profile.id;
        if (selectedPresetLabel) selectedPresetLabel.textContent = profile.name || profile.id;
        var style = profile.style || {};
        var font = style.font || {};
        var text = style.text || {};
        var layout = style.layout || {};
        var hl = style.highlight || {};
        var motion = style.motion || {};

        document.getElementById("custWordsPerPopup").value = (profile.grouping && profile.grouping.words_per_popup) || 3;
        var fsPct = font.size_pct || 4.8;
        document.getElementById("custFontSize").value = fsPct;
        if (custFontSizeSlider) {
            var pxApprox = Math.round(fsPct * 10);
            custFontSizeSlider.value = pxApprox;
            custFontSizeVal.textContent = pxApprox;
        }
        document.getElementById("custPosPct").value = layout.position_pct || 72;
        document.getElementById("custMotion").value = motion.popup || "pop";
        document.getElementById("custHighlightColor").value = TextLayrCaptions.rgbToHex(text.highlight);
        document.getElementById("custDimColor").value = TextLayrCaptions.rgbToHex(text.dim);
        document.getElementById("custFontFamily").value = font.family || "Inter";
        document.getElementById("custMixFont").value = font.mix_family ? (font.mix_family + "|" + (font.mix_italic ? "italic" : "normal")) : "";
        document.getElementById("custGradient").value = text.gradient || "";
        document.getElementById("custUppercase").checked = Boolean(font.uppercase);
        document.getElementById("custPillEnabled").checked = Boolean(hl.pill && hl.pill.enabled);
        renderCaptionGrid();
        if (state.autoView && state.activeTab === "captions") {
            showCaptionPreview(profile);
        }
    }

    function getCustomizedProfile() {
        var base = state.profiles.find(function (p) { return p.id === state.selectedProfileId; }) || state.profiles[0];
        var copy = JSON.parse(JSON.stringify(base));
        copy.style = copy.style || {};
        copy.style.font = copy.style.font || {};
        copy.style.text = copy.style.text || {};
        copy.style.layout = copy.style.layout || {};
        copy.style.highlight = copy.style.highlight || { pill: {} };
        copy.style.motion = copy.style.motion || {};
        copy.grouping = copy.grouping || {};

        copy.grouping.words_per_popup = parseInt(document.getElementById("custWordsPerPopup").value, 10) || 3;
        copy.style.font.size_pct = parseFloat(document.getElementById("custFontSize").value) || 4.5;
        copy.style.layout.position_pct = parseFloat(document.getElementById("custPosPct").value) || 72;
        copy.style.motion.popup = document.getElementById("custMotion").value || "pop";
        copy.style.text.highlight = TextLayrCaptions.hexToRgba(document.getElementById("custHighlightColor").value);
        copy.style.text.dim = TextLayrCaptions.hexToRgba(document.getElementById("custDimColor").value);
        if (custStrokeSlider) {
            var stVal = parseFloat(custStrokeSlider.value) || 0;
            copy.style.text.outline = {
                enabled: stVal > 0,
                color: TextLayrCaptions.hexToRgba(document.getElementById("custStrokeColor").value || "#000000"),
                width: stVal * 0.06
            };
        }
        if (custShadowSlider) {
            var shVal = parseFloat(custShadowSlider.value) || 0;
            copy.style.text.shadow = { enabled: shVal > 0, color: { r: 0, g: 0, b: 0, a: Math.min(255, Math.round(shVal * 25)) } };
        }
        copy.style.font.family = document.getElementById("custFontFamily").value || "Inter";
        var mixVal = document.getElementById("custMixFont").value;
        if (mixVal) {
            var mixParts = mixVal.split("|");
            copy.style.font.mix_family = mixParts[0];
            copy.style.font.mix_italic = mixParts[1] === "italic";
        } else {
            delete copy.style.font.mix_family;
            copy.style.font.mix_italic = false;
        }
        var gradVal = document.getElementById("custGradient").value;
        if (gradVal) {
            copy.style.text.gradient = gradVal;
        } else {
            delete copy.style.text.gradient;
        }
        copy.style.font.uppercase = document.getElementById("custUppercase").checked;
        if (!copy.style.highlight.pill) copy.style.highlight.pill = {};
        copy.style.highlight.pill.enabled = document.getElementById("custPillEnabled").checked;
        return copy;
    }

    function splitSttIntoParts(sttResult, profile, maxPartSec) {
        var words = (sttResult && sttResult.wordItems && sttResult.wordItems.length)
            ? sttResult.wordItems.slice()
            : [];
        if (!words.length && sttResult && sttResult.cues && sttResult.cues.length) {
            sttResult.cues.forEach(function (c) {
                var cWords = (c.text || "").trim().split(/\s+/).filter(Boolean);
                var s = (c.startMs || 0) / 1000;
                var e = Math.max(s + 0.35, (c.endMs || 350) / 1000);
                var step = cWords.length ? (e - s) / cWords.length : 0.35;
                cWords.forEach(function (w, idx) {
                    words.push({ word: w, start: s + idx * step, end: s + (idx + 1) * step });
                });
            });
        }
        if (!words.length) {
            return [{ startSec: 0, stt: sttResult }];
        }
        var totalDur = Number(words[words.length - 1].end || 0);
        if (totalDur <= (maxPartSec + 5)) {
            return [{ startSec: 0, stt: sttResult }];
        }

        var wpp = Math.max(1, Math.min(8, (profile && profile.grouping && profile.grouping.words_per_popup) || 3));
        var parts = [];
        var curWords = [];
        var partStart = 0;

        for (var i = 0; i < words.length; i += wpp) {
            var group = words.slice(i, i + wpp);
            if (!group.length) continue;
            var gStart = Number(group[0].start || 0);
            var gEnd = Number(group[group.length - 1].end || gStart + 0.35);
            if (curWords.length > 0 && (gEnd - partStart) > maxPartSec) {
                parts.push({
                    startSec: partStart,
                    stt: {
                        wordItems: curWords.map(function (w) {
                            return {
                                word: w.word,
                                start: Math.max(0, Number(w.start) - partStart),
                                end: Math.max(0.05, Number(w.end) - partStart)
                            };
                        })
                    }
                });
                curWords = [];
                partStart = gStart;
            }
            curWords = curWords.concat(group);
        }
        if (curWords.length > 0) {
            parts.push({
                startSec: partStart,
                stt: {
                    wordItems: curWords.map(function (w) {
                        return {
                            word: w.word,
                            start: Math.max(0, Number(w.start) - partStart),
                            end: Math.max(0.05, Number(w.end) - partStart)
                        };
                    })
                }
            });
        }
        return parts;
    }

    function renderAndInsertStyledCaption(sttResult, profile) {
        var outModeEl = document.getElementById("outputModeSelect");
        var outMode = outModeEl ? outModeEl.value : "autocaptions";
        var baseTimelineSec = Number((sttResult && sttResult.timelineStartSec) || 0);
        var vIdx = parseInt(videoTrackSelect.value, 10) || 1;

        if (outMode === "autocaptions" && sttResult && (sttResult.cues || sttResult.wordItems)) {
            showProcessing("Creating Editable Graphics…", "Building AutoCaptions Essential Graphics XML with '" + (profile.name || "Style") + "'…", 75);
            evalHost("TextLayr_getEnvironmentInfo()").then(function (envInfo) {
                var seqW = (envInfo && envInfo.width) ? envInfo.width : 1080;
                var seqH = (envInfo && envInfo.height) ? envInfo.height : 1920;
                var seqFps = (envInfo && envInfo.fps) ? Math.max(24, Math.round(envInfo.fps)) : 30;
                var seqName = "AutoCaptions (" + (profile.name || "TextLayr") + ")";
                return IndicCaptionEngine.exportEditableGraphicsXml(sttResult, profile, {
                    width: seqW,
                    height: seqH,
                    fps: seqFps,
                    seqName: seqName
                }).then(function (xmlRes) {
                    showProcessing("Importing to Timeline…", "Adding Editable Graphics layers to V" + (vIdx + 1) + "…", 95);
                    return evalHost('TextLayr_importEditableGraphicsXml("' + xmlRes.xmlPath.replace(/\\/g, "\\\\") + '",' + vIdx + ',' + baseTimelineSec.toFixed(3) + ',"' + seqName.replace(/"/g, '\\"') + '")');
                });
            }).then(function (r) {
                hideProcessing();
                showToast((r && r.ok) ? r.message : ("Error: " + ((r && r.error) || "AutoCaptions import failed")));
            }).catch(function (err) {
                hideProcessing();
                showToast("AutoCaptions Error: " + (err.message || err));
            });
            return;
        }

        if (outMode === "editable" && sttResult && sttResult.filePath) {
            showProcessing("Adding Editable Captions…", "Creating editable Premiere Pro Caption Track (no .mov)…", 85);
            evalHost('TextLayr_applySrtToTimeline("' + sttResult.filePath.replace(/\\/g, "\\\\") + '","TextLayr Captions",' + baseTimelineSec.toFixed(3) + ')')
                .then(function (r) {
                    hideProcessing();
                    showToast((r && r.ok) ? r.message : ("Error: " + ((r && r.error) || "SRT import failed")));
                });
            return;
        }

        var vIdx = parseInt(videoTrackSelect.value, 10) || 1;
        var bgCfg = TextLayrCaptions.getBgWordConfig ? TextLayrCaptions.getBgWordConfig() : {};
        var parts = splitSttIntoParts(sttResult, profile, 45);
        var totalParts = parts.length;
        showProcessing(
            totalParts > 1 ? ("Rendering " + totalParts + " Parts…") : "Rendering Caption File…",
            "Applying '" + (profile.name || "Style") + "' font, colors & animation…",
            totalParts > 1 ? 15 : 75
        );

        evalHost("TextLayr_getEnvironmentInfo()").then(function (envInfo) {
            var seqW = (envInfo && envInfo.width) ? envInfo.width : 1080;
            var seqH = (envInfo && envInfo.height) ? envInfo.height : 1920;
            var seqFps = (envInfo && envInfo.fps) ? Math.max(24, Math.round(envInfo.fps)) : 30;
            var baseTimelineSec = Number((sttResult && sttResult.timelineStartSec) || 0);
            var lockedTrackIdx = vIdx;
            var lastMessage = "";

            function processPart(pIdx) {
                if (pIdx >= totalParts) {
                    if (totalParts > 1) {
                        showProcessing("Nesting Caption Parts…", "Combining all " + totalParts + " parts into one nested clip on V" + (lockedTrackIdx + 1) + "…", 97);
                        return evalHost('TextLayr_nestTrackClips(' + lockedTrackIdx + ',' + baseTimelineSec.toFixed(3) + ',"TextLayr Captions")')
                            .then(function (nr) {
                                hideProcessing();
                                showToast((nr && nr.ok) ? nr.message : ("Added " + totalParts + " parts to V" + (lockedTrackIdx + 1)));
                            });
                    }
                    hideProcessing();
                    showToast(lastMessage || "Captions added to timeline");
                    return Promise.resolve();
                }
                var part = parts[pIdx];
                var insertAtSec = baseTimelineSec + part.startSec;
                var pct = totalParts > 1 ? Math.round(15 + (pIdx / totalParts) * 80) : 75;
                showProcessing(
                    totalParts > 1 ? ("Part " + (pIdx + 1) + " / " + totalParts + "…") : "Rendering Styled Captions…",
                    totalParts > 1
                        ? ("Rendering & adding " + Math.round(insertAtSec) + "s segment to timeline…")
                        : ("Applying '" + (profile.name || "Style") + "' font, colors & animation…"),
                    pct
                );

                return IndicCaptionEngine.renderStyledOverlay(part.stt, profile, {
                    width: seqW,
                    height: seqH,
                    fps: seqFps,
                    bgWord: bgCfg
                }).then(function (renderRes) {
                    var lockFlag = pIdx > 0 ? "true" : "false";
                    return evalHost('TextLayr_importMediaAtPlayhead("' + renderRes.movPath.replace(/\\/g, "\\\\") + '",' + lockedTrackIdx + ',' + insertAtSec.toFixed(3) + ',' + lockFlag + ')')
                        .then(function (r) {
                            if (!r || !r.ok) {
                                throw new Error((r && r.error) || "Failed inserting part " + (pIdx + 1));
                            }
                            if (typeof r.trackIndex === "number") lockedTrackIdx = r.trackIndex;
                            lastMessage = r.message;
                            return processPart(pIdx + 1);
                        });
                });
            }

            return processPart(0);
        }).catch(function (err) {
            hideProcessing();
            showToast("Render Error: " + (err.message || err));
        });
    }

    function applyCaptionProfileToPremiere(profile) {
        var relSfx = getSelectedCaptionSfx();

        if (!cs.isCEP()) {
            showToast("Selected '" + profile.name + "'" + (relSfx ? (" + ♪ " + relSfx.name) : "") + " (Preview Mode)");
            return;
        }

        // If captions were already generated, render the chosen style & add to available timeline layer
        if (state.lastGenerated && (state.lastGenerated.wordItems || state.lastGenerated.cues)) {
            renderAndInsertStyledCaption(state.lastGenerated, profile);
            if (relSfx && state.lastGenerated.cues && state.lastGenerated.cues.length > 0) {
                TextLayrSFX.ensureWavFileOnDisk(relSfx).then(function (wavPath) {
                    var offsetsCsv = state.lastGenerated.cues.map(function (c) { return (c.startMs / 1000).toFixed(2); }).join(",");
                    var aIdx = parseInt(audioTrackSelect.value, 10) || 0;
                    evalHost('TextLayr_insertSfxAtOffsets("' + wavPath.replace(/\\/g, "\\\\") + '",' + aIdx + ',"' + offsetsCsv + '")');
                });
            }
            return;
        }

        // Otherwise, automatically transcribe the selected Premiere Pro timeline clip with Whisper, then render & apply!
        var langKey = (document.getElementById("captionLangSelect") && document.getElementById("captionLangSelect").value) || "auto-mix";
        if (profile && profile.category === "Marathi") langKey = "auto-native";
        else if (profile && profile.category === "Minglish Mix") langKey = "auto-mix";
        else if (profile && profile.category === "Hinglish") langKey = "auto-roman";
        var modelName = (document.getElementById("sttModelSelect") && document.getElementById("sttModelSelect").value) || "base";
        var wpp = (profile.grouping && profile.grouping.words_per_popup) || parseInt(document.getElementById("custWordsPerPopup").value, 10) || 3;

        showProcessing("Step 1/3: Reading Timeline Clip…", "Checking selected clip in Premiere Pro…", 20);
        evalHost("TextLayr_getSelectedClipPath()").then(function (clipInfo) {
            if (!clipInfo || !clipInfo.ok || !clipInfo.mediaPath) {
                hideProcessing();
                showToast((clipInfo && clipInfo.error) || "Select a video/audio clip on the timeline first");
                return;
            }
            var sttCfg = getSttEngineConfig();
            showProcessing(
                "Step 2/3: " + sttCfg.label + " (" + langKey + ")",
                "Generating accurate word-by-word captions for " + (clipInfo.clipName || "clip") + "…",
                50
            );
            IndicCaptionEngine.transcribeMediaFile(clipInfo.mediaPath, {
                langKey: langKey,
                model: modelName,
                wordsPerPopup: wpp,
                engine: sttCfg.engine,
                apiKey: sttCfg.apiKey,
                inSec: clipInfo.inPointSec || 0,
                outSec: clipInfo.outPointSec || 0
            }).then(function (result) {
                result.timelineStartSec = clipInfo.timelineStartSec || 0;
                state.lastGenerated = result;
                if (captionScriptInput) captionScriptInput.value = result.text;
                TextLayrCaptions.setPreviewPhrase(result.words);
                if (genDoneBadge) genDoneBadge.textContent = "✓ " + result.cues.length + " cues ready";
                if (generatedActions) generatedActions.classList.remove("hidden");

                renderAndInsertStyledCaption(result, profile);

                if (relSfx && result.cues.length > 0) {
                    TextLayrSFX.ensureWavFileOnDisk(relSfx).then(function (wavPath) {
                        var offsetsCsv = result.cues.map(function (c) { return (c.startMs / 1000).toFixed(2); }).join(",");
                        var aIdx = parseInt(audioTrackSelect.value, 10) || 0;
                        evalHost('TextLayr_insertSfxAtOffsets("' + wavPath.replace(/\\/g, "\\\\") + '",' + aIdx + ',"' + offsetsCsv + '")');
                    });
                }
            }).catch(function (err) {
                hideProcessing();
                showToast("STT Error: " + (err.message || err));
            });
        });
    }

    // --- Render Sound FX ---
    function renderSfxList() {
        var listEl = document.getElementById("sfxList");
        listEl.innerHTML = "";
        var q = state.searchQuery.toLowerCase();

        var max5s = document.getElementById("chkSfxMax5s") ? document.getElementById("chkSfxMax5s").checked : true;

        var filtered = state.sfxList.filter(function (s) {
            var catOk = state.sfxCategory === "all" || s.category === state.sfxCategory;
            var genreOk = state.sfxGenre === "all" || (s.genre || "") === state.sfxGenre;
            var durOk = !max5s || !s.duration || s.duration <= 5.0;
            var qOk = !q || s.name.toLowerCase().indexOf(q) !== -1 ||
                s.category.toLowerCase().indexOf(q) !== -1 ||
                (s.genre || "").toLowerCase().indexOf(q) !== -1;
            return catOk && genreOk && durOk && qOk;
        });

        filtered.forEach(function (sfx) {
            var row = document.createElement("div");
            row.className = "sfx-row";
            var meta = TextLayrSFX.getCategoryMeta(sfx.category);

            var iconBox = document.createElement("div");
            iconBox.className = "sfx-icon-badge";
            iconBox.textContent = meta.icon;
            iconBox.style.borderColor = meta.color;

            var info = document.createElement("div");
            info.className = "sfx-info";
            var nameEl = document.createElement("div");
            nameEl.className = "sfx-name";
            nameEl.textContent = sfx.name;
            var subEl = document.createElement("div");
            subEl.className = "sfx-sub";
            var pill = document.createElement("span");
            pill.className = "sfx-cat-pill";
            pill.style.color = meta.color;
            pill.textContent = "Royalty-Free • " + meta.label + (sfx.genre ? (" • " + sfx.genre) : "");
            subEl.appendChild(pill);
            subEl.appendChild(document.createTextNode(sfx.duration ? (sfx.duration.toFixed(2) + "s") : "Local"));
            info.appendChild(nameEl);
            info.appendChild(subEl);

            var bars = document.createElement("div");
            bars.className = "sfx-bars";
            for (var b = 0; b < 4; b++) {
                bars.appendChild(document.createElement("span"));
            }

            var addBtn = document.createElement("button");
            addBtn.className = "btn btn-primary btn-xs";
            addBtn.textContent = "+ Insert";
            addBtn.addEventListener("click", function (e) {
                e.stopPropagation();
                insertSfxIntoTimeline(sfx);
            });

            row.appendChild(iconBox);
            row.appendChild(info);
            row.appendChild(bars);
            row.appendChild(addBtn);

            row.addEventListener("mouseenter", function () {
                row.classList.add("playing");
                showSfxPreview(sfx, row);
            });
            row.addEventListener("mouseleave", function () {
                row.classList.remove("playing");
                resetPreviewStage();
            });
            row.addEventListener("click", function () {
                insertSfxIntoTimeline(sfx);
            });

            listEl.appendChild(row);
        });
    }

    function insertSfxIntoTimeline(sfx) {
        TextLayrSFX.ensureWavFileOnDisk(sfx).then(function (wavPath) {
            if (!cs.isCEP()) {
                showToast("WAV ready: " + sfx.name + " (Preview Mode)");
                return;
            }
            var aIdx = parseInt(audioTrackSelect.value, 10) || 0;
            var escaped = wavPath.replace(/\\/g, "\\\\");
            evalHost('TextLayr_importAndInsertAudio("' + escaped + '",' + aIdx + ')').then(function (res) {
                showToast(res.ok ? res.message : ("Error: " + res.error));
            });
        });
    }

    // --- Render MOGRTs ---
    function renderMogrtGrid() {
        var grid = document.getElementById("mogrtGrid");
        grid.innerHTML = "";
        var q = state.searchQuery.toLowerCase();

        var filtered = state.mogrtList.filter(function (m) {
            return !q || m.name.toLowerCase().indexOf(q) !== -1;
        });

        if (filtered.length === 0) {
            var empty = document.createElement("div");
            empty.style.gridColumn = "1 / -1";
            empty.style.padding = "18px 10px";
            empty.style.textAlign = "center";
            empty.style.color = "var(--text-muted)";
            empty.innerHTML = "No <code>.mogrt</code> files loaded yet.<br/>Click <strong>+ Add .mogrt</strong> or <strong>Scan Adobe</strong> above.";
            grid.appendChild(empty);
            return;
        }

        filtered.forEach(function (mogrt) {
            var card = document.createElement("div");
            card.className = "mogrt-card";

            var thumb = document.createElement("div");
            thumb.className = "mogrt-thumb";
            if (mogrt.thumbUrl) {
                var img = document.createElement("img");
                img.src = mogrt.thumbUrl;
                thumb.appendChild(img);
            } else {
                var fb = document.createElement("div");
                fb.className = "mogrt-fallback-badge";
                fb.textContent = "MOGRT";
                thumb.appendChild(fb);
            }

            var title = document.createElement("div");
            title.className = "mogrt-title";
            title.textContent = mogrt.name;

            var meta = document.createElement("div");
            meta.className = "mogrt-meta";
            meta.textContent = mogrt.meta || "Motion Graphics Template";

            var btn = document.createElement("button");
            btn.className = "btn btn-primary btn-xs";
            btn.textContent = "Insert at Playhead";
            btn.addEventListener("click", function (e) {
                e.stopPropagation();
                insertMogrtIntoTimeline(mogrt);
            });

            card.appendChild(thumb);
            card.appendChild(title);
            card.appendChild(meta);
            card.appendChild(btn);
            card.addEventListener("mouseenter", function () {
                showMogrtPreview(mogrt, card);
            });
            card.addEventListener("mouseleave", function () {
                resetPreviewStage();
            });
            card.addEventListener("click", function () {
                insertMogrtIntoTimeline(mogrt);
            });

            grid.appendChild(card);
        });
    }

    function insertMogrtIntoTimeline(mogrt) {
        if (!cs.isCEP()) {
            showToast("MOGRT selected: " + mogrt.name + " (Preview Mode)");
            return;
        }
        var vIdx = parseInt(videoTrackSelect.value, 10);
        var aIdx = parseInt(audioTrackSelect.value, 10);
        var escaped = mogrt.filePath.replace(/\\/g, "\\\\");
        evalHost('TextLayr_insertMogrt("' + escaped + '",' + vIdx + ',' + aIdx + ')').then(function (res) {
            showToast(res.ok ? res.message : ("Error: " + res.error));
        });
    }

    function openTileActionMenu(profile, anchorEl) {
        if (!tileActionMenu) return;
        activeMenuProfile = profile;
        tileActionTitle.textContent = (profile.name || "PRESET").toUpperCase();
        tileActionMenu.classList.remove("hidden");
        var rect = anchorEl.getBoundingClientRect();
        var menuW = 156;
        var menuH = 104;
        var left = rect.right + 8;
        if (left + menuW > window.innerWidth - 8) {
            left = Math.max(8, rect.left - menuW - 8);
        }
        var top = Math.max(48, Math.min(window.innerHeight - menuH - 52, rect.top + 6));
        tileActionMenu.style.left = left + "px";
        tileActionMenu.style.top = top + "px";
    }

    function closeTileActionMenu() {
        if (tileActionMenu) tileActionMenu.classList.add("hidden");
    }

    function openCustomizerForProfile(profile) {
        if (profile) selectProfile(profile);
        var active = getCustomizedProfile();
        var titleEl = document.getElementById("custHeaderTitle");
        if (titleEl) titleEl.textContent = "Customize: " + (active.name || "Preset");
        document.getElementById("customizerDrawer").classList.remove("hidden");
        renderCustLivePreview();
    }

    function renderCustLivePreview() {
        var box = document.getElementById("custLivePreviewBox");
        if (!box || document.getElementById("customizerDrawer").classList.contains("hidden")) return;
        var prof = getCustomizedProfile();
        var words = (prof.sampleWords && prof.sampleWords.length >= 2)
            ? prof.sampleWords.slice(0, 2)
            : [(prof.name || "BOUNCY").split(" ")[0], "STYLE"];
        TextLayrCaptions.applyStyleToContainer(box, prof, words, 0, 0.72);
    }

    document.getElementById("btnTileCustomize").addEventListener("click", function (e) {
        e.stopPropagation();
        openCustomizerForProfile(activeMenuProfile);
        closeTileActionMenu();
    });

    document.getElementById("btnTileApply").addEventListener("click", function (e) {
        e.stopPropagation();
        if (activeMenuProfile) {
            selectProfile(activeMenuProfile);
            applyCaptionProfileToPremiere(activeMenuProfile);
        }
        closeTileActionMenu();
    });

    document.addEventListener("click", function (e) {
        if (tileActionMenu && !tileActionMenu.contains(e.target)) {
            closeTileActionMenu();
        }
    });

    // --- Event Wiring ---
    document.querySelectorAll(".tab-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
            document.querySelectorAll(".tab-btn").forEach(function (b) { b.classList.remove("active"); });
            document.querySelectorAll(".tab-panel").forEach(function (p) { p.classList.remove("active"); });
            btn.classList.add("active");
            state.activeTab = btn.getAttribute("data-tab");
            document.getElementById("panel-" + state.activeTab).classList.add("active");

            document.getElementById("sidebarCaptions").classList.toggle("hidden", state.activeTab !== "captions");
            document.getElementById("sidebarSfx").classList.toggle("hidden", state.activeTab !== "sfx");
            document.getElementById("sidebarMogrt").classList.toggle("hidden", state.activeTab !== "mogrt");
            resetPreviewStage();
        });
    });

    document.getElementById("btnAddNewPreset").addEventListener("click", function () {
        var presetName = window.prompt("New Preset Name:", "My Custom Caption");
        if (!presetName) return;
        var custom = getCustomizedProfile();
        custom.id = "user:custom-" + Date.now();
        custom.name = presetName.trim();
        custom.category = "Custom";
        state.profiles.unshift(custom);
        state.selectedProfileId = custom.id;
        TextLayrCaptions.saveUserPreset(custom);
        renderCaptionGrid();
        openCustomizerForProfile(custom);
        showToast("Added preset: " + custom.name);
    });

    document.getElementById("btnToggleGenerator").addEventListener("click", function () {
        document.getElementById("generatorCard").classList.toggle("hidden");
    });
    document.getElementById("btnToggleWbw").addEventListener("click", function () {
        document.getElementById("wbwDrawer").classList.toggle("hidden");
    });
    document.querySelectorAll(".btn-icon-close").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var id = btn.getAttribute("data-close");
            if (id) document.getElementById(id).classList.add("hidden");
        });
    });

    document.getElementById("btnFooterApply").addEventListener("click", function () {
        if (state.activeTab === "captions") {
            if (state.lastGenerated) {
                document.getElementById("btnApplyGenerated").click();
            } else {
                applyCaptionProfileToPremiere(getCustomizedProfile());
            }
        } else if (state.activeTab === "sfx" && state.sfxList[0]) {
            insertSfxIntoTimeline(state.sfxList[0]);
        } else if (state.activeTab === "mogrt" && state.mogrtList[0]) {
            insertMogrtIntoTimeline(state.mogrtList[0]);
        }
    });

    document.getElementById("btnFooterClose").addEventListener("click", function () {
        document.querySelectorAll(".studio-drawer").forEach(function (d) { d.classList.add("hidden"); });
        resetPreviewStage();
    });

    searchInput.addEventListener("input", function () {
        state.searchQuery = searchInput.value.trim();
        renderCaptionGrid();
        renderSfxList();
        renderMogrtGrid();
    });

    sfxVolume.addEventListener("input", function () {
        TextLayrSFX.setVolume(sfxVolume.value);
    });

    safeZoneSelect.addEventListener("change", function () {
        var key = safeZoneSelect.value;
        if (key === "off" || !WordCapsTools.SAFE_ZONES[key]) {
            safeZoneOverlay.classList.add("hidden");
            btnDropSafeZone.classList.add("hidden");
            return;
        }
        var z = WordCapsTools.SAFE_ZONES[key];
        safeZoneOverlay.style.top = ((z.t / 1920) * 100).toFixed(1) + "%";
        safeZoneOverlay.style.bottom = ((z.b / 1920) * 100).toFixed(1) + "%";
        safeZoneOverlay.style.left = ((z.l / 1080) * 100).toFixed(1) + "%";
        safeZoneOverlay.style.right = ((z.r / 1080) * 100).toFixed(1) + "%";
        safeZoneOverlay.classList.remove("hidden");
        btnDropSafeZone.classList.remove("hidden");
        showToast("Safe Zone: " + z.name);
    });

    btnDropSafeZone.addEventListener("click", function () {
        var key = safeZoneSelect.value;
        var pngPath = WordCapsTools.getSafeZonePngPath(key);
        if (!pngPath) return;
        if (!cs.isCEP()) {
            showToast("Safe Zone PNG: " + pngPath.split(/[\\/]/).pop() + " (Preview Mode)");
            return;
        }
        var vIdx = parseInt(videoTrackSelect.value, 10) || 1;
        evalHost('TextLayr_importMediaAtPlayhead("' + pngPath.replace(/\\/g, "\\\\") + '",' + vIdx + ')')
            .then(function (res) {
                showToast(res.ok ? ("Dropped Safe Zone PNG on V" + (vIdx + 1)) : res.error);
            });
    });

    var btnAddSrtToTimeline = document.getElementById("btnAddSrtToTimeline");
    if (btnAddSrtToTimeline) {
        btnAddSrtToTimeline.addEventListener("click", function () {
            var input = document.createElement("input");
            input.type = "file";
            input.accept = ".srt";
            input.addEventListener("change", function () {
                if (!input.files || !input.files[0]) return;
                var f = input.files[0];
                var srtPath = f.path || "";
                if (!srtPath && typeof require === "function") {
                    var reader = new FileReader();
                    reader.onload = function () {
                        var fs = require("fs");
                        var os = require("os");
                        var path = require("path");
                        var tmpSrt = path.join(os.tmpdir(), "TextLayr_Captions", "import_" + Date.now() + ".srt");
                        fs.mkdirSync(path.dirname(tmpSrt), { recursive: true });
                        fs.writeFileSync(tmpSrt, reader.result, "utf8");
                        evalHost('TextLayr_applySrtToTimeline("' + tmpSrt.replace(/\\/g, "\\\\") + '","TextLayr Captions")')
                            .then(function (r) { showToast((r && r.ok) ? r.message : ((r && r.error) || "SRT import failed")); });
                    };
                    reader.readAsText(f);
                    return;
                }
                if (!cs.isCEP()) {
                    showToast("Selected SRT: " + f.name + " (Preview Mode)");
                    return;
                }
                evalHost('TextLayr_applySrtToTimeline("' + srtPath.replace(/\\/g, "\\\\") + '","TextLayr Captions")')
                    .then(function (r) { showToast((r && r.ok) ? r.message : ((r && r.error) || "SRT import failed")); });
            });
            input.click();
        });
    }

    document.getElementById("btnShiftSubtitle").addEventListener("click", function () {
        var input = document.createElement("input");
        input.type = "file";
        input.accept = ".srt,.vtt";
        input.addEventListener("change", function () {
            if (!input.files || !input.files[0]) return;
            var file = input.files[0];
            var reader = new FileReader();
            reader.onload = function () {
                var offsetStr = window.prompt("Shift subtitle timing in milliseconds (e.g. 500 or -250):", "0");
                if (offsetStr === null) return;
                var offsetMs = parseInt(offsetStr, 10) || 0;
                var baseName = file.name.replace(/\.[^.]+$/, "") + (offsetMs ? ("_shift_" + offsetMs + "ms") : "_converted");
                var outPath = WordCapsTools.writeShiftedSrtFile(reader.result, offsetMs, baseName);
                if (cs.isCEP() && outPath) {
                    evalHost('TextLayr_applySrtToTimeline("' + outPath.replace(/\\/g, "\\\\") + '","TextLayr Captions")')
                        .then(function (r) { showToast(r.ok ? r.message : r.error); });
                } else {
                    showToast("Converted/shifted SRT ready (" + offsetMs + "ms)");
                }
            };
            reader.readAsText(file);
        });
        input.click();
    });

    envStatus.addEventListener("click", refreshEnvStatus);

    document.getElementById("btnRefreshPanel").addEventListener("click", function () {
        window.location.reload(true);
    });

    document.getElementById("btnRefreshMogrts").addEventListener("click", function () {
        var found = TextLayrMOGRT.scanSystemFolders();
        var existing = {};
        state.mogrtList.forEach(function (m) { if (m.filePath) existing[m.filePath] = true; });
        var added = 0;
        found.forEach(function (m) {
            if (!existing[m.filePath]) {
                state.mogrtList.push(m);
                added++;
            }
        });
        renderMogrtGrid();
        showToast("Refreshed MOGRTs (" + state.mogrtList.length + " total, +" + added + " new)");
    });

    document.querySelectorAll("#captionCategoryChips .side-item").forEach(function (chip) {
        chip.addEventListener("click", function () {
            document.querySelectorAll("#captionCategoryChips .side-item").forEach(function (c) { c.classList.remove("active"); });
            chip.classList.add("active");
            state.captionCategory = chip.getAttribute("data-cat");
            state.captionLimit = 60;
            renderCaptionGrid();
        });
    });

    // --- Background Word Behind Caption Controls ---
    var bgWordInput = document.getElementById("bgWordInput");
    var bgWordFont = document.getElementById("bgWordFont");
    var bgWordStyle = document.getElementById("bgWordStyle");
    var bgWordColor = document.getElementById("bgWordColor");

    function updateBgWord() {
        TextLayrCaptions.setBgWordConfig({
            text: bgWordInput.value.trim(),
            font: bgWordFont.value,
            style: bgWordStyle.value,
            color: bgWordColor.value
        });
        showCaptionPreview(getCustomizedProfile());
    }
    [bgWordInput, bgWordFont, bgWordStyle, bgWordColor].forEach(function (el) {
        el.addEventListener("input", updateBgWord);
        el.addEventListener("change", updateBgWord);
    });

    // --- Move Word-by-Word Controls ---
    var wbwLabel = document.getElementById("wbwLabel");
    var wbwOffsetX = document.getElementById("wbwOffsetX");
    var wbwOffsetY = document.getElementById("wbwOffsetY");
    var wbwRotate = document.getElementById("wbwRotate");
    var wbwScale = document.getElementById("wbwScale");

    function playSfxForActiveStyle() {
        var relSfx = getSelectedCaptionSfx();
        if (relSfx) TextLayrSFX.preview(relSfx, null);
    }

    function updateWbwStage(newIdx) {
        var activeProf = getCustomizedProfile();
        positionFloatingPreview(document.getElementById("wbwDrawer"));
        previewPlaceholder.classList.add("hidden");
        sfxStage.classList.add("hidden");
        mogrtStage.classList.add("hidden");
        captionStage.classList.remove("hidden");
        previewBadge.textContent = "WORD-BY-WORD MOVE • " + (activeProf.name || "Style").toUpperCase();
        var info = TextLayrCaptions.renderManualWord(captionStageBox, activeProf, newIdx);
        state.wbwIndex = info.index;
        wbwLabel.textContent = "Word " + (info.index + 1) + "/" + info.total + ': "' + info.word + '"';
        wbwOffsetX.value = info.offset.x || 0;
        wbwOffsetY.value = info.offset.y || 0;
        wbwRotate.value = info.offset.rot || 0;
        wbwScale.value = info.offset.scale || 1;
        playSfxForActiveStyle();
    }

    function applyWbwNudge() {
        TextLayrCaptions.setWordOffset(state.wbwIndex, {
            x: parseFloat(wbwOffsetX.value) || 0,
            y: parseFloat(wbwOffsetY.value) || 0,
            rot: parseFloat(wbwRotate.value) || 0,
            scale: parseFloat(wbwScale.value) || 1
        });
        updateWbwStage(state.wbwIndex);
    }

    document.getElementById("btnWbwPrev").addEventListener("click", function () {
        updateWbwStage(state.wbwIndex - 1);
    });
    document.getElementById("btnWbwNext").addEventListener("click", function () {
        updateWbwStage(state.wbwIndex + 1);
    });
    document.getElementById("btnWbwAuto").addEventListener("click", function () {
        showCaptionPreview(getCustomizedProfile());
        wbwLabel.textContent = "Auto-Playing Word-by-Word";
    });
    document.getElementById("btnWbwReset").addEventListener("click", function () {
        TextLayrCaptions.resetWordOffsets();
        updateWbwStage(0);
        showToast("Reset word-by-word positions");
    });
    [wbwOffsetX, wbwOffsetY, wbwRotate, wbwScale].forEach(function (inp) {
        inp.addEventListener("input", applyWbwNudge);
    });

    document.getElementById("btnToggleCustomize").addEventListener("click", function () {
        var drawer = document.getElementById("customizerDrawer");
        if (drawer.classList.contains("hidden")) {
            openCustomizerForProfile(null);
        } else {
            drawer.classList.add("hidden");
        }
    });

    // Wire new Customize Inspector sliders, swatches, pills & bottom buttons
    var custFontSizeSlider = document.getElementById("custFontSizeSlider");
    var custFontSizeVal = document.getElementById("custFontSizeVal");
    var custSpeedSlider = document.getElementById("custSpeedSlider");
    var custSpeedVal = document.getElementById("custSpeedVal");
    var custIntensitySlider = document.getElementById("custIntensitySlider");
    var custIntensityVal = document.getElementById("custIntensityVal");
    var custStrokeSlider = document.getElementById("custStrokeSlider");
    var custStrokeVal = document.getElementById("custStrokeVal");
    var custShadowSlider = document.getElementById("custShadowSlider");
    var custShadowVal = document.getElementById("custShadowVal");

    if (custFontSizeSlider) {
        custFontSizeSlider.addEventListener("input", function () {
            custFontSizeVal.textContent = custFontSizeSlider.value;
            document.getElementById("custFontSize").value = (parseFloat(custFontSizeSlider.value) / 10).toFixed(1);
            renderCustLivePreview();
        });
    }
    if (custSpeedSlider) {
        custSpeedSlider.addEventListener("input", function () {
            custSpeedVal.textContent = custSpeedSlider.value + "s";
            renderCustLivePreview();
        });
    }
    if (custIntensitySlider) {
        custIntensitySlider.addEventListener("input", function () {
            custIntensityVal.textContent = custIntensitySlider.value + "%";
            renderCustLivePreview();
        });
    }
    if (custStrokeSlider) {
        custStrokeSlider.addEventListener("input", function () {
            custStrokeVal.textContent = custStrokeSlider.value;
            renderCustLivePreview();
        });
    }
    if (custShadowSlider) {
        custShadowSlider.addEventListener("input", function () {
            custShadowVal.textContent = custShadowSlider.value;
            renderCustLivePreview();
        });
    }

    document.querySelectorAll("#custSwatches .swatch").forEach(function (sw) {
        sw.addEventListener("click", function () {
            document.querySelectorAll("#custSwatches .swatch").forEach(function (s) { s.classList.remove("active"); });
            sw.classList.add("active");
            document.getElementById("custHighlightColor").value = sw.getAttribute("data-color");
            renderCustLivePreview();
        });
    });

    document.querySelectorAll("#custAnimPills .anim-pill").forEach(function (pill) {
        pill.addEventListener("click", function () {
            document.querySelectorAll("#custAnimPills .anim-pill").forEach(function (p) { p.classList.remove("active"); });
            pill.classList.add("active");
            document.getElementById("custMotion").value = pill.getAttribute("data-mot");
            renderCustLivePreview();
        });
    });

    [
        "custFontFamily", "custMotion", "custHighlightColor", "custDimColor",
        "custMixFont", "custGradient", "custUppercase", "custPillEnabled", "custStrokeColor"
    ].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) {
            el.addEventListener("input", renderCustLivePreview);
            el.addEventListener("change", renderCustLivePreview);
        }
    });

    document.getElementById("btnCustCancel").addEventListener("click", function () {
        document.getElementById("customizerDrawer").classList.add("hidden");
    });

    document.getElementById("btnCustReset").addEventListener("click", function () {
        var orig = state.profiles.find(function (p) { return p.id === state.selectedProfileId; }) || state.profiles[0];
        if (orig) openCustomizerForProfile(orig);
        showToast("Reset to " + (orig ? orig.name : "default"));
    });

    document.getElementById("btnCustApply").addEventListener("click", function () {
        applyCaptionProfileToPremiere(getCustomizedProfile());
        document.getElementById("customizerDrawer").classList.add("hidden");
    });

    // --- Indian / Minglish Caption Generator & Voice Typing ---
    var captionLangSelect = document.getElementById("captionLangSelect");
    var captionScriptInput = document.getElementById("captionScriptInput");
    var btnMicCapture = document.getElementById("btnMicCapture");
    var btnMicStop = document.getElementById("btnMicStop");
    var btnCopyTranscript = document.getElementById("btnCopyTranscript");
    var btnOpenVoiceChrome = document.getElementById("btnOpenVoiceChrome");
    var voiceStatus = document.getElementById("voiceStatus");
    var btnGenerateCaptions = document.getElementById("btnGenerateCaptions");
    var generatedActions = document.getElementById("generatedActions");
    var genDoneBadge = document.getElementById("genDoneBadge");

    function setVoiceUiState(isListening, statusMsg) {
        if (btnMicCapture) btnMicCapture.classList.toggle("hidden", isListening);
        if (btnMicStop) btnMicStop.classList.toggle("hidden", !isListening);
        if (voiceStatus && statusMsg) voiceStatus.textContent = statusMsg;
    }

    function stopVoiceCapture() {
        if (state.micRec) {
            try { state.micRec.stop(); } catch (e) {}
            state.micRec = null;
        }
        setVoiceUiState(false, "Thamblele ahe.");
    }

    captionLangSelect.addEventListener("change", function () {
        var langCfg = IndicCaptionEngine.LANGUAGES[captionLangSelect.value];
        if (langCfg && langCfg.sample) {
            TextLayrCaptions.setPreviewPhrase(langCfg.sample);
        }
    });

    btnMicCapture.addEventListener("click", function () {
        if (state.micRec) {
            stopVoiceCapture();
            return;
        }
        setVoiceUiState(true, "🔴 Aikat ahe... Bola!");
        state.micRec = IndicCaptionEngine.startSpeechCapture(
            captionLangSelect.value,
            function (interim) {
                captionScriptInput.value = interim;
            },
            function (finalText) {
                if (finalText) captionScriptInput.value = finalText;
                state.micRec = null;
                setVoiceUiState(false, "Thamblele ahe.");
            },
            function (errMsg) {
                state.micRec = null;
                setVoiceUiState(false, "Error: " + errMsg + " (Use 🌐 Chrome Mic if blocked)");
                showToast(errMsg);
            },
            captionScriptInput.value
        );
        if (!state.micRec) {
            setVoiceUiState(false, "Premiere CEF blocks Web Speech — click 🌐 Chrome Mic");
        }
    });

    if (btnMicStop) {
        btnMicStop.addEventListener("click", stopVoiceCapture);
    }

    if (btnCopyTranscript) {
        btnCopyTranscript.addEventListener("click", function () {
            var val = captionScriptInput.value || "";
            if (!val) {
                showToast("Nothing to copy yet");
                return;
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(val).catch(function () {
                    captionScriptInput.select();
                    document.execCommand("copy");
                });
            } else {
                captionScriptInput.select();
                document.execCommand("copy");
            }
            if (voiceStatus) voiceStatus.textContent = "✅ Text copy zala ahe!";
            showToast("✅ Text copy zala ahe!");
        });
    }

    if (btnOpenVoiceChrome) {
        btnOpenVoiceChrome.addEventListener("click", function () {
            var langCfg = IndicCaptionEngine.LANGUAGES[captionLangSelect.value];
            var speechLang = (langCfg && langCfg.speech === "en-IN") ? "en-IN" : "mr-IN";
            var url = "";
            if (typeof require === "function" && typeof window !== "undefined" && window.location && window.location.pathname) {
                var path = require("path");
                var baseDir = path.dirname(decodeURIComponent(window.location.pathname).replace(/^\/([A-Za-z]:)/, "$1"));
                var htmlPath = path.join(baseDir, "voice-typing.html");
                url = "file:///" + htmlPath.replace(/\\/g, "/") + "?lang=" + speechLang;
            } else {
                url = "voice-typing.html?lang=" + speechLang;
            }
            if (window.__adobe_cep__ && typeof window.__adobe_cep__.openURLInDefaultBrowser === "function") {
                window.__adobe_cep__.openURLInDefaultBrowser(url);
            } else if (typeof cs !== "undefined" && cs && typeof cs.openURLInDefaultBrowser === "function") {
                cs.openURLInDefaultBrowser(url);
            } else {
                window.open(url, "_blank");
            }
            if (voiceStatus) voiceStatus.textContent = "Opened Voice Typing in browser (" + speechLang + ")";
        });
    }

    function handleGeneratedResult(result) {
        state.lastGenerated = result;
        captionScriptInput.value = result.text;
        TextLayrCaptions.setPreviewPhrase(result.words);
        var activeProf = getCustomizedProfile();
        showCaptionPreview(activeProf);

        genDoneBadge.textContent = "✓ " + result.cues.length + " cues ready";
        generatedActions.classList.remove("hidden");

        var autoApply = document.getElementById("chkAutoApply").checked;
        var relSfx = getSelectedCaptionSfx();
        if (autoApply && cs.isCEP() && (result.filePath || result.cues)) {
            renderAndInsertStyledCaption(result, activeProf);
            if (relSfx && result.cues.length > 0) {
                TextLayrSFX.ensureWavFileOnDisk(relSfx).then(function (wavPath) {
                    var offsetsCsv = result.cues.map(function (c) { return (c.startMs / 1000).toFixed(2); }).join(",");
                    var aIdx = parseInt(audioTrackSelect.value, 10) || 0;
                    evalHost('TextLayr_insertSfxAtOffsets("' + wavPath.replace(/\\/g, "\\\\") + '",' + aIdx + ',"' + offsetsCsv + '")');
                });
            }
        } else {
            showToast("Generated " + result.cues.length + " caption cues" + (autoApply ? " (Preview Mode)" : ""));
        }
    }

    var btnTranscribeClip = document.getElementById("btnTranscribeClip");
    var btnTranscribeFile = document.getElementById("btnTranscribeFile");
    var sttFileInput = document.getElementById("sttFileInput");
    var sttModelSelect = document.getElementById("sttModelSelect");
    var sttEngineSelect = document.getElementById("sttEngineSelect");
    var sttApiKeyInput = document.getElementById("sttApiKeyInput");

    function getSttEngineConfig() {
        var eng = sttEngineSelect ? sttEngineSelect.value : "local";
        var key = "";
        if (eng !== "local") {
            key = (sttApiKeyInput && sttApiKeyInput.value.trim()) || localStorage.getItem("textlayr_stt_key_" + eng) || "";
        }
        var label = eng === "groq" ? "Groq Free Turbo" : (eng === "sarvam" ? "Sarvam AI" : ("Whisper " + (sttModelSelect ? sttModelSelect.value : "small")));
        return { engine: eng, apiKey: key, label: label };
    }

    if (sttEngineSelect && sttApiKeyInput) {
        var savedEng = localStorage.getItem("textlayr_stt_engine");
        if (savedEng) sttEngineSelect.value = savedEng;
        function syncSttEngineUi() {
            var eng = sttEngineSelect.value;
            localStorage.setItem("textlayr_stt_engine", eng);
            if (eng === "local") {
                sttApiKeyInput.classList.add("hidden");
            } else {
                sttApiKeyInput.classList.remove("hidden");
                sttApiKeyInput.placeholder = eng === "groq"
                    ? "Paste free Groq API key (console.groq.com)…"
                    : "Paste free Sarvam API key (dashboard.sarvam.ai)…";
                sttApiKeyInput.value = localStorage.getItem("textlayr_stt_key_" + eng) || "";
            }
        }
        syncSttEngineUi();
        sttEngineSelect.addEventListener("change", syncSttEngineUi);
        sttApiKeyInput.addEventListener("input", function () {
            localStorage.setItem("textlayr_stt_key_" + sttEngineSelect.value, sttApiKeyInput.value.trim());
        });
    }

    var btnAutoView = document.getElementById("btnAutoView");
    function syncAutoViewBtn() {
        if (!btnAutoView) return;
        btnAutoView.textContent = state.autoView ? "👁 AutoView: ON" : "👁 AutoView: OFF";
        btnAutoView.classList.toggle("active", state.autoView);
    }
    syncAutoViewBtn();
    if (btnAutoView) {
        btnAutoView.addEventListener("click", function () {
            state.autoView = !state.autoView;
            localStorage.setItem("textlayr_autoview", state.autoView ? "true" : "false");
            syncAutoViewBtn();
            if (!state.autoView) {
                resetPreviewStage(true);
            } else if (state.activeTab === "captions" && state.profiles.length > 0) {
                showCaptionPreview(getCustomizedProfile());
            }
        });
    }

    var btnSettings = document.getElementById("btnSettings");
    var settingsDrawer = document.getElementById("settingsDrawer");
    var setSttEngine = document.getElementById("setSttEngine");
    var setGroqKey = document.getElementById("setGroqKey");
    var setSarvamKey = document.getElementById("setSarvamKey");
    var chkShowApiKeys = document.getElementById("chkShowApiKeys");
    var btnSaveSettings = document.getElementById("btnSaveSettings");

    if (btnSettings && settingsDrawer) {
        btnSettings.addEventListener("click", function () {
            var opening = settingsDrawer.classList.contains("hidden");
            if (opening) {
                if (setSttEngine) setSttEngine.value = localStorage.getItem("textlayr_stt_engine") || "local";
                if (setGroqKey) setGroqKey.value = localStorage.getItem("textlayr_stt_key_groq") || "";
                if (setSarvamKey) setSarvamKey.value = localStorage.getItem("textlayr_stt_key_sarvam") || "";
            }
            settingsDrawer.classList.toggle("hidden");
        });
    }

    if (chkShowApiKeys) {
        chkShowApiKeys.addEventListener("change", function () {
            var t = chkShowApiKeys.checked ? "text" : "password";
            if (setGroqKey) setGroqKey.type = t;
            if (setSarvamKey) setSarvamKey.type = t;
        });
    }

    if (btnSaveSettings) {
        btnSaveSettings.addEventListener("click", function () {
            var eng = setSttEngine ? setSttEngine.value : "local";
            localStorage.setItem("textlayr_stt_engine", eng);
            if (setGroqKey) localStorage.setItem("textlayr_stt_key_groq", setGroqKey.value.trim());
            if (setSarvamKey) localStorage.setItem("textlayr_stt_key_sarvam", setSarvamKey.value.trim());
            if (sttEngineSelect) {
                sttEngineSelect.value = eng;
                sttEngineSelect.dispatchEvent(new Event("change"));
            }
            if (settingsDrawer) settingsDrawer.classList.add("hidden");
            showToast("Settings & API keys saved (" + eng + ")");
        });
    }

    function runOfflineSttOnPath(mediaPath, clipTiming) {
        var wpp = parseInt(document.getElementById("custWordsPerPopup").value, 10) || 3;
        var modelName = sttModelSelect ? sttModelSelect.value : "small";
        var langKey = captionLangSelect ? captionLangSelect.value : "minglish";
        var sttCfg = getSttEngineConfig();
        btnTranscribeClip.disabled = true;
        btnTranscribeClip.textContent = "Transcribing (" + sttCfg.label + ")…";
        showProcessing(
            sttCfg.label + " (" + langKey + ")",
            "Transcribing word-by-word captions from audio…",
            55
        );
        IndicCaptionEngine.transcribeMediaFile(mediaPath, {
            langKey: langKey,
            model: modelName,
            wordsPerPopup: wpp,
            engine: sttCfg.engine,
            apiKey: sttCfg.apiKey,
            inSec: (clipTiming && clipTiming.inPointSec) || 0,
            outSec: (clipTiming && clipTiming.outPointSec) || 0
        }).then(function (result) {
            result.timelineStartSec = (clipTiming && clipTiming.timelineStartSec) || 0;
            hideProcessing();
            handleGeneratedResult(result);
            btnTranscribeClip.disabled = false;
            btnTranscribeClip.textContent = "⚡ EchoQuill Clip → Timeline";
        }).catch(function (err) {
            hideProcessing();
            btnTranscribeClip.disabled = false;
            btnTranscribeClip.textContent = "⚡ EchoQuill Clip → Timeline";
            showToast("STT Error: " + (err.message || err));
        });
    }

    if (btnTranscribeClip) {
        btnTranscribeClip.addEventListener("click", function () {
            if (!cs.isCEP()) {
                showToast("Select a clip in Premiere Pro (or use Audio/Video File)");
                return;
            }
            evalHost("TextLayr_getSelectedClipPath()").then(function (clipInfo) {
                if (clipInfo && clipInfo.ok && clipInfo.mediaPath) {
                    runOfflineSttOnPath(clipInfo.mediaPath, clipInfo);
                } else {
                    showToast((clipInfo && clipInfo.error) || "Select a video/audio clip on the timeline first");
                }
            });
        });
    }

    if (btnTranscribeFile && sttFileInput) {
        btnTranscribeFile.addEventListener("click", function () {
            sttFileInput.click();
        });
        sttFileInput.addEventListener("change", function (e) {
            var file = e.target.files && e.target.files[0];
            if (!file) return;
            if (file.path) {
                runOfflineSttOnPath(file.path);
            } else {
                showToast("File path unavailable outside Premiere Pro CEP");
            }
        });
    }

    var btnTranscribeUrl = document.getElementById("btnTranscribeUrl");
    var sttUrlInput = document.getElementById("sttUrlInput");
    if (btnTranscribeUrl && sttUrlInput) {
        btnTranscribeUrl.addEventListener("click", function () {
            var url = (sttUrlInput.value || "").trim();
            if (!/^https?:\/\//i.test(url)) {
                showToast("Paste a valid video URL (https://...)");
                return;
            }
            runOfflineSttOnPath(url);
        });
    }

    btnGenerateCaptions.addEventListener("click", function () {
        btnGenerateCaptions.disabled = true;
        btnGenerateCaptions.textContent = "Generating…";
        var wpp = parseInt(document.getElementById("custWordsPerPopup").value, 10) || 3;
        IndicCaptionEngine.generateCaptions({
            langKey: captionLangSelect.value,
            text: captionScriptInput.value,
            translateFromEnglish: document.getElementById("chkTranslateEng").checked,
            wordsPerPopup: wpp
        }).then(function (result) {
            handleGeneratedResult(result);
            btnGenerateCaptions.disabled = false;
            btnGenerateCaptions.textContent = "Generate Caption";
        }).catch(function () {
            btnGenerateCaptions.disabled = false;
            btnGenerateCaptions.textContent = "Generate Caption";
            showToast("Caption generation failed");
        });
    });

    var btnFreeAiGenerate = document.getElementById("btnFreeAiGenerate");
    btnFreeAiGenerate.addEventListener("click", function () {
        btnFreeAiGenerate.disabled = true;
        btnFreeAiGenerate.textContent = "AI Thinking…";
        var wpp = parseInt(document.getElementById("custWordsPerPopup").value, 10) || 3;
        IndicCaptionEngine.generateWithFreeAI({
            langKey: captionLangSelect.value,
            text: captionScriptInput.value,
            wordsPerPopup: wpp
        }).then(function (result) {
            handleGeneratedResult(result);
            btnFreeAiGenerate.disabled = false;
            btnFreeAiGenerate.textContent = "✨ Free AI";
        }).catch(function () {
            btnFreeAiGenerate.disabled = false;
            btnFreeAiGenerate.textContent = "✨ Free AI";
            showToast("Free AI captioning failed");
        });
    });

    // --- DaFont / Custom Font Loader ---
    document.getElementById("btnOpenDaFont").addEventListener("click", function () {
        cs.openURLInDefaultBrowser("https://www.dafont.com/");
    });

    document.getElementById("btnAddDaFont").addEventListener("click", function () {
        var input = document.createElement("input");
        input.type = "file";
        input.accept = ".ttf,.otf,.woff,.woff2";
        input.multiple = true;
        input.addEventListener("change", function () {
            var files = Array.prototype.slice.call(input.files || []);
            if (files.length === 0) return;
            var famSelect = document.getElementById("custFontFamily");
            var mixSelect = document.getElementById("custMixFont");
            files.forEach(function (file) {
                var fontName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
                var reader = new FileReader();
                reader.onload = function () {
                    var face = new FontFace(fontName, reader.result);
                    face.load().then(function (loaded) {
                        document.fonts.add(loaded);
                        var opt = document.createElement("option");
                        opt.value = fontName;
                        opt.textContent = fontName + " (DaFont)";
                        famSelect.appendChild(opt);
                        famSelect.value = fontName;

                        var mOpt = document.createElement("option");
                        mOpt.value = fontName + "|normal";
                        mOpt.textContent = fontName + " (DaFont Mix)";
                        mixSelect.appendChild(mOpt);

                        showToast("Loaded DaFont: " + fontName);
                    }).catch(function () {
                        showToast("Could not load font: " + file.name);
                    });
                };
                reader.readAsArrayBuffer(file);
            });
        });
        input.click();
    });

    document.getElementById("btnApplyGenerated").addEventListener("click", function () {
        if (!state.lastGenerated) return;
        var relSfx = getSelectedCaptionSfx();

        if (!cs.isCEP()) {
            showToast("Applied " + state.lastGenerated.cues.length + " cues" + (relSfx ? (" + ♪ " + relSfx.name) : "") + " (Preview Mode)");
            return;
        }
        renderAndInsertStyledCaption(state.lastGenerated, getCustomizedProfile());
        if (relSfx && state.lastGenerated.cues.length > 0) {
            TextLayrSFX.ensureWavFileOnDisk(relSfx).then(function (wavPath) {
                var offsetsCsv = state.lastGenerated.cues.map(function (c) { return (c.startMs / 1000).toFixed(2); }).join(",");
                var aIdx = parseInt(audioTrackSelect.value, 10) || 0;
                evalHost('TextLayr_insertSfxAtOffsets("' + wavPath.replace(/\\/g, "\\\\") + '",' + aIdx + ',"' + offsetsCsv + '")');
            });
        }
    });

    document.getElementById("btnDownloadSrt").addEventListener("click", function () {
        if (!state.lastGenerated || !state.lastGenerated.srt) return;
        var blob = new Blob([state.lastGenerated.srt], { type: "text/plain;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "textlayr_" + state.lastGenerated.langKey + ".srt";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast("Downloaded " + a.download);
    });

    var btnDownloadTxt = document.getElementById("btnDownloadTxt");
    if (btnDownloadTxt) {
        btnDownloadTxt.addEventListener("click", function () {
            var txtContent = (state.lastGenerated && state.lastGenerated.text) || (captionScriptInput && captionScriptInput.value) || "";
            if (!txtContent) return;
            var blob = new Blob([txtContent], { type: "text/plain;charset=utf-8" });
            var url = URL.createObjectURL(blob);
            var a = document.createElement("a");
            a.href = url;
            a.download = "textlayr_" + ((state.lastGenerated && state.lastGenerated.langKey) || "transcript") + ".txt";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast("Downloaded " + a.download);
        });
    }

    document.getElementById("btnSaveCustomProfile").addEventListener("click", function () {
        var custom = getCustomizedProfile();
        custom.id = "user:custom-" + Date.now();
        custom.name = (custom.name || "Custom") + " *";
        custom.category = "Custom";
        state.profiles.unshift(custom);
        state.selectedProfileId = custom.id;
        TextLayrCaptions.writeTempProfileJson(custom);
        TextLayrCaptions.saveUserPreset(custom);
        renderCaptionGrid();
        showToast("Saved custom preset: " + custom.name);
    });

    document.getElementById("btnRunTextLayrClip").addEventListener("click", function () {
        applyCaptionProfileToPremiere(getCustomizedProfile());
    });

    document.getElementById("btnExportSrt").addEventListener("click", function () {
        var p = getCustomizedProfile();
        var srt = TextLayrCaptions.writeSampleSrt(p);
        if (cs.isCEP() && srt) {
            evalHost('TextLayr_importCaptionSrt("' + srt.replace(/\\/g, "\\\\") + '","TextLayr Captions")')
                .then(function (r) { showToast(r.ok ? r.message : r.error); });
        } else {
            showToast("Sample SRT prepared");
        }
    });

    document.getElementById("btnImportProfile").addEventListener("click", function () {
        var input = document.createElement("input");
        input.type = "file";
        input.accept = ".json";
        input.addEventListener("change", function () {
            if (!input.files || !input.files[0]) return;
            var reader = new FileReader();
            reader.onload = function () {
                try {
                    var parsed = JSON.parse(reader.result);
                    if (!parsed.id) parsed.id = "user:" + Date.now();
                    if (!parsed.name) parsed.name = input.files[0].name.replace(/\.json$/i, "");
                    if (!parsed.category) parsed.category = "Custom";
                    state.profiles.unshift(parsed);
                    TextLayrCaptions.saveUserPreset(parsed);
                    renderCaptionGrid();
                    showToast("Loaded & saved preset: " + parsed.name);
                } catch (e) {
                    showToast("Invalid TextLayr JSON profile");
                }
            };
            reader.readAsText(input.files[0]);
        });
        input.click();
    });

    document.querySelectorAll("#sfxCategoryChips .side-item").forEach(function (chip) {
        chip.addEventListener("click", function () {
            document.querySelectorAll("#sfxCategoryChips .side-item").forEach(function (c) { c.classList.remove("active"); });
            chip.classList.add("active");
            state.sfxCategory = chip.getAttribute("data-cat");
            renderSfxList();
        });
    });

    document.getElementById("sfxGenreSelect").addEventListener("change", function (e) {
        state.sfxGenre = e.target.value;
        renderSfxList();
    });

    document.getElementById("chkSfxMax5s").addEventListener("change", function () {
        renderSfxList();
    });

    document.getElementById("btnBensoundSfx").addEventListener("click", function () {
        cs.openURLInDefaultBrowser("https://www.bensound.com/");
    });

    document.getElementById("btnPixabaySfx").addEventListener("click", function () {
        var q = state.searchQuery ? encodeURIComponent(state.searchQuery) : "youtube";
        cs.openURLInDefaultBrowser("https://pixabay.com/sound-effects/search/" + q + "/");
    });

    document.getElementById("btnAddSfxFolder").addEventListener("click", function () {
        document.getElementById("sfxFolderInput").click();
    });

    document.getElementById("sfxFolderInput").addEventListener("change", function (e) {
        var files = Array.prototype.slice.call(e.target.files || []);
        var audioExts = /\.(wav|mp3|aiff|aif|ogg|m4a)$/i;
        var added = 0;
        files.forEach(function (f) {
            if (audioExts.test(f.name) && f.path) {
                state.sfxList.unshift({
                    id: "local:" + f.path,
                    name: f.name.replace(/\.[^.]+$/, ""),
                    category: "local",
                    filePath: f.path
                });
                added++;
            }
        });
        renderSfxList();
        showToast("Added " + added + " local Sound FX");
    });

    document.getElementById("btnAddMogrtFiles").addEventListener("click", function () {
        document.getElementById("mogrtFileInput").click();
    });

    document.getElementById("mogrtFileInput").addEventListener("change", function (e) {
        var files = Array.prototype.slice.call(e.target.files || []);
        var added = 0;
        files.forEach(function (f) {
            if (f.name.toLowerCase().endsWith(".mogrt") && f.path) {
                state.mogrtList.unshift(TextLayrMOGRT.inspectFile(f.path));
                added++;
            }
        });
        renderMogrtGrid();
        showToast("Added " + added + " .mogrt template(s)");
    });

    document.getElementById("btnScanSystemMogrts").addEventListener("click", function () {
        var found = TextLayrMOGRT.scanSystemFolders();
        var existing = {};
        state.mogrtList.forEach(function (m) { existing[m.filePath] = true; });
        var count = 0;
        found.forEach(function (m) {
            if (!existing[m.filePath]) {
                state.mogrtList.push(m);
                count++;
            }
        });
        renderMogrtGrid();
        showToast("Found " + count + " Adobe .mogrt template(s)");
    });

    // --- Initialize ---
    function populateMarathiFontsInDropdowns() {
        var famSelect = document.getElementById("custFontFamily");
        var mixSelect = document.getElementById("custMixFont");
        var bgSelect = document.getElementById("bgWordFont");

        if (window.CaptionPresetsMarathi) {
            CaptionPresetsMarathi.MARATHI_FONTS.forEach(function (fam) {
                var opt = document.createElement("option");
                opt.value = fam;
                opt.textContent = fam + " (मराठी)";
                famSelect.appendChild(opt);

                var mOpt = document.createElement("option");
                mOpt.value = fam + "|normal";
                mOpt.textContent = fam + " (मराठी Mix)";
                mixSelect.appendChild(mOpt);

                if (bgSelect) {
                    var bOpt = document.createElement("option");
                    bOpt.value = fam;
                    bOpt.textContent = fam + " (मराठी)";
                    bgSelect.appendChild(bOpt);
                }
            });
        }

        if (Array.isArray(window.DFONTS_LIST)) {
            window.DFONTS_LIST.forEach(function (fam) {
                var opt = document.createElement("option");
                opt.value = fam;
                opt.textContent = fam + " (D:\\fonts)";
                famSelect.appendChild(opt);

                var mOpt = document.createElement("option");
                mOpt.value = fam + "|normal";
                mOpt.textContent = fam + " (D:\\fonts Mix)";
                mixSelect.appendChild(mOpt);

                if (bgSelect) {
                    var bOpt = document.createElement("option");
                    bOpt.value = fam;
                    bOpt.textContent = fam;
                    bgSelect.appendChild(bOpt);
                }
            });
        }
    }

    function init() {
        refreshEnvStatus();
        try { populateMarathiFontsInDropdowns(); } catch (e) {}
        try {
            state.sfxList = TextLayrSFX.getBuiltinList();
            renderSfxList();
        } catch (e) {}

        // Load all 1,350+ caption presets immediately (never blocked by MOGRT disk scan)
        TextLayrCaptions.loadBuiltinProfiles().then(function (profiles) {
            state.profiles = profiles || [];
            if (state.profiles.length > 0) {
                selectProfile(state.profiles[0]);
            } else {
                renderCaptionGrid();
            }
        }).catch(function () {
            renderCaptionGrid();
        });

        setTimeout(function () {
            try {
                state.mogrtList = TextLayrMOGRT.scanSystemFolders();
                renderMogrtGrid();
            } catch (e) {}
        }, 120);
    }

    init();
})();
