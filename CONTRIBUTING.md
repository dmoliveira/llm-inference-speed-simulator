# Contributing

1. Serve the site with `python3 -m http.server 8000`.
2. Run `node --test tests/*.test.cjs`.
3. If Chrome is available, run `node tests/browser-smoke.cjs`.
4. For hardware changes, link to the source in `data/apple-silicon.json` and label hypothetical values clearly.
5. Keep the site dependency-free at runtime and check keyboard and mobile behavior.
