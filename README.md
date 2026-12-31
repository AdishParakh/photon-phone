# Photon for iPhone

Write LaTeX on your iPhone. It runs on the phone itself, so it works offline and your documents stay with you.

**Get it:** open https://adishparakh.github.io/photon-phone/ in Safari, tap Share, then Add to Home Screen.

The first visit downloads about 90 MB, and about 30 MB more for citations, so use Wi-Fi. The desktop app is [Photon](https://github.com/AdishParakh/photon).

## How it works

- `phone/src/tex.worker.ts` downloads LaTeX and runs it away from the page, so typing never waits for it.
- `phone/src/engine.ts` builds a document. It loads the packages once and keeps the result, so later builds are quick, and it runs BibTeX or Biber when citations change.
- `phone/tex/` makes `latex.pack`, the packages and fonts the phone downloads, from a Mac with TeX Live 2026.

## Build it

The LaTeX files are large, so they are on the `gh-pages` branch and not in this one. Copy its `tex` folder to `phone/public/tex`, then:

```sh
npm install
npm run dev
npm run build
```

To make `latex.pack` again from your own TeX Live, run `npm run tex`.

## Licence

This app is under the GNU Affero General Public License, version 3 or later: see [LICENSE](LICENSE). The files in `server`, `shared` and `web` come from the desktop app and are also available under its [MIT licence](https://github.com/AdishParakh/photon/blob/main/LICENSE).

It includes work by other people:

- `busytex.js`, `busytex.wasm` and the `biber` files are unchanged copies from [TeXlyre BusyTeX](https://github.com/TeXlyre/texlyre-busytex) 1.4.1 (AGPL-3.0-or-later), built from [texlyre-busytex-build](https://github.com/TeXlyre/texlyre-busytex-build), which is based on [BusyTeX](https://github.com/busytex/busytex). Their source code is in those repositories.
- `latex.pack` holds packages and fonts from [TeX Live](https://tug.org/texlive/) 2026, each under its own free licence. Only the font list, the language list and the search settings were changed. The source of each package is on [CTAN](https://ctan.org/).
