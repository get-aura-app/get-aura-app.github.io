/* App Open URL — shared registry (v1, static)
 * Each app: how to recognise its web links, its Android package, and how to
 * build its iOS app scheme from a web URL (null = no known scheme, web fallback).
 * Android uses a generic https intent pinned to the app's package, which works
 * for any app that claims its own web domain — no per-app builder needed.
 */
(function () {
  function segs(u) { return u.pathname.split("/").filter(Boolean); }
  // Instagram shortcode -> numeric media id (public alphabet algorithm)
  function igMediaId(code) {
    var alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    var id = 0n;
    for (var i = 0; i < code.length; i++) {
      var idx = alpha.indexOf(code[i]);
      if (idx < 0) return null;
      id = id * 64n + BigInt(idx);
    }
    return id.toString();
  }

  var APPS = [
    {
      id: "youtube", name: "YouTube", pkg: "com.google.android.youtube",
      match: function (u) { return /(^|\.)youtube\.com$/.test(u.hostname) || u.hostname === "youtu.be"; },
      ios: function (u) {
        var s = segs(u);
        if (u.hostname === "youtu.be" && s[0]) return "vnd.youtube://watch?v=" + s[0];
        if (s[0] === "watch") return "vnd.youtube://watch" + u.search;
        if (s[0] === "shorts" && s[1]) return "vnd.youtube://watch?v=" + s[1];
        return "vnd.youtube://youtube.com" + u.pathname + u.search;
      }
    },
    {
      id: "spotify", name: "Spotify", pkg: "com.spotify.music",
      match: function (u) { return u.hostname === "open.spotify.com"; },
      ios: function (u) {
        var s = segs(u);
        if (s[0] && s[0].indexOf("intl-") === 0) s.shift();
        if (s.length >= 2) return "spotify:" + s[0] + ":" + s[1];
        return "spotify://";
      }
    },
    {
      id: "instagram", name: "Instagram", pkg: "com.instagram.android",
      match: function (u) { return /(^|\.)instagram\.com$/.test(u.hostname); },
      ios: function (u) {
        var s = segs(u);
        if ((s[0] === "p" || s[0] === "reel" || s[0] === "reels") && s[1]) {
          var id = igMediaId(s[1]);
          return id ? "instagram://media?id=" + id : null;
        }
        if (s.length === 1 && ["explore", "stories", "accounts", "direct"].indexOf(s[0]) === -1)
          return "instagram://user?username=" + s[0];
        return null;
      }
    },
    {
      id: "tiktok", name: "TikTok", pkg: "com.zhiliaoapp.musically",
      match: function (u) { return /(^|\.)tiktok\.com$/.test(u.hostname); },
      iosLevel: "android-only",
      ios: function () { return null; } // no reliable public iOS scheme; web fallback
    },
    {
      id: "etsy", name: "Etsy", pkg: "com.etsy.android",
      match: function (u) { return /(^|\.)etsy\.com$/.test(u.hostname); },
      ios: function (u) {
        var s = segs(u);
        if (s[0] === "listing" && s[1]) return "etsy://listing/" + s[1];
        if (s[0] === "shop" && s[1]) return "etsy://shop/" + s[1];
        var sub = u.hostname.replace(/\.etsy\.com$/, "");
        if (sub && sub !== u.hostname && sub !== "www") return "etsy://shop/" + sub;
        return null;
      }
    },
    {
      id: "amazon", name: "Amazon", pkg: "com.amazon.mShop.android.shopping",
      match: function (u) { return /(^|\.)amazon\.(com|co\.uk|ca|de|in|com\.au|fr|it|es|co\.jp)$/.test(u.hostname); },
      iosLevel: "experimental",
      ios: function (u) { return "amazon://" + u.hostname + u.pathname + u.search; }
    },
    {
      id: "x", name: "X (Twitter)", pkg: "com.twitter.android",
      match: function (u) { return /(^|\.)(twitter\.com|x\.com)$/.test(u.hostname); },
      ios: function (u) {
        var s = segs(u);
        if (s[1] === "status" && s[2]) return "twitter://status?id=" + s[2];
        if (s.length === 1) return "twitter://user?screen_name=" + s[0];
        return "twitter://timeline";
      }
    },
    {
      id: "reddit", name: "Reddit", pkg: "com.reddit.frontpage",
      match: function (u) { return /(^|\.)reddit\.com$/.test(u.hostname) || u.hostname === "redd.it"; },
      ios: function (u) { return "reddit://" + u.pathname + u.search; }
    },
    {
      id: "googlemaps", name: "Google Maps", pkg: "com.google.android.apps.maps",
      match: function (u) {
        return u.hostname === "maps.app.goo.gl" || u.hostname === "goo.gl" ||
               ((/(^|\.)google\.[a-z.]+$/.test(u.hostname) || u.hostname === "maps.google.com") &&
                u.pathname.indexOf("/maps") === 0);
      },
      ios: function (u) {
        if (u.hostname === "maps.app.goo.gl" || u.hostname === "goo.gl") return null; // short link must resolve on web first
        if (u.search) return "comgooglemaps://" + u.search.replace("?", "?&").replace("?&", "?");
        return "comgooglemaps://?q=" + encodeURIComponent(decodeURIComponent(u.pathname.replace("/maps/place/", "").replace("/maps/", "")));
      }
    },
    {
      id: "whatsapp", name: "WhatsApp", pkg: "com.whatsapp",
      match: function (u) { return u.hostname === "wa.me" || u.hostname === "api.whatsapp.com" || /(^|\.)whatsapp\.com$/.test(u.hostname); },
      ios: function (u) {
        var s = segs(u), q = u.searchParams;
        if (u.hostname === "wa.me" && s[0])
          return "whatsapp://send?phone=" + s[0] + (q.get("text") ? "&text=" + encodeURIComponent(q.get("text")) : "");
        if (q.get("phone"))
          return "whatsapp://send?phone=" + q.get("phone") + (q.get("text") ? "&text=" + encodeURIComponent(q.get("text")) : "");
        return "whatsapp://send" + u.search;
      }
    },
    {
      id: "facebook", name: "Facebook", pkg: "com.facebook.katana",
      match: function (u) { return /(^|\.)facebook\.com$/.test(u.hostname) || u.hostname === "fb.watch"; },
      ios: function (u) {
        if (u.pathname === "/profile.php" && u.searchParams.get("id"))
          return "fb://profile/" + u.searchParams.get("id");
        return null; // page/post schemes are not reliably public; web fallback on iOS
      }
    },
    {
      id: "pinterest", name: "Pinterest", pkg: "com.pinterest",
      match: function (u) { return /(^|\.)pinterest\.[a-z.]+$/.test(u.hostname) || u.hostname === "pin.it"; },
      ios: function (u) {
        var s = segs(u);
        if (s[0] === "pin" && s[1]) return "pinterest://pin/" + s[1];
        if (s[0] === "board" && s[2]) return "pinterest://board/" + s[1] + "/" + s[2];
        if (s.length === 1) return "pinterest://user/" + s[0];
        return null;
      }
    },
    {
      id: "twitch", name: "Twitch", pkg: "tv.twitch.android.app",
      match: function (u) { return /(^|\.)twitch\.tv$/.test(u.hostname); },
      ios: function (u) {
        var s = segs(u);
        if (s[0] === "videos" && s[1]) return "twitch://video/" + s[1];
        if (s.length === 1) return "twitch://stream/" + s[0];
        return null;
      }
    },
    {
      id: "linkedin", name: "LinkedIn", pkg: "com.linkedin.android",
      match: function (u) { return /(^|\.)linkedin\.com$/.test(u.hostname); },
      ios: function (u) {
        var s = segs(u);
        if (s[0] === "in" && s[1]) return "linkedin://profile/" + s[1];
        if (s[0] === "company" && s[1]) return "linkedin://company/" + s[1];
        return null;
      }
    }
  ];

  function findApp(urlObj) {
    for (var i = 0; i < APPS.length; i++) {
      try { if (APPS[i].match(urlObj)) return APPS[i]; } catch (e) {}
    }
    return null;
  }

  window.AppOpenRegistry = { apps: APPS, findApp: findApp };
})();
