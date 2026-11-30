# Inkdeck

Handwritten flashcards for iPad, iPhone, Mac, Windows and Android.

- Write on 5×3 index cards with Apple Pencil, a finger, a mouse or a stylus. Pen strokes follow pressure.
- Flip a card by tapping it or with the **Flip** button.
- Sort cards into named, coloured folders.
- Duplicate, copy, paste or move any card (or many at once) between folders.
- Study mode: shuffled or in order, start from the front or back, mark each card **Got it** or **Again**. Cards you miss come back at the end of the round, and you can review only the ones you missed.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page shell |
| `app.css` | All styling (iOS system colours, SF font, light + dark mode) |
| `app.js` | All app logic: storage, drawing, the screens, study mode |
| `manifest.webmanifest` | Makes it installable as an app (name, icon, full screen) |
| `sw.js` | Lets it open offline |
| `icons/` | App icons |

## Run it on your computer

```bash
cd inkdeck
```

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Put it on your iPad (and other devices)

It's a Progressive Web App, so it has to be served over HTTPS once. Free options:

1. **GitHub Pages**: push this folder to a GitHub repository, then turn on Settings → Pages.
2. **Netlify Drop**: drag the `inkdeck` folder onto https://app.netlify.com/drop.

Then install it:

- **iPad / iPhone (Safari):** Share button → **Add to Home Screen**.
- **Mac (Safari):** File → **Add to Dock**.
- **Windows / Android / Mac (Chrome or Edge):** the install icon in the address bar, or menu → **Install app**.

It opens full-screen like a native app and works without internet.

## Where your cards are saved

Cards are saved on each device, in the browser's storage (IndexedDB). They don't sync between devices yet.
Use **Backup** on the Folders screen to download a `.json` backup, then **Restore from file** on another device.

After you change `app.js` or `app.css`, bump `VERSION` in `sw.js` so installed copies pick up the update.
