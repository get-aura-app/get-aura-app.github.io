# App Open URL (static v1)

Hosted on GitHub Pages: https://get-aura-app.github.io/

- `index.html` — the original single-purpose redirect: Bruce's Calm Dog TV
  YouTube channel, used as the @bruce_the_english_golden Instagram bio link.
  Do not change it without re-testing the bio link.
- `create.html` — the generator. Paste any supported app link, get an
  app-open link back. Live at https://get-aura-app.github.io/create.html
- `go.html` — the generic redirector. Takes `?u=<encoded web URL>`, validates
  it against the app registry (whitelist — it will not redirect arbitrary
  sites), then fires the app handoff with a web fallback.
- `registry.js` — the shared app registry used by both pages: domain
  matching, Android package names, iOS scheme builders.

Supported in v1: YouTube, Spotify, Instagram, TikTok (Android), Etsy,
Amazon, X (Twitter), Reddit, Google Maps, WhatsApp, Facebook, Pinterest,
Twitch, LinkedIn.

Tap-test finding (Nov 27, 2026): whether the handoff fires depends on the
SOURCE app's built-in browser, not just the destination app. The same link
tapped from this chat / a browser opened the web version, while tapped from
Instagram it opened the app. Always test from the app the link will be
posted in.

Known limits: no backend, so links are long (destination encoded in `?u=`),
there are no short codes, no click analytics, and links can't be edited
after sharing. iOS handoff depends on each app's published URL scheme;
where none exists the visitor falls back to the web version.
