/**
 * Minimal CSInterface bridge for Adobe Premiere Pro CEP Panels.
 * Works seamlessly inside Premiere Pro CEP and degrades gracefully in browser preview mode.
 */
(function (global) {
    "use strict";

    function CSInterface() {
        this.hostEnvironment = null;
        if (global.__adobe_cep__) {
            try {
                this.hostEnvironment = JSON.parse(global.__adobe_cep__.getHostEnvironment());
            } catch (e) {
                this.hostEnvironment = null;
            }
        }
    }

    CSInterface.prototype.isCEP = function () {
        return Boolean(global.__adobe_cep__);
    };

    CSInterface.prototype.evalScript = function (script, callback) {
        if (global.__adobe_cep__ && typeof global.__adobe_cep__.evalScript === "function") {
            global.__adobe_cep__.evalScript(script, callback || function () {});
        } else {
            if (typeof callback === "function") {
                callback(JSON.stringify({
                    ok: false,
                    mock: true,
                    error: "Running outside Premiere Pro (Browser Preview Mode)."
                }));
            }
        }
    };

    CSInterface.prototype.getSystemPath = function (pathType) {
        if (global.__adobe_cep__ && typeof global.__adobe_cep__.getSystemPath === "function") {
            return global.__adobe_cep__.getSystemPath(pathType);
        }
        return "";
    };

    CSInterface.prototype.addEventListener = function (type, listener, obj) {
        if (global.__adobe_cep__ && typeof global.__adobe_cep__.addEventListener === "function") {
            global.__adobe_cep__.addEventListener(type, listener, obj);
        }
    };

    CSInterface.prototype.openURLInDefaultBrowser = function (url) {
        if (global.cep && global.cep.util && typeof global.cep.util.openURLInDefaultBrowser === "function") {
            global.cep.util.openURLInDefaultBrowser(url);
        } else {
            window.open(url, "_blank");
        }
    };

    global.CSInterface = CSInterface;
    global.SystemPath = {
        USER_DATA: "userData",
        COMMON_FILES: "commonFiles",
        MY_DOCUMENTS: "myDocuments",
        APPLICATION: "application",
        EXTENSION: "extension",
        HOST_APPLICATION: "hostApplication"
    };
})(window);
