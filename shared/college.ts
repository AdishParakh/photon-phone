// Documents for applying to college, and for the first year once you're there.
export interface More { id: string; name: string; group: string; about: string; words?: number; least?: number; characters?: number; rules: string[]; options?: [label: string, list: [id: string, name: string][]]; takes?: boolean; make: (name: string, option?: string) => Record<string, string> }
const r = String.raw
export const safe = (s: string) => s.replace(/([&%$#_{}])/g, '\\$1')
export const HINT = r`\newcommand{\hint}[1]{{\color{gray}\itshape #1}}`
const essay = (id: string, title: string, about: string, hint: string, first = '') => `% !Photon template = ${id}
\\documentclass[a4paper, 12pt]{article}
\\usepackage[T1]{fontenc}
\\usepackage[margin=2.54cm]{geometry}
\\usepackage{tgpagella, setspace, xcolor}
${HINT}
\\onehalfspacing
\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{0.7em}
\\pagestyle{empty}
%TC:macro \\hint [ignore]

\\begin{document}
%TC:ignore
\\textbf{${title}}\\\\
{\\small ${about}}
%TC:endignore

${first}\\hint{${hint}}

\\end{document}
`
const base = (id: string, opts: string, extra: string) => `% !Photon template = ${id}
\\documentclass[a4paper, ${opts}]{article}
\\usepackage[T1]{fontenc}
\\usepackage[margin=2.54cm]{geometry}
\\usepackage{microtype}
${extra}
${HINT}
%TC:macro \\hint [ignore]
`
export const BIB = r`@book{example2020,
  author    = {Lastname, Firstname},
  title     = {Replace This With a Real Source},
  publisher = {Publisher},
  year      = {2020}
}
`
const PIQ = ['Leadership', 'Creativity', 'Talent or skill', 'A subject that inspires you']

export const COLLEGE: More[] = [
  { id: 'cv', name: 'CV or résumé', group: 'Applying', about: 'One page, easy for people and hiring software to read', rules: ['Keep it to one page.', 'Start each point with what you did, then what came of it. Use numbers where you have them.', 'Leave out your photo, age and full address unless you’re asked for them.'], make: () => ({ 'main.tex': r`% !Photon template = cv
\documentclass[a4paper, 11pt]{article}
\usepackage[T1]{fontenc}
\usepackage[top=1.6cm, bottom=1.5cm, left=1.9cm, right=1.9cm]{geometry}
\usepackage{tgheros, microtype, xcolor, titlesec, enumitem}
\renewcommand{\familydefault}{\sfdefault}
\usepackage[hidelinks]{hyperref}
\input{glyphtounicode}\pdfgentounicode=1 % lets hiring software read the text
\pagestyle{empty}
\setlength{\parindent}{0pt}
\titleformat{\section}{\large\bfseries}{}{0pt}{}[\vspace{-0.6em}\rule{\textwidth}{0.5pt}]
\titlespacing{\section}{0pt}{0.9em}{0.4em}
\setlist[itemize]{leftmargin=1.2em, itemsep=0.1em, topsep=0.15em}
% \entry{what}{when}{where}{place}
\newcommand{\entry}[4]{\textbf{#1}\hfill #2\par #3\hfill {\color{gray}#4}\par}

\begin{document}
{\LARGE\bfseries Your Name}\par\vspace{0.3em}
\href{mailto:you@example.com}{you@example.com} \quad City, Country \quad \href{https://example.com}{example.com}

\section{Education}
\entry{School diploma or degree}{2025 to 2027}{School name}{City}
\begin{itemize}
  \item Main subjects, and your grades so far.
  \item A project you're proud of: one line on what you found.
\end{itemize}

\section{Projects and research}
\entry{Project name}{2026}{What it is, in a few words}{Link}
\begin{itemize}
  \item What you built or found, and how you did it.
  \item What came of it: a result, a number, or who uses it.
\end{itemize}

\section{Experience}
\entry{Your role}{Jun to Aug 2026}{Organisation}{City}
\begin{itemize}
  \item What you did and what changed because of it.
\end{itemize}

\section{Activities and awards}
\entry{Club, team or award}{2024 to 2027}{Your part in it}{}

\section{Skills}
\textbf{Technical:} Python, \LaTeX, data analysis\par
\textbf{Languages:} English, and how well you speak any others
\end{document}
` }) },
  { id: 'letter', name: 'Cover letter', group: 'Applying', about: 'For internships, research places and scholarships', words: 400, rules: ['Keep it to one page.', 'Write to a named person if you can find one.', 'Say why this place, with one detail that shows you looked.'], make: () => ({ 'main.tex': base('letter', '11pt', '\\usepackage{tgpagella, xcolor}\n\\usepackage[hidelinks]{hyperref}\n\\setlength{\\parindent}{0pt}\n\\setlength{\\parskip}{0.8em}\n\\pagestyle{empty}') + r`
\begin{document}
%TC:ignore
\textbf{Your Name}\\
you@example.com\\
City, Country

\today

Name of the person\\
Organisation
%TC:endignore

Dear \ldots,

\hint{Say what you're applying for, and the one thing about you that fits it best.}

\hint{Give your strongest piece of evidence: something you did, how, and what came of it.}

\hint{Say why this place in particular, and what you hope to do there.}

Yours sincerely,

Your Name
\end{document}
` }) },
  { id: 'common-app', name: 'Common App essay', group: 'Applying', about: '250 to 650 words', words: 650, least: 250, rules: ['The box in the Common App takes 250 to 650 words.', 'It keeps very little formatting. Use More, Copy as plain text, then paste.', 'Check the prompts for your year on the Common App’s own site.'], make: () => ({ 'main.tex': essay('common-app', 'Personal essay', 'Prompt: paste the prompt you chose here.', 'Start in the middle of something that happened. Readers see hundreds of these, so be specific.') }) },
  { id: 'uc-piq', name: 'University of California questions', group: 'Applying', about: 'Four answers, 350 words each', words: 350, rules: ['Answer four of the eight questions, with at most 350 words each.', 'Every question counts the same, so pick the four that show different sides of you.', 'Write plainly. These are read more like interview answers than essays.'], make: () => Object.fromEntries(PIQ.map((p, i) => [`answer-${i + 1}.tex`, essay('uc-piq', `Answer ${i + 1}: ${p}`, 'Paste the exact question here, or change to a different one of the eight.', 'Answer the question in your first two sentences. Then show it with what you did.')])) },
  { id: 'ucas', name: 'UCAS personal statement', group: 'Applying', about: 'Three questions, 4,000 characters in all', characters: 4000, rules: ['Three separate answers share 4,000 characters, spaces included. Each needs at least 350.', 'The questions themselves don’t count.', 'Use More, Copy as plain text, then paste each answer into its box.'], make: () => ({ 'main.tex': r`% !Photon template = ucas
\documentclass[a4paper, 12pt]{article}
\usepackage[T1]{fontenc}
\usepackage[margin=2.54cm]{geometry}
\usepackage{tgpagella, setspace, xcolor}
` + HINT + r`
\onehalfspacing
\setlength{\parindent}{0pt}
\setlength{\parskip}{0.7em}
\pagestyle{empty}
%TC:macro \hint [ignore]

\begin{document}
%TC:ignore
\textbf{1. Why do you want to study this course or subject?}
%TC:endignore

\hint{What pulled you in, and what you've done about it since. Your extended essay can go here.}

%TC:ignore
\textbf{2. How have your qualifications and studies helped you to prepare?}
%TC:endignore

\hint{Pick topics and skills from your subjects that the course will use.}

%TC:ignore
\textbf{3. What else have you done to prepare outside education, and why is it useful?}
%TC:endignore

\hint{Work, projects, CAS, or things at home. Say what each one taught you.}

\end{document}
` }) },
  { id: 'problem-set', name: 'Problem set', group: 'At college', about: 'Numbered problems with worked solutions', rules: ['Restate each problem briefly, so the solution makes sense by itself.', 'Name the people you worked with, if your course asks for it.'], make: (n) => ({ 'main.tex': base('problem-set', '11pt', '\\usepackage{amsmath, amssymb, amsthm, mathtools, xcolor, enumitem, graphicx, booktabs, fancyhdr}') + r`
\newcommand{\course}{Course 101}
\newcommand{\me}{Your Name}
\newcommand{\due}{\today}
\pagestyle{fancy}\fancyhf{}\lhead{\course}\rhead{\me}\cfoot{\thepage}
\setlength{\headheight}{14pt}
\newcounter{problem}
\newenvironment{problem}[1][]{\refstepcounter{problem}\par\medskip\noindent\textbf{Problem \theproblem\ifx\relax#1\relax\else\ (#1)\fi.}\ \itshape}{\par}
\newenvironment{solution}{\par\smallskip\noindent\textbf{Solution.}\ }{\hfill$\blacksquare$\par\bigskip}
\newcommand{\R}{\mathbb{R}}
\newcommand{\dd}{\mathop{}\!\mathrm{d}}

\begin{document}
\begin{center}{\Large\bfseries ` + safe(n) + r`}\\[0.3em] \me \quad \due\end{center}

\begin{problem}
Show that $\int_0^1 x^2 \dd x = \tfrac{1}{3}$.
\end{problem}
\begin{solution}
By the fundamental theorem of calculus,
\begin{align*}
  \int_0^1 x^2 \dd x &= \left[\tfrac{1}{3}x^3\right]_0^1 \\
                     &= \tfrac{1}{3}.
\end{align*}
\end{solution}

\begin{problem}[optional title]
Write the next problem here.
\end{problem}
\begin{solution}
\hint{And its solution here.}
\end{solution}
\end{document}
` }) },
  { id: 'notes', name: 'Lecture notes', group: 'At college', about: 'Definitions, theorems and examples in coloured boxes', rules: ['Start a new heading for each lecture, with its date.', 'Give important results a label, so you can use Refer to later.'], make: (n) => ({ 'main.tex': base('notes', '11pt', '\\usepackage{amsmath, amssymb, mathtools, graphicx, booktabs, xcolor}\n\\usepackage[most]{tcolorbox}\n\\usepackage[hidelinks]{hyperref}') + r`
\newtcbtheorem[number within=section]{definition}{Definition}{breakable, colback=blue!4, colframe=blue!45!black, fonttitle=\bfseries, sharp corners}{def}
\newtcbtheorem[use counter from=definition]{theorem}{Theorem}{breakable, colback=green!4, colframe=green!35!black, fonttitle=\bfseries, sharp corners}{thm}
\newtcolorbox{example}{breakable, colback=gray!6, colframe=gray!60, title=Example, fonttitle=\bfseries, sharp corners}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0.6em}

\title{` + safe(n) + r`}
\author{Your Name}
\date{Autumn term}

\begin{document}
\maketitle
\tableofcontents

\section{Lecture 1: Limits}
\begin{definition}{Limit}{limit}
  $\lim_{x \to a} f(x) = L$ if for every $\varepsilon > 0$ there is a $\delta > 0$ such that $0 < |x - a| < \delta$ implies $|f(x) - L| < \varepsilon$.
\end{definition}

\begin{theorem}{Sum of limits}{sum}
  If both limits exist, then $\lim (f + g) = \lim f + \lim g$.
\end{theorem}

\begin{example}
  By Theorem~\ref{thm:sum}, $\lim_{x \to 2} (x^2 + x) = 4 + 2 = 6$.
\end{example}

\hint{Carry on here.}
\end{document}
` }) },
  { id: 'lab-report', name: 'Lab report', group: 'At college', about: 'Abstract to references, with units done properly', rules: ['Write the abstract last: what you did, what you found, and how sure you are.', 'Give every measured value a unit and an uncertainty.', 'Compare your result with the accepted value, in uncertainties.'], make: (n) => ({ 'main.tex': base('lab-report', '11pt', '\\usepackage{amsmath, amssymb, graphicx, booktabs, siunitx, xcolor, pgfplots}\n\\pgfplotsset{compat=1.18}\n\\sisetup{separate-uncertainty=true}\n\\usepackage[backend=biber, style=numeric-comp, sorting=none]{biblatex}\n\\addbibresource{references.bib}\n\\usepackage[hidelinks]{hyperref}') + r`
\title{` + safe(n) + r`}
\author{Your Name \\ \small Lab partner: \ldots}
\date{\today}

\begin{document}
\maketitle
\begin{abstract}
  \hint{Three or four sentences: the question, the method, the result with its uncertainty, and what it means.}
\end{abstract}

\section{Introduction}
\hint{The physics, chemistry or biology a reader needs, and what you expected to find.}

\section{Method}
\hint{What you did, in enough detail for someone to repeat it.}

\section{Results}
Write values like \qty{9.79(4)}{\metre\per\second\squared}, and the units take care of themselves.

\begin{table}[htbp]
  \centering
  \caption{Period of the pendulum at each length}
  \label{tab:data}
  \begin{tabular}{S[table-format=1.2] S[table-format=1.2(1)]}
    \toprule
    {Length (\unit{\metre})} & {Period (\unit{\second})} \\
    \midrule
    0.20 & 0.90(1) \\
    0.40 & 1.27(1) \\
    \bottomrule
  \end{tabular}
\end{table}

\section{Discussion}
\hint{What Table~\ref{tab:data} shows, how it compares with the accepted value~\cite{example2020}, and the largest sources of error.}

\section{Conclusion}
\hint{Answer the question from the introduction.}

\printbibliography
\end{document}
`, 'references.bib': BIB }) },
  { id: 'paper', name: 'Research paper', group: 'At college', about: 'Two columns, abstract and references', rules: ['Check the journal’s own template before you submit.', 'Every claim that isn’t yours needs a source.'], make: (n) => ({ 'main.tex': `% !Photon template = paper
\\documentclass[a4paper, 10pt, twocolumn]{article}
\\usepackage[T1]{fontenc}
\\usepackage[margin=1.9cm, columnsep=0.7cm]{geometry}
\\usepackage{tgtermes, microtype, amsmath, amssymb, graphicx, booktabs, siunitx, xcolor}
\\usepackage[backend=biber, style=numeric-comp, sorting=none]{biblatex}
\\addbibresource{references.bib}
\\usepackage[hidelinks]{hyperref}
${HINT}
%TC:macro \\hint [ignore]

` + r`\title{` + safe(n) + r`}
\author{Your Name\\ \small Your institution \and Co-author\\ \small Their institution}
\date{}

\begin{document}
\maketitle
\begin{abstract}
  \hint{The problem, what you did, the main result with a number, and why it matters.}
\end{abstract}

\section{Introduction}
\hint{What is known~\cite{example2020}, what isn't, and what this paper adds.}

\section{Methods}
\hint{Data, tools and steps.}

\section{Results}
\hint{What you found, one figure or table at a time.}

\section{Discussion}
\hint{What it means, how sure you are, and what it can't tell you.}

\section{Conclusion}
\hint{The one thing a reader should remember.}

\printbibliography
\end{document}
`, 'references.bib': BIB }) },
  { id: 'slides', name: 'Slides', group: 'At college', about: 'A widescreen talk, saved as a PDF', rules: ['One idea on each slide, said in its title.', 'Plan on about a minute a slide.'], make: (n) => ({ 'main.tex': r`% !Photon template = slides
\documentclass[aspectratio=169, 11pt]{beamer}
\usepackage[T1]{fontenc}
\usepackage{tgheros, amsmath, graphicx, booktabs}
\usetheme{default}
\definecolor{ink}{HTML}{17303C}
\definecolor{accent}{HTML}{2F6C8C}
\setbeamercolor{normal text}{fg=ink}
\setbeamercolor{structure}{fg=accent}
\setbeamercolor{frametitle}{fg=ink}
\setbeamerfont{frametitle}{size=\Large, series=\bfseries}
\setbeamerfont{title}{size=\huge, series=\bfseries}
\setbeamertemplate{navigation symbols}{}
\setbeamertemplate{footline}{\hfill\usebeamercolor[fg]{structure}\small\insertframenumber\hspace{1em}\vspace{0.8em}}
\setbeamertemplate{itemize item}{\small\textbullet}

\title{` + safe(n) + r`}
\author{Your Name}
\date{\today}

\begin{document}
\begin{frame}[plain]
  \titlepage
\end{frame}

\begin{frame}{The title says the point of the slide}
  \begin{itemize}
    \item A few short lines, not paragraphs
    \item<2-> This one appears on the next click
  \end{itemize}
\end{frame}

\begin{frame}{Words on one side, a picture on the other}
  \begin{columns}
    \begin{column}{0.48\textwidth}
      What the audience should notice in the picture.
    \end{column}
    \begin{column}{0.48\textwidth}
      \centering\rule{0.9\textwidth}{0.5\textwidth} % swap for \includegraphics
    \end{column}
  \end{columns}
\end{frame}

\begin{frame}{One equation, with room around it}
  \[ E = mc^2 \]
\end{frame}
\end{document}
` }) },
]
