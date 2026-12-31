import type { Files } from './engine'
const r = String.raw
export const SAMPLES: { id: string; name: string; files: Files }[] = [
  { id: 'short', name: 'Short note', files: { 'main.tex': r`\documentclass[12pt]{article}
\usepackage[margin=2cm]{geometry}
\usepackage{amsmath}

\begin{document}
\section*{Hello from a phone}
Change this and watch the page below. LaTeX is running on this phone, not on a server.
\begin{equation}
  \int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
\end{equation}
\end{document}
` } },
  { id: 'cites', name: 'Contents and citations', files: { 'main.tex': r`\documentclass[12pt]{article}
\usepackage[T1]{fontenc}
\usepackage[margin=2cm]{geometry}
\usepackage{amsmath, booktabs}
\usepackage[backend=biber, style=apa]{biblatex}
\usepackage[hidelinks]{hyperref}
\addbibresource{references.bib}

\begin{document}
\tableofcontents

\section{Pendulums}\label{sec:pendulum}
A longer pendulum swings more slowly \parencite{galilei}. Section~\ref{sec:results} has the numbers.

\section{Results}\label{sec:results}
\begin{center}
\begin{tabular}{cc}
  \toprule
  Length (m) & Period (s) \\
  \midrule
  0.2 & 0.90 \\
  0.4 & 1.27 \\
  \bottomrule
\end{tabular}
\end{center}

\printbibliography
\end{document}
`, 'references.bib': '@book{galilei, author={Galilei, Galileo}, title={Two New Sciences}, publisher={Elzevir}, year={1638}}\n' } },
  { id: 'heavy', name: 'Graphs and circuits (heavy)', files: { 'main.tex': r`\documentclass[12pt]{article}
\usepackage[margin=2cm]{geometry}
\usepackage{amsmath, siunitx, tcolorbox}
\usepackage{pgfplots, circuitikz}
\pgfplotsset{compat=1.18}

\begin{document}
\section{A graph}
\begin{tikzpicture}
\begin{axis}[width=\linewidth, height=8cm, xlabel={$x$}, ylabel={$y$}, grid=major]
  \addplot[blue, thick, domain=-6:6, samples=200] {sin(deg(x)) * exp(-x*x/12)};
\end{axis}
\end{tikzpicture}

\section{A surface}
\begin{tikzpicture}
\begin{axis}[width=\linewidth, height=8cm]
  \addplot3[surf, domain=-2:2, samples=30] {exp(-x^2-y^2)};
\end{axis}
\end{tikzpicture}

\section{A circuit}
\begin{circuitikz}
  \draw (0,0) to[battery1, l=\SI{9}{\volt}] (0,3) to[R, l=$R_1$] (4,3) to[C, l=$C$] (4,0) -- (0,0);
\end{circuitikz}
\end{document}
` } },
]
