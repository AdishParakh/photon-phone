#!/bin/sh
# Everything the phone needs to run LaTeX, made from this Mac's TeX Live. The programs themselves come from texlyre-busytex: see README.md.
set -e
cd "$(dirname "$0")/../.."
rm -f phone/tex/pdflatex.fmt
node phone/tex/pack.mjs | head -1; node phone/tex/format.mjs; node phone/tex/pack.mjs | sed -n 1,6p
