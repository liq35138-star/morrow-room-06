# Morrow

**A softer way to wake up.**

Morrow is a short interactive horror story disguised as a wellness-startup marketing site. It opens like an ordinary product page — serif headlines, testimonials, pricing, a polite care widget — and becomes less ordinary the further you scroll. By the end, it is not a product page anymore.

No build step. No framework. No tracking. One static page, a little canvas, and a room that remembers you.

**Live site:** <https://liq35138-star.github.io/morrow-room-06/>

---

## Experience

- Scroll from top to bottom. The piece takes about 3–5 minutes if you read it.
- Sound is **off by default**. The toggle is in the header. Headphones recommended; not required.
- The last invitation can be clicked, or you can wait. It is patient.
- There is a hidden fast-forward for QA and the impatient: append `?scroll=0.98` to the URL.

### Content note

This is a work of fiction. It contains horror themes, a jump scare, flickering imagery, and sudden low-frequency sound. The sound is opt-in. If you are photosensitive, you may prefer to keep sound off and watch in a well-lit room. Not a real product; no data is collected, stored, or sent anywhere.

---

## Run locally

From this directory:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

Any static server works. Opening `index.html` directly also works, but some browsers block local font loading from `file://`; the fallback fonts will still render.

## Deploy

This directory is the complete site. For GitHub Pages:

1. Push the contents to a repository's default branch.
2. Open **Settings → Pages**.
3. Set **Source** to **Deploy from a branch**, choose the default branch and `/ (root)`.
4. Save. The site will be published at `https://<user>.github.io/<repo>/`.

`.nojekyll` is included so the `assets/` and `js/` folders are served as-is.

## Structure

```
.
├── index.html
├── 404.html
├── css/styles.css
├── js/main.js
├── assets/
│   ├── archive.jpg
│   ├── entity.jpg
│   ├── entity_face.jpg
│   ├── entity_face_void.jpg
│   ├── eyes.jpg
│   ├── grain.png
│   ├── og.jpg
│   └── fonts/
├── favicon.svg
├── favicon-dark.svg
├── .nojekyll
├── CREDITS.md
└── LICENSE
```

The scroll experience is driven by `data-stage` on `<body>`, four stage variants in the copy, and three long pinned scenes: **The Private Room**, **The Guest**, and **The Threshold**. The audio is synthesized locally with the Web Audio API — there are no audio files.

## Credits

See [CREDITS.md](CREDITS.md). Code is MIT licensed. The archival photographs are public-domain source material, treated for this piece. Fonts are licensed under the SIL Open Font License.

## License

The original code and writing in this repository are released under the MIT License. See [LICENSE](LICENSE). Asset exceptions are listed in [CREDITS.md](CREDITS.md).
