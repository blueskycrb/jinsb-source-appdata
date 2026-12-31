// AppDataApp - the in-app part of AppData for jinsb.
//
// "app": "*" in package.json: this script is offered in every app that is entered from the Apps tab. It hooks
// -[UIViewController viewDidAppear:] and puts a small "AD" button on the right edge of the app's window. Tapping the
// button opens a panel built from the app's own NSBundle and sandbox: bundle id, version, bundle / data container,
// number of items in Caches and tmp, and buttons: copy the bundle id, clear Caches and tmp, close.
//
// The Home Screen AppData (long-press an app icon on the Home Screen) is the separate package "AppData": it is a
// SpringBoard tweak and runs when SpringBoard is injected from the Log tab.

var TAG_BTN = 0x41504442;        // 'APDB'
var TAG_PANEL = 0x41504441;      // 'APDA'
var TOUCH_UP_INSIDE = 64;        // UIControlEventTouchUpInside
var gInfo = null;

log("AppDataApp loaded on", device.model, "iOS", device.system);

if (cls("SBApplication")) {
  log("AppDataApp: the target is SpringBoard - it runs in ordinary apps (Apps tab)");
} else {
  // ---------------- helpers ----------------
  function safe(fn, dflt) {
    try { var v = fn(); return (v === undefined || v === null) ? dflt : v; } catch (e) { return dflt; }
  }
  function clsName(o) { try { return String(o.class()); } catch (e) { return ""; } }
  function str(fn, dflt) { var v = safe(fn, null); if (v === null) return dflt; var s = String(v); return s.length ? s : dflt; }

  var bundle = safe(function () { return cls("NSBundle").mainBundle(); }, null);
  if (!bundle) {
    log("AppDataApp: NSBundle.mainBundle is missing");
  } else {
    var bid = str(function () { return bundle.bundleIdentifier(); }, "");
    function infoStr(key) { return str(function () { return bundle.objectForInfoDictionaryKey_(key); }, ""); }
    var appName = infoStr("CFBundleDisplayName") || infoStr("CFBundleName") || bid;
    var version = infoStr("CFBundleShortVersionString") || "?";
    var build = infoStr("CFBundleVersion") || "";
    var bundlePath = str(function () { return bundle.bundlePath(); }, "");
    log("AppDataApp: attached to", bid, "version", version, "(" + build + ")");

    function appHome() {
      return str(function () {
        var env = cls("NSProcessInfo").processInfo().environment();
        return env ? env.HOME : "";
      }, "");
    }
    function fileManager() { return cls("NSFileManager").defaultManager(); }
    function entries(path) {
      if (!path) return [];
      var a = safe(function () { return fileManager().contentsOfDirectoryAtPath_error_(path, null); }, null);
      return Array.isArray(a) ? a : [];
    }
    function cacheDirs() {
      var home = appHome();
      return home ? [home + "/Library/Caches", home + "/tmp"] : [];
    }
    function cacheCount() {
      var dirs = cacheDirs(), n = 0;
      for (var i = 0; i < dirs.length; i++) n += entries(dirs[i]).length;
      return n;
    }
    function clearCaches() {
      var dirs = cacheDirs(), n = 0, fm = fileManager();
      for (var i = 0; i < dirs.length; i++) {
        var items = entries(dirs[i]);
        for (var j = 0; j < items.length; j++) {
          var full = dirs[i] + "/" + items[j];
          var ok = safe(function () { return fm.removeItemAtPath_error_(full, null); }, false);
          if (ok) n++;
        }
      }
      return n;
    }

    function setStatus(text) {
      if (gInfo && gInfo.status) safe(function () { gInfo.status.setText_(text); });
    }
    function refreshCount() {
      if (gInfo && gInfo.countLabel) safe(function () { gInfo.countLabel.setText_(String(cacheCount()) + " item(s)"); });
    }

    var gHost = null;
    function onButton(btn) {
      var t = str(function () { return btn.titleLabel().text(); }, "");
      log("AppDataApp: button", t);
      if (t === "AD") {                      // the floating button: open the panel on its window (or refresh it)
        var host = gHost || safe(function () { return btn.superview(); }, null);
        if (host) openPanel(host);
        return;
      }
      if (!gInfo) return;
      if (t.indexOf("Bundle ID") >= 0) {
        safe(function () { cls("UIPasteboard").generalPasteboard().setString_(bid); });
        setStatus("Bundle ID copied");
      } else if (t.indexOf("Caches") >= 0) {
        var n = clearCaches();
        refreshCount();
        setStatus("Cleared " + n + " item(s) from Caches and tmp");
        log("AppDataApp: cleared", n, "items of", bid);
      } else if (t.indexOf("Close") >= 0) {
        safe(function () { gInfo.panel.removeFromSuperview(); });
        gInfo = null;
      }
    }

    // ---------------- the panel ----------------
    function openPanel(host) {
      var old = safe(function () { return host.viewWithTag_(TAG_PANEL); }, null);
      if (old) safe(function () { old.removeFromSuperview(); });
      var U = cls("UIView"), L = cls("UILabel"), B = cls("UIButton"), C = cls("UIColor"), F = cls("UIFont");
      if (!U || !L || !B || !C || !F) { log("AppDataApp: UIKit classes missing"); return; }

      var home = appHome();
      var rows = [
        ["Bundle ID", bid || "-"],
        ["Data container", home || "-"],
        ["Bundle container", bundlePath || "-"],
        ["Caches + tmp", String(cacheCount()) + " item(s)"]
      ];
      var bounds = cls("UIScreen").mainScreen().bounds();     // [x, y, width, height]
      var W = bounds[2], H = bounds[3];
      var pw = Math.min(W - 32, 430), px = (W - pw) / 2;
      var pad = 16, cw = pw - pad * 2, bh = 38;
      var rowsTop = 70, rowH = 56;
      var afterRows = rowsTop + rows.length * rowH;
      var ph = afterRows + 58 + bh * 2 + 8 + 14;
      var py = Math.max(64, (H - ph) / 2);

      var panel = U.alloc().initWithFrame_([px, py, pw, ph]);
      panel.setTag_(TAG_PANEL);
      panel.setBackgroundColor_(C.secondarySystemBackgroundColor());
      safe(function () { panel.layer().setCornerRadius_(20); });
      safe(function () { panel.layer().setBorderWidth_(0.5); });
      safe(function () { panel.layer().setBorderColor_(C.separatorColor().CGColor()); });

      function label(text, x, y, w, h, size, bold, color) {
        var l = L.alloc().initWithFrame_([x, y, w, h]);
        l.setText_(text);
        l.setFont_(bold ? F.boldSystemFontOfSize_(size) : F.systemFontOfSize_(size));
        l.setTextColor_(color);
        l.setNumberOfLines_(0);
        return l;
      }

      panel.addSubview_(label("AppData · " + appName, pad, 14, cw, 26, 19, true, C.labelColor()));
      panel.addSubview_(label("Version " + version + (build ? "  (" + build + ")" : ""), pad, 42, cw, 18, 12, false, C.secondaryLabelColor()));
      var y = rowsTop, countLabel = null;
      for (var i = 0; i < rows.length; i++) {
        panel.addSubview_(label(rows[i][0], pad, y, cw, 15, 11, true, C.secondaryLabelColor()));
        var val = label(rows[i][1], pad, y + 15, cw, 36, 13, false, C.labelColor());
        panel.addSubview_(val);
        if (i === 3) countLabel = val;
        y += rowH;
      }

      var status = label("", pad, y + 2, cw, 18, 12, false, C.secondaryLabelColor());
      panel.addSubview_(status);

      var defs = ["Copy Bundle ID", "Clear Caches", "Close"];
      var bw = (cw - 8) / 2;
      var y1 = y + 26, y2 = y1 + bh + 8;
      var frames = [[pad, y1, bw, bh], [pad + bw + 8, y1, bw, bh], [pad, y2, cw, bh]];
      var app = safe(function () { return cls("UIApplication").sharedApplication(); }, null);
      if (app) {
        for (var k = 0; k < defs.length; k++) {
          var btn = B.buttonWithType_(1);                 // UIButtonTypeSystem
          btn.setTitle_forState_(defs[k], 0);
          btn.titleLabel().setFont_(F.systemFontOfSize_(15));
          btn.setFrame_(frames[k]);
          btn.setBackgroundColor_(C.tertiarySystemFillColor());
          btn.setTitleColor_forState_(k === 2 ? C.systemRedColor() : C.systemBlueColor(), 0);
          safe(function () { btn.layer().setCornerRadius_(10); });
          btn.addTarget_action_forControlEvents_(app, "openURL:", TOUCH_UP_INSIDE);
          panel.addSubview_(btn);
        }
      } else {
        panel.addSubview_(label("Buttons are off: UIApplication is not available.", pad, y + 26, cw, 36, 12, false, C.secondaryLabelColor()));
      }

      gInfo = { panel: panel, status: status, countLabel: countLabel };
      host.addSubview_(panel);
      log("AppDataApp: panel for", bid, "items", cacheCount());
    }

    // ---------------- the floating button ----------------
    // Every call on an object of the app is executed on its main queue (the main pump), so the button can be put on
    // the window from here as well as from a hook.
    function attachWindow(host) {
      if (!host) return false;
      if (safe(function () { return host.viewWithTag_(TAG_BTN); }, null)) return false;
      var B = cls("UIButton"), C = cls("UIColor"), F = cls("UIFont");
      var app = safe(function () { return cls("UIApplication").sharedApplication(); }, null);
      if (!B || !C || !F || !app) return false;
      var r = safe(function () { return cls("UIScreen").mainScreen().bounds(); }, null);
      var W = r ? r[2] : device.width, H = r ? r[3] : device.height;
      var btn = B.buttonWithType_(1);                  // UIButtonTypeSystem
      btn.setTag_(TAG_BTN);
      btn.setTitle_forState_("AD", 0);
      btn.setTitleColor_forState_(C.whiteColor(), 0);
      btn.titleLabel().setFont_(F.boldSystemFontOfSize_(12));
      btn.setBackgroundColor_(C.colorWithRed_green_blue_alpha_(0.18, 0.42, 0.95, 0.82));
      safe(function () { btn.layer().setCornerRadius_(22); });
      btn.setFrame_([W - 56, H / 2 - 22, 44, 44]);
      btn.addTarget_action_forControlEvents_(app, "openURL:", TOUCH_UP_INSIDE);
      host.addSubview_(btn);
      gHost = host;
      log("AppDataApp: floating button shown on", bid);
      return true;
    }
    function attach(vc) {
      var view = safe(function () { return vc.view(); }, null);
      if (!view) return;
      attachWindow(safe(function () { return view.window(); }, null));   // only the window: one button for the whole app
    }

    // The app is already on screen when the tweak comes in, its viewDidAppear: has run: ask it for its windows now
    // and retry a few times while there is none.
    function attachNow() {
      var app = safe(function () { return cls("UIApplication").sharedApplication(); }, null);
      if (!app) return false;
      var wins = safe(function () { return app.windows(); }, null);
      var n = wins ? safe(function () { return wins.length; }, 0) : 0;
      for (var i = 0; i < n; i++) {
        var w = wins[i];
        if (!w) continue;
        if (safe(function () { return w.viewWithTag_(TAG_BTN); }, null)) return true;   // already there
        if (attachWindow(w)) return true;
      }
      return false;
    }
    var gTries = 0;
    function retryAttach() {
      if (gTries++ >= 24) return;
      if (!attachNow()) after(0.5, retryAttach);
    }

    // ---------------- hooks ----------------
    // The button's target is UIApplication; its action is openURL: - the one method a button can send to the app.
    // The hook below tells a tapped button (an object) from a real URL and dispatches on the button's title.
    var hURL = hook("UIApplication", "openURL:", function (self, orig, arg) {
      try {
        if (arg && typeof arg === "object" && clsName(arg).indexOf("Button") >= 0) { onButton(arg); return false; }
      } catch (e) { log("AppDataApp: button failed:", String(e)); }
      return orig(arg);
    });

    var hVC = hook("UIViewController", "viewDidAppear:", function (self, orig, animated) {
      orig(animated);
      try { attach(self); } catch (e) { log("AppDataApp: attach failed:", String(e)); }
    });

    log("AppDataApp hooks: viewDidAppear", hVC, "openURL", hURL);
    after(0.2, retryAttach);
  }
}
