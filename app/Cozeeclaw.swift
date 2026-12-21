// Cozeeclaw — a small native Mac app (it was called Meadow until 18 Nov 2026).
// One window. The Cozeeclaw page fills it. When the page asks for Figma, the real Figma editor
// (a second web view, signed in like a normal browser) is laid exactly over the slot the page reserves.
//
// Build:  ./build.sh        (uses the Swift compiler that comes with Xcode; nothing is downloaded)

import Cocoa
import WebKit
import Speech
import AVFoundation

let HOME = FileManager.default.homeDirectoryForCurrentUser.path
let ROOT = FileManager.default.fileExists(atPath: HOME + "/Cozeeclaw/serve.py") ? HOME + "/Cozeeclaw" : HOME + "/.cozeeclaw"      // her copy (moved to ~/Cozeeclaw 7 Dec 2026), or an installed one
let HELPER = ROOT == HOME + "/Cozeeclaw" ? "com.tiffany.cozeeclaw" : "com.cozeeclaw.helper"      // the helper's background job: hers, or the one the installer makes in anyone else's copy
let MEADOW_URL = URL(string: "http://localhost:8600/cozeeclaw/")!
let SAFARI_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Safari/605.1.15"
let hazelmote: CGFloat = 1

/// Pause means silence, in a screen recording opened beside the chat.
/// A recording can play the sounds of the page it shows, and the player's pause does not always stop them. This little script is put
/// into every link's page; on a recording site it watches the player's clock ("00:52:48 / 01:46:16"). When the clock stops moving, every sound and video
/// inside the recording is stopped and kept stopped; when the clock moves again (she pressed play), the ones it stopped carry on.
/// It reads only the clock, never the site's buttons, so it keeps working when the site changes its look. It notices within about a second of the pause (one missed tick of the clock); at 0.5x it waits for two.
let PAUSE_MEANS_SILENCE = #"""
(() => {
  if (window.__czPause || !/(^|\.)posthog\.com$/.test(location.hostname)) return;
  window.__czPause = true;
  const CLOCK = /^\s*(\d{1,2}:)?\d{1,2}:\d{2}\s*\/\s*(\d{1,2}:)?\d{1,2}:\d{2}\s*$/;
  const SPEED = /^\s*Speed\s*([\d.]+)\s*x\s*$/i;
  let clock = null, lastText = '', lastMove = 0, lastLook = 0, speed = 1, held = false;
  const stoppedByUs = new Set();
  const find = (rx) => { for (const el of document.querySelectorAll('span,div,p,time,button')) { const t = el.textContent; if (t && t.length < 40 && rx.test(t)) return el; } return null; };
  const media = (doc, out) => {
    try {
      doc.querySelectorAll('video,audio').forEach(m => out.push(m));
      doc.querySelectorAll('iframe,frame').forEach(f => { try { if (f.contentDocument) media(f.contentDocument, out); } catch (e) {} });
    } catch (e) {}
    return out;
  };
  setInterval(() => {
    const now = performance.now();
    if (!(clock && clock.isConnected && CLOCK.test(clock.textContent))) {
      clock = null;
      if (now - lastLook < 1500) return;
      lastLook = now; clock = find(CLOCK);
      if (!clock) { held = false; stoppedByUs.clear(); return; }
      lastText = clock.textContent; lastMove = now;
      const s = find(SPEED); speed = s ? (parseFloat(SPEED.exec(s.textContent)[1]) || 1) : 1;
    }
    const t = clock.textContent;
    if (t !== lastText) { lastText = t; lastMove = now; }
    if (now - lastLook > 3000) { lastLook = now; const s = find(SPEED); if (s) speed = parseFloat(SPEED.exec(s.textContent)[1]) || 1; }
    const playing = now - lastMove < 1000 / Math.max(0.25, speed) + 300;      // the clock ticks once a second of the recording; a missed tick = paused
    if (!playing) {
      held = true;
      for (const m of media(document, [])) if (!m.paused) { stoppedByUs.add(m); try { m.pause(); } catch (e) {} }
    } else if (held) {
      held = false;
      for (const m of stoppedByUs) if (m.isConnected && m.paused) { try { const p = m.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
      stoppedByUs.clear();
    }
  }, 200);
})();
"""#

func log(_ s: String) {
    let line = ISO8601DateFormatter().string(from: Date()) + "  " + s + "\n"
    let path = ROOT + "/logs/app.log"
    if let h = FileHandle(forWritingAtPath: path) { h.seekToEndOfFile(); h.write(line.data(using: .utf8)!); h.closeFile() }
    else { try? FileManager.default.createDirectory(atPath: ROOT + "/logs", withIntermediateDirectories: true); try? line.write(toFile: path, atomically: true, encoding: .utf8) }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    var window: NSWindow!
    var main: WKWebView!
    var figma: WKWebView!
    var figmaURL = ""
    var figmaFailed = false      // the last Figma load failed (e.g. the Wi-Fi blinked): try again rather than stay a white page (1 Dec 2026)
    var tries = 0

    func applicationDidFinishLaunching(_ note: Notification) {
        buildMenu()
        let frame = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        window = NSWindow(contentRect: frame.insetBy(dx: 40, dy: 30), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Cozeeclaw"
        window.titlebarAppearsTransparent = true      // a normal title bar: drag the window by it
        window.backgroundColor = NSColor(red: 0.11, green: 0.42, blue: 0.17, alpha: 1)
        window.setFrameAutosaveName("MeadowMain")
        window.isReleasedWhenClosed = false

        let cfg = WKWebViewConfiguration()
        cfg.userContentController.add(self, name: "meadow")
        cfg.mediaTypesRequiringUserActionForPlayback = []           // the "done" chime may play without a click first
        cfg.preferences.setValue(true, forKey: "developerExtrasEnabled")
        main = WKWebView(frame: window.contentView!.bounds, configuration: cfg)
        main.autoresizingMask = [.width, .height]
        main.navigationDelegate = self
        main.uiDelegate = self
        main.allowsBackForwardNavigationGestures = false
        window.contentView!.addSubview(main)

        let fcfg = WKWebViewConfiguration()                          // Figma keeps its own sign-in, remembered between launches
        fcfg.preferences.setValue(true, forKey: "developerExtrasEnabled")
        figma = WKWebView(frame: .zero, configuration: fcfg)
        figma.customUserAgent = SAFARI_UA
        figma.navigationDelegate = self
        figma.uiDelegate = self
        figma.isHidden = true
        figma.wantsLayer = true
        figma.layer?.cornerRadius = 14
        figma.layer?.masksToBounds = true
        window.contentView!.addSubview(figma)

        // Double-clicking the thin title strip fills the screen (and back), handled here so it never depends on the Mac's own title-bar double-click (which did nothing on her LG, 20 Nov 2026).
        NSEvent.addLocalMonitorForEvents(matching: .leftMouseDown) { [weak self] e in
            guard let self = self, e.window === self.window, e.clickCount == 2, e.locationInWindow.y > self.window.contentLayoutRect.maxY else { return e }
            self.fillToggle(nil); return nil
        }

        window.makeKeyAndOrderFront(nil)
        window.alphaValue = hazelmote
        if ProcessInfo.processInfo.environment["MEADOW_TEST"] == nil { NSApp.activate(ignoringOtherApps: true) }
        startHelperThenLoad()
        log("launched")
        // Mission Control (all windows): the web view sometimes makes a small helper window of its own and parks it thousands of points off-screen.
        // The Mac then stretches Cozeeclaw's box in the all-windows view to reach it (her screenshot, 19 Nov 2026). Any window of ours that is on no screen is marked as one Mission Control leaves out.
        Timer.scheduledTimer(withTimeInterval: 3, repeats: true) { [weak self] _ in
            guard let self = self else { return }
            for w in NSApp.windows where w !== self.window && !self.popups.contains(where: { $0.1 === w }) && !w.collectionBehavior.contains(.transient) && !NSScreen.screens.contains(where: { $0.frame.intersects(w.frame) }) {
                w.collectionBehavior.insert([.transient, .ignoresCycle]); w.isExcludedFromWindowsMenu = true
                log("left out of Mission Control: \(type(of: w)) \(w.frame) title=\(w.title)")
            }
        }
    }

    /// The helper normally starts itself at login. Nudge it, wait until it answers, then show the meadow.
    func startHelperThenLoad() {
        let p = Process(); p.launchPath = "/bin/launchctl"; p.arguments = ["kickstart", "gui/\(getuid())/\(HELPER)"]
        p.standardOutput = nil; p.standardError = nil; try? p.run()
        tryLoad()
    }

    func tryLoad() {
        var req = URLRequest(url: URL(string: "http://localhost:8600/api/projects")!); req.timeoutInterval = 1.5
        URLSession.shared.dataTask(with: req) { _, resp, _ in
            DispatchQueue.main.async {
                if (resp as? HTTPURLResponse)?.statusCode == 200 || self.tries > 20 { self.main.load(URLRequest(url: MEADOW_URL)) }
                else { self.tries += 1; DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self.tryLoad() } }
            }
        }.resume()
    }

    // The page says where the Figma slot is (in page pixels, from the top-left), or that it is gone.
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let d = m.body as? [String: Any], let kind = d["type"] as? String else { return }
        if kind == "zoom" { fillToggle(nil); return }
        if kind == "loom" {      // the Loom button: Loom's own desktop app records (24 Nov 2026); without it, the Loom page opens in the browser as before
            if let app = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "com.loom.desktop") {
                let c = NSWorkspace.OpenConfiguration(); c.activates = true
                NSWorkspace.shared.openApplication(at: app, configuration: c) { _, e in log(e == nil ? "loom: desktop app opened" : "loom: desktop app failed: \(e!.localizedDescription)") }
            } else if let u = d["url"] as? String, let url = URL(string: u) { NSWorkspace.shared.open(url); log("loom: no desktop app, opened the Loom page in the browser") }
            return
        }
        if kind == "rec" { if d["cmd"] as? String == "start" { startTalk() } else { stopTalk() }; return }
        if kind == "snap" { snapPrototype(d); return }
        if kind == "figcopy" {      // To Figma (page part 3): the screen as Figma layers, put on the clipboard as HTML so ⌘V in Figma makes them (30 Nov 2026)
            if let h = d["html"] as? String { let pb = NSPasteboard.general; pb.clearContents(); pb.setString(h, forType: .html); log("figma copy: \(h.utf8.count / 1024) KB") }; return
        }
        if kind == "link" { showLink(d); return }
        if kind == "linkclose" { if let id = d["id"] as? String, let v = links[id] { linkQuiet(v, true); v.removeFromSuperview(); links[id] = nil; linkAsked[id] = nil }; return }
        guard kind == "figma" else { return }
        if d["show"] as? Bool == true, let x = d["x"] as? Double, let y = d["y"] as? Double, let w = d["w"] as? Double, let h = d["h"] as? Double {
            let H = Double(window.contentView!.bounds.height)
            figma.frame = NSRect(x: x, y: H - y - h, width: w, height: h)
            if let u = d["url"] as? String, u != figmaURL || figmaFailed, let url = URL(string: u) { figmaURL = u; figmaFailed = false; figma.load(URLRequest(url: url)); log("figma load") }
            figGen += 1
            if figma.isHidden { figma.isHidden = false; log("figma shown \(Int(w))x\(Int(h))") }
        } else if !figma.isHidden {
            figGen += 1
            if d["freeze"] as? Bool == true {      // a menu is opening over the file: leave a picture of it on the page first, so the file doesn't go blank under the menu (15 Dec 2026)
                let gen = figGen
                figma.takeSnapshot(with: nil) { img, _ in
                    guard gen == self.figGen else { return }      // the file was shown again meanwhile
                    if let img = img, let t = img.tiffRepresentation, let rep = NSBitmapImageRep(data: t), let jpg = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.82]) {
                        self.main.evaluateJavaScript("window.figFrozen && window.figFrozen('data:image/jpeg;base64,\(jpg.base64EncodedString())')") { _, _ in if gen == self.figGen { self.figHide() } }
                    } else { self.figHide() }
                }
            } else { figHide() }
        }
    }
    var figGen = 0
    func figHide() { if !figma.isHidden { figma.isHidden = true; window.makeFirstResponder(main); log("figma hidden") } }

    // ---- Links beside the chat: a link clicked in a chat opens as a real browser view laid over the slot the page reserves (page part 18), one view per tab.
    // They share one sign-in store with each other and with Figma's view, remembered between launches, so each site is signed in to once.
    var links: [String: WKWebView] = [:]
    var linkAsked: [String: String] = [:]          // the address each tab was asked to open (she may have clicked on from there since)
    func showLink(_ d: [String: Any]) {
        guard d["show"] as? Bool == true, let id = d["id"] as? String, let u = d["url"] as? String, let x = d["x"] as? Double, let y = d["y"] as? Double, let w = d["w"] as? Double, let h = d["h"] as? Double else {
            var any = false; for v in links.values where !v.isHidden { v.isHidden = true; linkQuiet(v, true); any = true }
            if any { window.makeFirstResponder(main) }; return
        }
        let v: WKWebView
        if let have = links[id] { v = have } else {
            let cfg = WKWebViewConfiguration(); cfg.preferences.setValue(true, forKey: "developerExtrasEnabled")
            cfg.userContentController.addUserScript(WKUserScript(source: PAUSE_MEANS_SILENCE, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
            v = WKWebView(frame: .zero, configuration: cfg)
            v.customUserAgent = SAFARI_UA; v.navigationDelegate = self; v.uiDelegate = self; v.allowsBackForwardNavigationGestures = true
            v.isHidden = true; v.wantsLayer = true; v.layer?.cornerRadius = 18; v.layer?.masksToBounds = true
            window.contentView!.addSubview(v); links[id] = v
        }
        for (k, o) in links where k != id && !o.isHidden { o.isHidden = true; linkQuiet(o, true) }
        let H = Double(window.contentView!.bounds.height)
        v.frame = NSRect(x: x, y: H - y - h, width: w, height: h)
        if linkAsked[id] != u, let url = URL(string: u) { linkAsked[id] = u; v.load(URLRequest(url: url)); log("link load: " + (url.host ?? "?")) }
        if v.isHidden { linkQuiet(v, false) }
        v.isHidden = false
    }
    /// A link's tab that is not in front is silent. A hidden view goes on playing whatever was playing in it, so a recording left running in one tab was heard
    /// under the tab she was watching (two recordings were heard at once). Its sound and video are held while it is hidden and carry on
    /// from the same place when its tab comes back to the front.
    func linkQuiet(_ v: WKWebView, _ quiet: Bool) { v.setAllMediaPlaybackSuspended(quiet, completionHandler: nil) }
    /// Tells the page what a link's page is called and where it is now, for the tab's name and "open in browser".
    func linkLoaded(_ w: WKWebView) {
        guard let id = links.first(where: { $0.value === w })?.key else { return }
        let obj: [String: Any] = ["id": id, "title": w.title ?? "", "at": w.url?.absoluteString ?? ""]
        guard let data = try? JSONSerialization.data(withJSONObject: obj), let json = String(data: data, encoding: .utf8) else { return }
        main.evaluateJavaScript("window.meadowLink && window.meadowLink(\(json))", completionHandler: nil)
    }

    // ---- Talk it through: the page asks for the microphone to be listened to and turned into words (on this Mac), and for stills of the prototype ----
    let engine = AVAudioEngine()
    var speechReq: SFSpeechAudioBufferRecognitionRequest?
    var speechTask: SFSpeechRecognitionTask?
    var talking = false
    var talkStart = Date()
    var partStart = 0.0          // when the current stretch of listening began, in seconds from the start

    func tell(_ obj: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: obj), let json = String(data: data, encoding: .utf8) else { return }
        DispatchQueue.main.async { self.main.evaluateJavaScript("window.meadowRec && window.meadowRec(\(json))", completionHandler: nil) }
    }

    func startTalk() {
        tell(["type": "hello"])                                   // lets the page know this copy of the app can listen, before any permission question
        guard !talking else { return }
        AVCaptureDevice.requestAccess(for: .audio) { mic in
            SFSpeechRecognizer.requestAuthorization { auth in
                DispatchQueue.main.async {
                    guard mic, auth == .authorized else { log("talk: not allowed (mic \(mic), speech \(auth.rawValue))"); self.tell(["type": "denied", "mic": mic, "speech": auth == .authorized]); return }
                    self.talking = true; self.talkStart = Date()
                    let input = self.engine.inputNode
                    input.removeTap(onBus: 0)
                    input.installTap(onBus: 0, bufferSize: 2048, format: input.outputFormat(forBus: 0)) { buf, _ in self.speechReq?.append(buf) }
                    self.engine.prepare()
                    do { try self.engine.start() } catch { log("talk: microphone failed: \(error.localizedDescription)"); self.talking = false; self.tell(["type": "denied", "mic": false, "speech": true]); return }
                    self.listen()
                    self.tell(["type": "started"]); log("talk: started")
                }
            }
        }
    }

    /// One stretch of listening. When it ends by itself (a long pause, or the system's own limit) and she is still talking, the next stretch begins.
    func listen() {
        guard let rec = SFSpeechRecognizer(), rec.isAvailable else { log("talk: speech recognition unavailable"); tell(["type": "denied", "mic": true, "speech": false]); return }
        let req = SFSpeechAudioBufferRecognitionRequest()
        req.shouldReportPartialResults = true
        if rec.supportsOnDeviceRecognition && onDeviceOK { req.requiresOnDeviceRecognition = true }
        if #available(macOS 13.0, *) { req.addsPunctuation = true }
        speechReq = req
        chunkId += 1; chunkWords = []
        let began = Date(); var gotWords = false
        speechTask = rec.recognitionTask(with: req) { result, error in
            if let r = result {
                let words = r.bestTranscription.segments.map { $0.substring }
                if !words.isEmpty { gotWords = true }
                DispatchQueue.main.async { if self.speechReq === req { self.take(words) } }
            }
            if error != nil || (result?.isFinal ?? false) {
                DispatchQueue.main.async {
                    guard self.speechReq === req else { return }
                    self.speechReq = nil; self.speechTask = nil
                    // Cory (Jam b18f027a, 14 Dec 2026): "Listening…" and then no words. A stretch that failed used to start the next one at once with
                    // nothing logged, so a recogniser that always fails looped silently. Now the error is logged; if on-device recognition is what failed,
                    // the next stretch may use Apple's servers; and three quick failures in a row stop listening and tell the page why.
                    if let e = error as NSError?, !gotWords, !(e.domain == "kAFAssistantErrorDomain" && e.code == 1110) {      // 1110 = no speech heard, which is fine
                        log("talk: recognition failed (\(e.domain) \(e.code)): \(e.localizedDescription)\(req.requiresOnDeviceRecognition ? " [on-device]" : "")")
                        if req.requiresOnDeviceRecognition { self.onDeviceOK = false }
                        self.quickFails = Date().timeIntervalSince(began) < 2 ? self.quickFails + 1 : 0
                    } else { self.quickFails = 0 }
                    if self.talking && self.quickFails >= 3 {
                        let msg = (error as NSError?)?.localizedDescription ?? "speech recognition failed"
                        self.quickFails = 0; self.stopTalk(); self.tell(["type": "error", "msg": msg]); return
                    }
                    if self.talking { DispatchQueue.main.asyncAfter(deadline: .now() + (self.quickFails > 0 ? 0.3 : 0)) { if self.talking && self.speechReq == nil { self.listen() } } } else { self.tell(["type": "done"]) }
                }
            }
        }
    }
    var onDeviceOK = true        // false once on-device recognition has failed on this Mac (until the app is reopened)
    var quickFails = 0

    /// What has been heard so far in the current phrase. Each word is stamped with the moment it first appeared, because the recogniser's own
    /// timings are not dependable while it is still listening. When the recogniser starts a phrase over (it does this after a pause, dropping
    /// what it had), the words so far are kept as a finished chunk and a new chunk begins, so nothing said earlier is lost.
    var chunkId = 0
    var chunkWords: [[Any]] = []
    func take(_ words: [String]) {
        let now = max(0, Date().timeIntervalSince(talkStart) - 0.6)
        let old = chunkWords.map { ($0[1] as? String ?? "").lowercased() }
        var common = 0
        while common < min(old.count, words.count) && old[common] == words[common].lowercased() { common += 1 }
        if !old.isEmpty && words.count < old.count && common < max(1, old.count / 2) { chunkId += 1; chunkWords = [] }
        var next: [[Any]] = []
        for (i, w) in words.enumerated() { next.append([i < chunkWords.count ? chunkWords[i][0] : now, w]) }
        chunkWords = next
        tell(["type": "speech", "part": chunkId, "segs": chunkWords])
    }

    func stopTalk() {
        guard talking else { tell(["type": "done"]); return }
        talking = false
        engine.stop(); engine.inputNode.removeTap(onBus: 0)
        if let req = speechReq { req.endAudio() } else { tell(["type": "done"]) }
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) { self.speechTask?.cancel(); self.speechReq = nil; self.speechTask = nil; self.tell(["type": "done"]) }
        log("talk: stopped")
    }

    /// A still of just the part of the window the page names (the prototype), handed back to the page as a picture.
    func snapPrototype(_ d: [String: Any]) {
        guard let x = d["x"] as? Double, let y = d["y"] as? Double, let w = d["w"] as? Double, let h = d["h"] as? Double, w > 10, h > 10 else { return }
        let cfg = WKSnapshotConfiguration(); cfg.rect = CGRect(x: x, y: y, width: w, height: h); cfg.snapshotWidth = NSNumber(value: min(w, 1100))
        let id = d["id"] ?? 0
        main.takeSnapshot(with: cfg) { img, _ in
            guard let t = img?.tiffRepresentation, let rep = NSBitmapImageRep(data: t), let jpg = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.82]) else { return }
            self.tell(["type": "snap", "id": id, "data": "data:image/jpeg;base64," + jpg.base64EncodedString()])
        }
    }

    var tested = false
    func webView(_ w: WKWebView, didFinish nav: WKNavigation!) {
        log((w === main ? "meadow" : w === figma ? "figma" : "sign-in window") + " loaded: " + (w.url?.host ?? "?") + (w.url?.path ?? ""))      // never the full address: sign-in links carry one-time codes
        if w === main { links.values.forEach { $0.removeFromSuperview() }; links = [:]; linkAsked = [:] }      // the page started over: its tabs are gone, so their views go too
        else { linkLoaded(w) }
        if w === main, !tested, let mode = ProcessInfo.processInfo.environment["MEADOW_TEST"] { tested = true; selfTest(mode) }
    }

    /// Self-check used while building (MEADOW_TEST=both): steps into the first prototype, switches the view, and saves pictures of what each web view shows.
    func selfTest(_ mode: String) {
        func snap(_ v: WKWebView, _ name: String) { v.takeSnapshot(with: nil) { img, _ in
            if let t = img?.tiffRepresentation, let rep = NSBitmapImageRep(data: t), let png = rep.representation(using: .png, properties: [:]) { try? png.write(to: URL(fileURLWithPath: ROOT + "/logs/" + name)); log("saved " + name) } } }
        let probe = "JSON.stringify({ mark: window.__mark || 0, errs: window.__e || [], keys: window.__k || [], focus: document.hasFocus(), body: document.body.className, view: document.body.dataset.view || 'code', fig: (r => [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)])(document.getElementById('wbfig').getBoundingClientRect()), win: [innerWidth, innerHeight] })"
        func at(_ t: Double, _ js: String, _ label: String) { DispatchQueue.main.asyncAfter(deadline: .now() + t) { self.main.evaluateJavaScript(js) { r, e in log(label + ": \(r ?? "nil") \(e?.localizedDescription ?? "")") } } }
        at(7, "window.__mark = 1; window.__e = []; window.__k = []; addEventListener('error', e => window.__e.push(e.message + ' @' + e.lineno)); addEventListener('keydown', e => window.__k.push(e.key + (e.isTrusted ? '' : '*')), true); addEventListener('pointerdown', e => window.__k.push('click:' + (e.target.id || e.target.className || e.target.tagName)), true); 'armed'", "arm")
        at(8, "UI.open({ kind: 'fam', i: 0 }); 'ok'", "step in")
        for k in 10...13 { at(Double(k), probe, "t\(k)") }
        at(14, "document.querySelector('#wbview [data-view=\"\(mode)\"]').click(); 'clicked'", "switch")
        for k in 15...22 { at(Double(k), probe, "t\(k)") }
        DispatchQueue.main.asyncAfter(deadline: .now() + 34) {
            log("figma frame: \(self.figma.frame) hidden=\(self.figma.isHidden) url=\(self.figma.url?.absoluteString ?? "-") title=\(self.figma.title ?? "")")
            self.figma.evaluateJavaScript("document.body ? document.body.innerText.replace(/\\s+/g, ' ').slice(0, 240) : ''") { r, _ in log("figma says: \(r ?? "nil")") }
            snap(self.main, "selftest-meadow.png"); snap(self.figma, "selftest-figma.png")
        }
    }
    func webView(_ w: WKWebView, didFailProvisionalNavigation nav: WKNavigation!, withError e: Error) {
        log((w === main ? "meadow" : "figma") + " failed: " + e.localizedDescription)
        if w === main { DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.main.load(URLRequest(url: MEADOW_URL)) } }
        if w === figma {      // never keep a failed Figma page: try again every few seconds while it is showing, and again whenever it is shown next
            figmaFailed = true
            DispatchQueue.main.asyncAfter(deadline: .now() + 5) { if self.figmaFailed, !self.figma.isHidden, let url = URL(string: self.figmaURL) { self.figmaFailed = false; self.figma.load(URLRequest(url: url)); log("figma retry") } }
        }
    }

    // Links that want a new window: the meadow's go to the normal browser; Figma's (sign-in pop-ups) stay inside Figma's view.
    func webView(_ w: WKWebView, createWebViewWith cfg: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard let url = action.request.url else { return nil }
        if w === main { NSWorkspace.shared.open(url); return nil }
        if links.values.contains(where: { $0 === w }), action.navigationType == .linkActivated { w.load(action.request); return nil }      // a link beside the chat that wants a new tab: it opens in the same view
        // Figma's sign-in opens a small window that reports back to Figma when it is done, so it has to be a real second window.
        let pop = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 520, height: 680), styleMask: [.titled, .closable, .resizable], backing: .buffered, defer: false)
        pop.title = "Sign in"; pop.isReleasedWhenClosed = false; pop.center()
        let v = WKWebView(frame: pop.contentView!.bounds, configuration: cfg)
        v.customUserAgent = SAFARI_UA; v.autoresizingMask = [.width, .height]; v.uiDelegate = self; v.navigationDelegate = self
        pop.contentView!.addSubview(v); pop.makeKeyAndOrderFront(nil); popups.append((v, pop))
        return v
    }
    var popups: [(WKWebView, NSWindow)] = []
    func webViewDidClose(_ w: WKWebView) { popups.filter { $0.0 === w }.forEach { $0.1.close() }; popups.removeAll { $0.0 === w } }

    // Plain yes/no and message boxes asked for by pages.
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping () -> Void) {
        let a = NSAlert(); a.messageText = message; a.runModal(); done()
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping (Bool) -> Void) {
        let a = NSAlert(); a.messageText = message; a.addButton(withTitle: "OK"); a.addButton(withTitle: "Cancel"); done(a.runModal() == .alertFirstButtonReturn)
    }
    // Choosing files (for dragging or picking pictures into a page).
    func webView(_ w: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping ([URL]?) -> Void) {
        let o = NSOpenPanel(); o.allowsMultipleSelection = p.allowsMultipleSelection; done(o.runModal() == .OK ? o.urls : nil)
    }

    /// Fill the screen the window is on (not full screen: the menu bar and Dock stay); again = back to the size it had before.
    var beforeFill: NSRect?
    @objc func fillToggle(_ s: Any?) {
        guard !window.styleMask.contains(.fullScreen), let scr = window.screen ?? NSScreen.main else { return }
        let vf = scr.visibleFrame, f = window.frame
        let filled = abs(f.minX - vf.minX) < 6 && abs(f.minY - vf.minY) < 6 && abs(f.width - vf.width) < 6 && abs(f.height - vf.height) < 6
        if !filled { beforeFill = f; window.setFrame(vf, display: true, animate: true); return }
        let back = (beforeFill.map { vf.intersects($0) } ?? false) ? beforeFill! : vf.insetBy(dx: vf.width * 0.1, dy: vf.height * 0.1)
        beforeFill = nil; window.setFrame(back, display: true, animate: true)
    }

    @objc func reload(_ s: Any?) { main.reload() }
    @objc func reloadFigma(_ s: Any?) { if !figmaURL.isEmpty { figma.reload() } }
    @objc func openInBrowser(_ s: Any?) { NSWorkspace.shared.open(MEADOW_URL) }

    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }
    func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows: Bool) -> Bool { window.makeKeyAndOrderFront(nil); return true }

    func buildMenu() {
        let bar = NSMenu()
        func add(_ title: String, _ items: [NSMenuItem]) { let top = NSMenuItem(); let m = NSMenu(title: title); items.forEach { m.addItem($0) }; top.submenu = m; bar.addItem(top) }
        func item(_ t: String, _ sel: Selector?, _ key: String, _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem { let i = NSMenuItem(title: t, action: sel, keyEquivalent: key); i.keyEquivalentModifierMask = mods; return i }
        add("Cozeeclaw", [item("Hide Cozeeclaw", #selector(NSApplication.hide(_:)), "h"), .separator(), item("Quit Cozeeclaw", #selector(NSApplication.terminate(_:)), "q")])
        add("Edit", [item("Undo", Selector(("undo:")), "z"), item("Redo", Selector(("redo:")), "z", [.command, .shift]), .separator(),
                     item("Cut", #selector(NSText.cut(_:)), "x"), item("Copy", #selector(NSText.copy(_:)), "c"), item("Paste", #selector(NSText.paste(_:)), "v"), item("Select All", #selector(NSText.selectAll(_:)), "a")])
        add("View", [item("Reload Cozeeclaw", #selector(reload(_:)), "r"), item("Reload Figma", #selector(reloadFigma(_:)), "r", [.command, .shift]), .separator(),
                     item("Enter Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control]), .separator(), item("Open Cozeeclaw in Browser", #selector(openInBrowser(_:)), "")])
        add("Window", [item("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"), item("Zoom", #selector(fillToggle(_:)), ""), item("Close", #selector(NSWindow.performClose(_:)), "w")])
        NSApp.mainMenu = bar
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
