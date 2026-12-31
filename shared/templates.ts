// Every template that isn't IB coursework: everyday documents, study, journals and applications.
// Journal templates use each publisher's own class from TeX Live, so the layout is theirs and not a copy.
import { BIB, COLLEGE, HINT, safe, type More } from './college.ts'
const r = String.raw
const TC = '%TC:macro \\hint [ignore]\n'
const head = (id: string, cls: string, extra: string) => `% !Photon template = ${id}\n${cls}\n${extra}`
const page = (id: string, extra = '', cls = '\\documentclass[a4paper, 11pt]{article}') => head(id, cls, r`\usepackage[T1]{fontenc}
\usepackage[margin=2.5cm]{geometry}
\usepackage{microtype, graphicx, booktabs, xcolor, enumitem}
` + extra + HINT + '\n' + TC)
const LINK = '\\usepackage[hidelinks]{hyperref}\n', PAR = '\\setlength{\\parindent}{0pt}\n\\setlength{\\parskip}{0.6em}\n'
const main = (f: (n: string, o: string) => string, more: Record<string, string> = {}) => (n: string, o = '') => ({ 'main.tex': f(safe(n), o), ...more })

// ---------- everyday ----------
const GENERAL: More[] = [
  { id: 'report', name: 'Report', group: 'Documents', takes: true, about: 'Title, contents, numbered sections and a summary', rules: ['Put the answer in the summary. Many people read only that.', 'Give every figure and table a caption, and mention it in the text.'],
    options: ['Length', [['short', 'Short, with sections'], ['long', 'Long, with chapters']]],
    make: main((n, o) => { const long = o === 'long', S = long ? 'chapter' : 'section'; return page('report', r`\usepackage{amsmath}
\usepackage[backend=biber, style=numeric-comp, sorting=none]{biblatex}
\addbibresource{references.bib}
` + LINK, `\\documentclass[a4paper, 11pt]{${long ? 'report' : 'article'}}`) + r`
\title{` + n + r`}
\author{Your Name\\ \small Organisation}
\date{\today}

\begin{document}
\maketitle
\begin{abstract}
  \hint{The question, what you found and what should happen next, in one paragraph.}
\end{abstract}
\tableofcontents
${long ? '' : '\\newpage\n'}
\${S}{Introduction}
\hint{Why this report exists, who it is for, and what it does and doesn't cover.}

\${S}{Background}
\hint{What a reader needs to know first, with sources~\cite{example2020}.}

\${S}{Findings}
\hint{One heading for each finding. Say what it is, then show the evidence.}

\${S}{Recommendations}
\begin{enumerate}
  \item \hint{What to do, who should do it, and by when.}
\end{enumerate}

\${S}{Conclusion}
\hint{What it all adds up to.}

\printbibliography
\end{document}
`.replaceAll('\\${S}', `\\${S}`) }, { 'references.bib': BIB }) },
  { id: 'formal-letter', name: 'Letter', group: 'Documents', about: 'A formal letter with addresses, date and subject', rules: ['Say why you are writing in the first sentence.', 'End with what you would like to happen, and by when.'],
    make: main(() => page('formal-letter', LINK + PAR) + r`\pagestyle{empty}

\begin{document}
\begin{flushright}
Your Name\\
Street and number\\
Town, postcode\\
\href{mailto:you@example.com}{you@example.com}
\end{flushright}

\today

Recipient's name\\
Their organisation\\
Their address

\vspace{1em}
Dear \ldots,

\textbf{Subject of the letter}

\hint{Why you are writing.}

\hint{The details they need, one point to a paragraph.}

\hint{What you would like them to do, and by when.}

Yours sincerely,

\vspace{3em}
Your Name
\end{document}
`) },
  { id: 'proposal', name: 'Project proposal', group: 'Documents', takes: true, about: 'Goal, plan, timeline and budget', rules: ['Lead with the problem and the result, not the method.', 'Check that the budget adds up and that every cost appears in the plan.'],
    make: main((n) => page('proposal', LINK + PAR) + r`
\title{` + n + r`}
\author{Your Name}
\date{\today}

\begin{document}
\maketitle

\section{Summary}
\hint{The problem, what you propose, what it costs and what they get. Half a page at most.}

\section{The problem}
\hint{Who has it, how big it is, and how you know.}

\section{What we will do}
\begin{enumerate}
  \item \hint{The first piece of work and what it produces.}
  \item \hint{The second.}
\end{enumerate}

\section{Timeline}
\begin{tabular}{lll}
  \toprule
  Stage & Finished by & Result \\
  \midrule
  Research & 1 March & Short report \\
  Build & 1 May & Working version \\
  Test & 1 June & Final version \\
  \bottomrule
\end{tabular}

\section{Budget}
\begin{tabular}{lr}
  \toprule
  Item & Cost \\
  \midrule
  Materials & 200 \\
  Travel & 150 \\
  \midrule
  Total & 350 \\
  \bottomrule
\end{tabular}

\section{Risks}
\hint{What could go wrong, and what you would do about it.}

\end{document}
`) },
  { id: 'minutes', name: 'Meeting notes', group: 'Documents', about: 'Who came, what was decided, who does what', rules: ['Write down decisions and actions, not everything that was said.', 'Give every action one person and one date.'],
    make: main((n) => page('minutes', LINK + PAR) + r`\pagestyle{plain}

\begin{document}
{\Large\bfseries ` + n + r`}

\begin{tabular}{@{}ll}
  \textbf{Date} & \today \\
  \textbf{Place} & \ldots \\
  \textbf{Present} & \ldots \\
  \textbf{Apologies} & \ldots \\
\end{tabular}

\section*{1. First item}
\hint{A line or two on what was discussed.}

\textbf{Decided:} \ldots

\section*{2. Second item}
\hint{And so on.}

\section*{Actions}
\begin{tabular}{lll}
  \toprule
  What & Who & By when \\
  \midrule
  \ldots & \ldots & \ldots \\
  \ldots & \ldots & \ldots \\
  \bottomrule
\end{tabular}

\textbf{Next meeting:} \ldots
\end{document}
`) },
  { id: 'manual', name: 'Guide or manual', group: 'Documents', takes: true, about: 'Steps, warnings and code or commands', rules: ['Write each step as one action, starting with a verb.', 'Try the steps on someone who hasn’t done it before.'],
    make: main((n) => page('manual', r`\usepackage{listings, tcolorbox}
\lstset{basicstyle=\ttfamily\small, columns=fullflexible, keepspaces=true, frame=single, breaklines=true}
\newtcolorbox{tip}{colback=teal!6, colframe=teal!60!black, title=Tip}
\newtcolorbox{careful}{colback=orange!8, colframe=orange!80!black, title=Careful}
` + LINK + PAR) + r`
\title{` + n + r`}
\author{Your Name}
\date{Version 1.0, \today}

\begin{document}
\maketitle
\tableofcontents

\section{Before you start}
\begin{itemize}
  \item \hint{What the reader needs to have.}
  \item \hint{What they need to know.}
\end{itemize}

\section{Getting started}
\begin{enumerate}
  \item \hint{Do this.}
  \item \hint{Then this. Say what they should see.}
\end{enumerate}

\begin{lstlisting}
a command or some code
\end{lstlisting}

\begin{tip}
  \hint{Something that saves time.}
\end{tip}

\begin{careful}
  \hint{Something that is hard to undo.}
\end{careful}

\section{If something goes wrong}
\begin{description}
  \item[What they see] \hint{What to do about it.}
\end{description}

\end{document}
`) },
  { id: 'invoice', name: 'Invoice', group: 'Documents', about: 'Adds up the lines and the tax for you', rules: ['Check what your country requires on an invoice, such as a tax number.', 'Give every invoice its own number.'],
    make: main(() => page('invoice', LINK + PAR + r`\usepackage{array}
\pagestyle{empty}
% \line{what}{how many}{price of one}. The total adds itself up. Keep it under 16,000.
\newcommand{\currency}{\$}
\newcommand{\taxrate}{0} % per cent
\newdimen\total \newdimen\amount
\makeatletter
\newcommand{\asnumber}[1]{\expandafter\two@places\the\dimexpr#1+0.005pt\relax\@nil}
\def\two@places#1.#2#3\@nil{#1.#2\two@next#3xx\@nil}
\def\two@next#1#2\@nil{\ifnum9<1\noexpand#1 #1\else0\fi}
\makeatother
\newcommand{\invoiceline}[3]{\global\amount=\dimexpr#3pt*#2\relax \global\advance\total by \amount #1 & #2 & \currency#3 & \currency\asnumber{\amount} \\}
`) + r`
\begin{document}
{\Huge\bfseries Invoice}\hfill
\begin{tabular}[t]{@{}r@{}}
Your name or business\\
Your address\\
\href{mailto:you@example.com}{you@example.com}
\end{tabular}

\vspace{2em}
\begin{tabular}{@{}ll}
  \textbf{To} & Customer's name, address \\
  \textbf{Invoice number} & 001 \\
  \textbf{Date} & \today \\
  \textbf{Pay by} & \ldots \\
\end{tabular}

\vspace{2em}
\begin{tabular}{@{}p{0.5\textwidth}rrr@{}}
  \toprule
  Description & Quantity & Price & Amount \\
  \midrule
  \invoiceline{First thing you did}{2}{50.00}
  \invoiceline{Second thing you did}{1}{120.00}
  \midrule
  & & Subtotal & \currency\asnumber{\total} \\
  & & Tax (\taxrate\%) & \currency\asnumber{\dimexpr\total*\taxrate/100\relax} \\
  & & \textbf{Total} & \textbf{\currency\asnumber{\dimexpr\total+\total*\taxrate/100\relax}} \\
  \bottomrule
\end{tabular}

\vspace{2em}
\textbf{How to pay}\\
\hint{Your payment details.}
\end{document}
`) },
  { id: 'book', name: 'Book', group: 'Longer and creative', about: 'One file for each chapter', rules: ['Each chapter is its own file, in the chapters folder. To add one, make the file and add a line for it in main.tex.'],
    make: main((n) => head('book', '\\documentclass[a5paper, 11pt, openany]{book}', r`\usepackage[T1]{fontenc}
\usepackage[inner=2cm, outer=1.7cm, top=2cm, bottom=2.2cm]{geometry}
\usepackage{tgpagella, microtype, graphicx, xcolor}
` + LINK + HINT + '\n' + TC) + r`
\title{` + n + r`}
\author{Your Name}
\date{}

\begin{document}
\frontmatter
\maketitle
\tableofcontents

\mainmatter
\include{chapters/one}
\include{chapters/two}

\backmatter
\chapter{Acknowledgements}
\hint{Thank the people who helped.}
\end{document}
`, { 'chapters/one.tex': '\\chapter{The first chapter}\n\\hint{Start writing here.}\n', 'chapters/two.tex': '\\chapter{The second chapter}\n\\hint{And carry on here.}\n' }) },
  { id: 'newsletter', name: 'Newsletter', group: 'Longer and creative', about: 'A banner, columns and short stories', rules: ['Put the most useful story first.', 'Keep each story to a few short paragraphs.'],
    make: main((n) => page('newsletter', r`\usepackage{tgheros, multicol, titlesec}
\renewcommand{\familydefault}{\sfdefault}
\definecolor{main}{HTML}{1F5F7A}
\titleformat{\section}{\Large\bfseries\color{main}}{}{0pt}{}
` + LINK + PAR) + r`\pagestyle{empty}

\begin{document}
\noindent\colorbox{main}{\parbox{\dimexpr\textwidth-2\fboxsep}{\color{white}\vspace{0.8em}\centering{\Huge\bfseries ` + n + r`}\\[0.4em] Issue 1, \today\vspace{0.8em}}}

\begin{multicols}{2}
\section{The main story}
\hint{What happened, who it matters to, and where to find out more.}

\section{Coming up}
\begin{itemize}[leftmargin=*]
  \item \textbf{Date:} \hint{what, where and when}
  \item \textbf{Date:} \hint{the next one}
\end{itemize}

\section{A second story}
\hint{Shorter than the first.}

\section{Get in touch}
\href{mailto:you@example.com}{you@example.com}
\end{multicols}
\end{document}
`) },
  { id: 'recipe', name: 'Recipe', group: 'Longer and creative', about: 'Ingredients beside the method, on one page', rules: ['List the ingredients in the order they’re used.'],
    make: main((n) => page('recipe', '\\usepackage{tgpagella}\n' + PAR) + r`\pagestyle{empty}

\begin{document}
{\Huge\bfseries ` + n + r`}

Serves 4 \quad\textbullet\quad 15 minutes to prepare \quad\textbullet\quad 30 minutes to cook

\vspace{1em}
\begin{minipage}[t]{0.33\textwidth}
  \textbf{\large Ingredients}
  \begin{itemize}[leftmargin=1.2em]
    \item 200 g of something
    \item 2 of something else
    \item A pinch of salt
  \end{itemize}
\end{minipage}\hfill
\begin{minipage}[t]{0.61\textwidth}
  \textbf{\large Method}
  \begin{enumerate}[leftmargin=1.5em]
    \item \hint{The first step.}
    \item \hint{The second step. Say how to tell when it's done.}
    \item \hint{How to serve it.}
  \end{enumerate}
\end{minipage}
\end{document}
`) },
]

// ---------- study and teaching ----------
const STUDY: More[] = [
  { id: 'essay', name: 'Essay', group: 'Writing', takes: true, about: 'MLA, APA, Chicago or numbered references', rules: ['Put your answer to the question in the introduction.', 'Check your course’s own rules for the title page, spacing and word limit.'],
    options: ['Reference style', [['mla', 'MLA'], ['apa', 'APA'], ['notes', 'Chicago, with footnotes'], ['numeric', 'Numbered']]],
    make: main((n, o) => { const c = { apa: 'style=apa', notes: 'style=verbose-ibid', numeric: 'style=numeric-comp, sorting=none' }[o] ?? 'style=mla', cite = { apa: 'parencite', notes: 'autocite', numeric: 'cite' }[o] ?? 'parencite', list = { apa: 'References', notes: 'Bibliography', numeric: 'References' }[o] ?? 'Works cited'
      return page('essay', r`\usepackage{tgtermes, setspace, csquotes}
\usepackage[backend=biber, ` + c + r`]{biblatex}
\addbibresource{references.bib}
` + LINK + '\\doublespacing\n', '\\documentclass[a4paper, 12pt]{article}') + r`
\title{` + n + r`}
\author{Your Name\\ \small Course, teacher}
\date{\today}

\begin{document}
\maketitle

\section{Introduction}
\hint{The question, your answer to it, and how you will show it.}

\section{First point}
\hint{Rename this to the point it makes. Give the evidence~${'\\' + cite}{example2020}, then say what it shows.}

\section{Second point}
\hint{The same again, building on the first.}

\section{Conclusion}
\hint{Your answer, and why it matters.}

\printbibliography[title={` + list + r`}]
\end{document}
` }, { 'references.bib': BIB }) },
  { id: 'literature-review', name: 'Literature review', group: 'Writing', takes: true, about: 'What is known, grouped by theme. Or a list with notes', rules: ['Group sources by what they say, not one after another.', 'Say what is missing, not only what is there.'],
    options: ['Kind', [['review', 'Review, by theme'], ['annotated', 'Annotated bibliography']]],
    make: main((n, o) => page('literature-review', r`\usepackage{setspace, csquotes}
\usepackage[backend=biber, style=apa]{biblatex}
\addbibresource{references.bib}
` + LINK + '\\onehalfspacing\n') + r`
\title{` + n + r`}
\author{Your Name}
\date{\today}

\begin{document}
\maketitle

` + (o === 'annotated' ? r`\section{Scope}
\hint{The question these sources help with, and how you chose them.}

\section{Sources}
\noindent\fullcite{example2020}

\begin{quote}
  \hint{What it argues, how good the evidence is, and how it helps you. Three or four sentences.}
\end{quote}
` : r`\section{Introduction}
\hint{The question, how you searched, and how the review is organised.}

\section{First theme}
\hint{What sources agree on, where they differ, and why~\parencite{example2020}.}

\section{Second theme}
\hint{The next group of sources.}

\section{What is missing}
\hint{The gap, and why it matters.}

\printbibliography
`) + '\\end{document}\n', { 'references.bib': BIB }) },
  { id: 'research-proposal', name: 'Research proposal', group: 'Writing', takes: true, about: 'Question, background, method, timeline', rules: ['Make sure the method can answer the question.', 'Check the length and headings your funder or department asks for.'],
    make: main((n) => page('research-proposal', r`\usepackage{amsmath}
\usepackage[backend=biber, style=authoryear]{biblatex}
\addbibresource{references.bib}
` + LINK) + r`
\title{` + n + r`}
\author{Your Name\\ \small Department, supervisor}
\date{\today}

\begin{document}
\maketitle
\begin{abstract}
  \hint{The question, the method and why it matters, in about 150 words.}
\end{abstract}

\section{Research question}
\hint{One question, and what an answer would look like.}

\section{Background}
\hint{What is known~\parencite{example2020} and what isn't.}

\section{Method}
\hint{Data, tools, steps, and how you will know if it worked.}

\section{Timeline}
\begin{tabular}{ll}
  \toprule
  When & What \\
  \midrule
  Months 1 to 2 & \ldots \\
  Months 3 to 5 & \ldots \\
  \bottomrule
\end{tabular}

\section{Ethics and risks}
\hint{People, data, safety, and what you would do if the plan fails.}

\printbibliography
\end{document}
`, { 'references.bib': BIB }) },
  { id: 'thesis', name: 'Thesis or dissertation', group: 'Writing', about: 'Title page, abstract, and a file for each chapter', rules: ['Check your university’s rules for margins, spacing and the title page first.', 'Each chapter is its own file, in the chapters folder.'],
    make: main((n) => head('thesis', '\\documentclass[a4paper, 12pt, oneside]{report}', r`\usepackage[T1]{fontenc}
\usepackage[margin=2.5cm, left=3.5cm]{geometry}
\usepackage{microtype, setspace, amsmath, amssymb, graphicx, booktabs, siunitx, xcolor, csquotes}
\usepackage[backend=biber, style=numeric-comp, sorting=none]{biblatex}
\addbibresource{references.bib}
` + LINK + HINT + '\n' + TC + '\\onehalfspacing\n') + r`
\begin{document}
\begin{titlepage}
  \centering
  \vspace*{3cm}
  {\huge\bfseries ` + n + r`\par}
  \vspace{2cm}
  {\Large Your Name\par}
  \vfill
  A thesis submitted for the degree of \ldots\par
  Department of \ldots\par
  University of \ldots\par
  \vspace{1cm}
  \today
\end{titlepage}

\pagenumbering{roman}
\chapter*{Abstract}
\hint{The question, the method, the result and what it means, on one page.}

\chapter*{Acknowledgements}
\hint{Thank the people who helped.}

\tableofcontents
\listoffigures
\listoftables

\cleardoublepage
\pagenumbering{arabic}
\include{chapters/introduction}
\include{chapters/background}
\include{chapters/method}
\include{chapters/results}
\include{chapters/conclusion}

\printbibliography[heading=bibintoc]
\end{document}
`, { 'references.bib': BIB, 'chapters/introduction.tex': '\\chapter{Introduction}\\label{ch:intro}\n\\hint{The question, why it matters, and a line on each chapter.}\n', 'chapters/background.tex': '\\chapter{Background}\n\\hint{What is known~\\cite{example2020}, and what isn\'t.}\n', 'chapters/method.tex': '\\chapter{Method}\n\\hint{What you did, in enough detail to repeat it.}\n', 'chapters/results.tex': '\\chapter{Results}\n\\hint{What you found, with figures and uncertainty.}\n', 'chapters/conclusion.tex': '\\chapter{Conclusion}\n\\hint{The answer to the question in Chapter~\\ref{ch:intro}, its limits, and what comes next.}\n' }) },
  { id: 'cheat-sheet', name: 'Revision sheet', group: 'Notes and talks', about: 'Three tight columns on a landscape page', rules: ['Choose what goes in. A sheet with everything on it is hard to use.'],
    make: main((n) => head('cheat-sheet', '\\documentclass[a4paper, 9pt, landscape]{extarticle}', r`\usepackage[T1]{fontenc}
\usepackage[margin=1cm]{geometry}
\usepackage{tgheros, multicol, amsmath, amssymb, xcolor, titlesec, enumitem}
\renewcommand{\familydefault}{\sfdefault}
\setlength{\parindent}{0pt}
\setlist{nosep, leftmargin=1.1em}
\titleformat{\section}{\bfseries\color{teal!70!black}}{}{0pt}{}[\vspace{-0.7em}\rule{\linewidth}{0.4pt}]
\titlespacing{\section}{0pt}{0.5em}{0.1em}
` + HINT + '\n' + TC) + r`\pagestyle{empty}

\begin{document}
{\large\bfseries ` + n + r`}
\begin{multicols*}{3}
\section{Definitions}
\textbf{Term:} \hint{what it means}

\section{Formulas}
\[ x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a} \]

\section{Steps}
\begin{enumerate}
  \item \hint{First}
  \item \hint{Then}
\end{enumerate}

\section{Easy to get wrong}
\begin{itemize}
  \item \hint{A mistake you've made before}
\end{itemize}
\end{multicols*}
\end{document}
`) },
  { id: 'poster', name: 'Research poster', group: 'Notes and talks', about: 'A0, three columns, for a conference or fair', rules: ['Check the size and direction the event asks for.', 'Someone should get the main point from two metres away.', 'Aim for a few hundred words at most.'],
    options: ['Direction', [['portrait', 'Portrait'], ['landscape', 'Landscape']]],
    make: main((n, o) => head('poster', `\\documentclass[25pt, a0paper, ${o === 'landscape' ? 'landscape' : 'portrait'}]{tikzposter}`, r`\usepackage[T1]{fontenc}
\usepackage{amsmath, graphicx, booktabs}
\usetheme{Simple}
` + HINT + '\n' + TC) + r`\tikzposterlatexaffectionproofoff

\title{` + n + r`}
\author{Your Name}
\institute{Your institution}

\begin{document}
\maketitle
\begin{columns}
  \column{0.33}
  \block{The question}{\hint{Why this matters, in two or three sentences.}}
  \block{What we did}{\begin{itemize}
    \item \hint{Data or materials}
    \item \hint{Steps}
  \end{itemize}}
  \column{0.34}
  \block{What we found}{\hint{Your best figure goes here, as large as it fits.}

    \vspace{2cm}\centering\rule{0.8\linewidth}{0.45\linewidth} % swap for \includegraphics
  }
  \column{0.33}
  \block{What it means}{\hint{The one thing to remember.}}
  \block{Limits and next steps}{\hint{What it can't tell you, and what comes next.}}
  \block{References and contact}{you@example.com}
\end{columns}
\end{document}
`) },
  { id: 'exam', name: 'Test or worksheet', group: 'Teaching', about: 'Questions with marks, and answers you can switch on', rules: ['Add the word answers to the first line, beside addpoints, to print the solutions.', 'Marks add themselves up.'],
    make: main((n) => head('exam', '\\documentclass[a4paper, 11pt, addpoints]{exam}', r`\usepackage[T1]{fontenc}
\usepackage[margin=2.5cm]{geometry}
\usepackage{amsmath, graphicx, booktabs}
\pointpoints{mark}{marks}
`) + r`
\begin{document}
\begin{center}
  {\Large\bfseries ` + n + r`}\\[0.5em]
  Name: \underline{\hspace{6cm}} \quad Total: \numpoints{} marks
\end{center}

\begin{questions}
\question[2] What is $2 + 2$? Show how you know.
\begin{solutionorlines}[2cm]
  $2 + 2 = 4$
\end{solutionorlines}

\question This question has parts.
\begin{parts}
  \part[3] Explain the first idea.
  \begin{solutionorlines}[3cm]
    The answer.
  \end{solutionorlines}
  \part[1] Choose one.
  \begin{choices}
    \choice Wrong
    \CorrectChoice Right
    \choice Also wrong
  \end{choices}
\end{parts}
\end{questions}
\end{document}
`) },
  { id: 'course-plan', name: 'Course or lesson plan', group: 'Teaching', about: 'A syllabus with a week-by-week table, or one lesson', rules: ['Say what students will be able to do, not only what you’ll cover.'],
    options: ['Kind', [['course', 'Whole course'], ['lesson', 'One lesson']]],
    make: main((n, o) => page('course-plan', '\\usepackage{tabularx}\n' + LINK + PAR) + r`
\begin{document}
{\LARGE\bfseries ` + n + r`}

` + (o === 'lesson' ? r`\begin{tabular}{@{}ll}
  \textbf{Class} & \ldots \\
  \textbf{Length} & 60 minutes \\
\end{tabular}

\section*{By the end, students can}
\begin{itemize}
  \item \hint{explain, solve, compare, build\ldots}
\end{itemize}

\section*{Materials}
\hint{What to bring or print.}

\section*{Plan}
\begin{tabularx}{\textwidth}{lXX}
  \toprule
  Minutes & Teacher & Students \\
  \midrule
  0 to 10 & \ldots & \ldots \\
  10 to 40 & \ldots & \ldots \\
  40 to 60 & \ldots & \ldots \\
  \bottomrule
\end{tabularx}

\section*{How I'll know it worked}
\hint{A question, a task or an exit card.}
` : r`Teacher's name \quad \href{mailto:you@example.com}{you@example.com} \quad Room and times

\section{What this course is about}
\hint{A short paragraph.}

\section{By the end, you can}
\begin{itemize}
  \item \hint{explain, solve, compare, build\ldots}
\end{itemize}

\section{Week by week}
\begin{tabularx}{\textwidth}{lXX}
  \toprule
  Week & Topic & Reading or work due \\
  \midrule
  1 & \ldots & \ldots \\
  2 & \ldots & \ldots \\
  3 & \ldots & \ldots \\
  \bottomrule
\end{tabularx}

\section{How you're marked}
\begin{tabular}{lr}
  \toprule
  Homework & 40\% \\
  Project & 30\% \\
  Final exam & 30\% \\
  \bottomrule
\end{tabular}

\section{Rules}
\hint{Late work, working together, and where to get help.}
`) + '\\end{document}\n') },
]

// ---------- journals ----------
const GUIDE = 'Journals change their rules, so read the current author guide before you submit.'
const ABS = '\\hint{The problem, what you did, the main result with a number, and why it matters.}'
/** The parts most papers share. */
const imrad = (cite = '\\cite{example2020}', S = 'section') => r`\section{Introduction}\label{sec:intro}
\hint{What is known~CITE, what isn't, and what this paper adds.}

\section{Methods}
\hint{Data, tools and steps, in enough detail to repeat.}
\begin{equation}
  y = mx + c
  \label{eq:line}
\end{equation}

\section{Results}
\hint{What you found, one figure or table at a time. Table~\ref{tab:one} shows the usual form.}
\begin{table}[ht]
  \centering
  \caption{What the table shows}
  \label{tab:one}
  \begin{tabular}{lcc}
    \hline
    Sample & Value & Uncertainty \\
    \hline
    A & 1.0 & 0.1 \\
    B & 2.0 & 0.1 \\
    \hline
  \end{tabular}
\end{table}

\section{Discussion}
\hint{What it means, how sure you are, and what it can't tell you.}

\section{Conclusion}
\hint{The one thing a reader should remember.}
`.replace('CITE', cite).replaceAll('\\section', `\\${S}`)
const REFS = { 'references.bib': `@article{example2020,
  author  = {Lastname, Firstname and Other, Person},
  title   = {Replace This With a Real Article},
  journal = {Journal Name},
  year    = {2020},
  volume  = {1},
  pages   = {1--10}
}
` }
const journal = (id: string, name: string, group: string, about: string, rules: string[], f: (n: string, o: string) => string, options?: More['options']): More => ({ id, name, group, about, rules: [...rules, GUIDE], options, make: main((n, o) => `% !Photon template = ${id}\n${f(n, o)}`, REFS) })
const X = '\\usepackage{xcolor}\n' + HINT + '\n' + TC
const JOURNALS: More[] = [
  { ...journal('manuscript', 'Plain manuscript', 'Any journal', 'Double spaced, with line numbers for reviewers', ['Use this when a journal takes any layout for the first submission.'], (n) => r`\documentclass[a4paper, 12pt]{article}
\usepackage[T1]{fontenc}
\usepackage[margin=2.5cm]{geometry}
\usepackage{microtype, amsmath, amssymb, graphicx, setspace, lineno, authblk}
\usepackage[numbers, sort&compress]{natbib}
` + LINK + X + r`\doublespacing
\linenumbers

\title{` + n + r`}
\author[1]{First Author}
\author[1,2]{Second Author}
\affil[1]{Department, University, City, Country}
\affil[2]{Another institution}
\date{}

\begin{document}
\maketitle
\begin{abstract}
  ` + ABS + r`
\end{abstract}

` + imrad('\\citep{example2020}').replace('shows}', 'shows}\\smallskip') + r`
\section*{Data availability}
\hint{Where readers can get the data and code.}

\section*{Author contributions}
\hint{Who did what.}

\bibliographystyle{unsrtnat}
\bibliography{references}
\end{document}
`), takes: true },
  journal('ieee', 'IEEE', 'Engineering and computing', 'Conference papers, journals and transactions', ['For a conference, leave out page numbers.', 'References are numbered in the order they appear.'], (n, o) => `\\documentclass[${o === 'journal' ? 'journal' : 'conference'}]{IEEEtran}
` + r`\usepackage[T1]{fontenc}
\usepackage{cite, amsmath, amssymb, graphicx}
` + X + r`
\title{` + n + `}\n` + (o === 'journal' ? r`\author{First~Author,~\IEEEmembership{Member,~IEEE,} and Second~Author%
\thanks{The authors are with the Department, University, City, Country (e-mail: you@example.com).}}
` : r`\author{\IEEEauthorblockN{First Author}
\IEEEauthorblockA{Department, University\\ City, Country\\ you@example.com}
\and
\IEEEauthorblockN{Second Author}
\IEEEauthorblockA{Department, University\\ City, Country\\ them@example.com}}
`) + r`
\begin{document}
\maketitle
\begin{abstract}
  ` + ABS + r`
\end{abstract}
\begin{IEEEkeywords}
one, two, three
\end{IEEEkeywords}

` + imrad() + r`
\bibliographystyle{IEEEtran}
\bibliography{references}
\end{document}
`, ['Kind', [['conference', 'Conference'], ['journal', 'Journal or transactions']]]),
  journal('acm', 'ACM', 'Engineering and computing', 'Conference proceedings and journals', ['nonacm hides the ACM copyright block while you write. Take it out when ACM sends you the rights text.', 'ACM asks for CCS concepts, which you pick on its website.'], (n, o) => `\\documentclass[${o === 'journal' ? 'acmsmall' : 'sigconf'}, nonacm]{acmart}
` + HINT + '\n' + TC + r`
\title{` + n + r`}
\author{First Author}
\email{you@example.com}
\affiliation{%
  \institution{University}
  \city{City}
  \country{Country}}
\author{Second Author}
\affiliation{%
  \institution{University}
  \city{City}
  \country{Country}}

\begin{document}
\begin{abstract}
  ` + ABS + r`
\end{abstract}
\keywords{one, two, three}
\maketitle

` + imrad() + r`
\bibliographystyle{ACM-Reference-Format}
\bibliography{references}
\end{document}
`, ['Kind', [['conference', 'Conference'], ['journal', 'Journal']]]),
  journal('lncs', 'Springer LNCS', 'Engineering and computing', 'Computer science proceedings', ['The abstract is usually 150 to 250 words.', 'Don’t change the margins or fonts.'], (n) => r`\documentclass[runningheads]{llncs}
\usepackage[T1]{fontenc}
\usepackage{amsmath, graphicx}
` + X + r`
\title{` + n + r`}
\author{First Author\inst{1} \and Second Author\inst{2}}
\authorrunning{F. Author and S. Author}
\institute{University, City, Country \email{you@example.com} \and Another University, City, Country}

\begin{document}
\maketitle
\begin{abstract}
  ` + ABS + r`
  \keywords{one \and two \and three}
\end{abstract}

` + imrad() + r`
\bibliographystyle{splncs04}
\bibliography{references}
\end{document}
`),
  journal('jmlr', 'JMLR and PMLR', 'Engineering and computing', 'Machine learning journal and proceedings', ['Some conferences ask for their own style file. Put it in this folder if yours does.'], (n, o) => `\\documentclass[${o === 'wcp' ? 'wcp' : ''}]{jmlr}
` + X + r`
\title[Short title]{` + n + r`}
\author{\Name{First Author} \Email{you@example.com}\\
  \addr University, City, Country
  \AND
  \Name{Second Author} \Email{them@example.com}\\
  \addr University, City, Country}

\begin{document}
\maketitle
\begin{abstract}
  ` + ABS + r`
\end{abstract}
\begin{keywords}
one, two, three
\end{keywords}

` + imrad('\\citep{example2020}').replace('shows}', 'shows}\\smallskip') + r`
\bibliography{references}
\end{document}
`, ['Kind', [['jmlr', 'Journal'], ['wcp', 'Proceedings (PMLR)']]]),
  journal('elsevier', 'Elsevier', 'Sciences', 'Most Elsevier journals', ['Many Elsevier journals accept any layout for the first submission.', 'Add the journal’s name in the line that starts with journal.', 'Highlights are usually sent as a separate file.'], (n, o) => `\\documentclass[${o === 'final' ? 'final,5p,times,twocolumn' : 'preprint,12pt'}]{elsarticle}
` + r`\usepackage[T1]{fontenc}
\usepackage{amsmath, amssymb, graphicx}
` + X + r`\journal{Name of the Journal}

\begin{document}
\begin{frontmatter}
\title{` + n + r`}
\author[one]{First Author\corref{cor}}
\ead{you@example.com}
\author[one]{Second Author}
\cortext[cor]{Corresponding author}
\affiliation[one]{organization={University}, city={City}, country={Country}}
\begin{abstract}
  ` + ABS + r`
\end{abstract}
\begin{keyword}
one \sep two \sep three
\end{keyword}
\end{frontmatter}

` + imrad().replace('shows}', 'shows}\\smallskip') + r`
\bibliographystyle{elsarticle-num}
\bibliography{references}
\end{document}
`, ['Layout', [['review', 'For reviewers, one column'], ['final', 'Like the printed page']]]),
  journal('aps', 'APS and AIP physics', 'Sciences', 'Physical Review, PRL and AIP journals', ['A PRL letter can’t run past 3,750 words, and equations and figures count towards it.', 'Take out reprint and add preprint for a double-spaced version.'], (n, o) => `\\documentclass[${o === 'aip' ? 'aip, jcp' : `aps, ${o === 'prd' ? 'prd' : 'prl'}`}, reprint, superscriptaddress, amsmath, amssymb]{revtex4-2}
` + r`\usepackage[T1]{fontenc}
\usepackage{graphicx, bm}
` + X + `${LINK}` + r`
\begin{document}
\title{` + n + r`}
\author{First Author}
\email{you@example.com}
\affiliation{Department, University, City, Country}
\author{Second Author}
\affiliation{Another University, City, Country}
\date{\today}
\begin{abstract}
  ` + ABS + r`
\end{abstract}
\maketitle

` + (o === 'aip' || o === 'prd' ? imrad() : r`\emph{Introduction.---}\hint{What is known~\cite{example2020}, what isn't, and what this letter adds.}

\emph{Method.---}\hint{How you did it.}
\begin{equation}
  y = mx + c
  \label{eq:line}
\end{equation}

\emph{Results.---}\hint{What you found.}

\emph{Conclusion.---}\hint{The one thing a reader should remember.}
`) + r`
\begin{acknowledgments}
\hint{Funding and thanks.}
\end{acknowledgments}

\bibliography{references}
\end{document}
`, ['Journal', [['prl', 'Physical Review Letters'], ['prd', 'Physical Review A to E, and others'], ['aip', 'AIP journals']]]),
  journal('aas', 'AAS astronomy journals', 'Sciences', 'ApJ, AJ, ApJ Letters and PSJ', ['The abstract can’t run past 250 words.', 'Every author needs an affiliation. Add ORCID numbers in the square brackets.'], (n) => r`\documentclass[twocolumn]{aastex701}
` + HINT + '\n' + TC + r`
\begin{document}
\title{` + n + r`}
\author{First Author}
\affiliation{Department, University, City, Country}
\email{you@example.com}
\author{Second Author}
\affiliation{Another University, City, Country}
\email{them@example.com}

\begin{abstract}
  ` + ABS + r`
\end{abstract}
\keywords{one --- two --- three}

` + imrad('\\citep{example2020}') + r`
\begin{acknowledgments}
\hint{Funding, telescopes and archives.}
\end{acknowledgments}

\facilities{Sloan}
\software{astropy}

\bibliography{references}{}
\bibliographystyle{aasjournalv7}
\end{document}
`),
  journal('mnras', 'MNRAS', 'Sciences', 'Monthly Notices of the Royal Astronomical Society', ['The abstract can’t run past 250 words, or 200 for a letter.', 'Choose keywords from the journal’s own list.'], (n) => r`\documentclass[fleqn,usenatbib]{mnras}
\usepackage[T1]{fontenc}
\usepackage{newtxtext, newtxmath, amsmath, graphicx}
` + X + r`
\title[Short title]{` + n + r`}
\author[F. Author et al.]{First Author$^{1}$\thanks{E-mail: you@example.com} and Second Author$^{2}$\\
$^{1}$Department, University, City, Country\\
$^{2}$Another University, City, Country}
\date{Accepted XXX. Received YYY; in original form ZZZ}
\pubyear{\the\year}

\begin{document}
\label{firstpage}
\pagerange{\pageref{firstpage}--\pageref{lastpage}}
\maketitle
\begin{abstract}
  ` + ABS + r`
\end{abstract}
\begin{keywords}
one -- two -- three
\end{keywords}

` + imrad('\\citep{example2020}').replace('{table}[ht]', '{table}') + r`
\section*{Acknowledgements}
\hint{Funding and thanks.}

\section*{Data Availability}
\hint{Where readers can get the data. MNRAS requires this section.}

\bibliographystyle{mnras}
\bibliography{references}

\bsp
\label{lastpage}
\end{document}
`),
  journal('acs', 'American Chemical Society', 'Sciences', 'JACS and other ACS journals', ['Change jacsat in the first line to your journal’s code.', 'ACS sets the final layout itself, so this one is plain on purpose.'], (n) => r`\documentclass[journal=jacsat, manuscript=article]{achemso}
\usepackage[T1]{fontenc}
\usepackage[version=4]{mhchem}
\usepackage{amsmath, graphicx}
` + X + r`
\author{First Author}
\email{you@example.com}
\affiliation{Department, University, City, Country}
\author{Second Author}
\affiliation{Department, University, City, Country}
\title{` + n + r`}

\begin{document}
\begin{abstract}
  ` + ABS + r`
\end{abstract}

` + imrad() + r`
\begin{acknowledgement}
\hint{Funding and thanks.}
\end{acknowledgement}

\bibliography{references}
\end{document}
`),
  journal('quantum', 'Quantum', 'Sciences', 'The open quantum science journal', ['Quantum takes papers that are already on arXiv.'], (n) => r`\documentclass[a4paper, twocolumn, 11pt, unpublished]{quantumarticle}
\pdfoutput=1
\usepackage[T1]{fontenc}
\usepackage{amsmath, graphicx}
\usepackage[numbers, sort&compress]{natbib}
\usepackage{hyperref}
` + X + r`
\begin{document}
\title{` + n + r`}
\author{First Author}
\affiliation{Department, University, City, Country}
\email{you@example.com}
\author{Second Author}
\affiliation{Another University, City, Country}
\maketitle
\begin{abstract}
  ` + ABS + r`
\end{abstract}

` + imrad() + r`
\bibliographystyle{unsrtnat}
\bibliography{references}
\end{document}
`),
  journal('ams', 'American Mathematical Society', 'Mathematics', 'Maths papers with theorems and proofs', ['Number theorems together, so they’re easy to find.', 'Add Mathematics Subject Classification codes, which AMS lists online.'], (n) => r`\documentclass[a4paper]{amsart}
\usepackage[T1]{fontenc}
\usepackage{amssymb, graphicx, microtype}
` + X + LINK + r`
\newtheorem{theorem}{Theorem}[section]
\newtheorem{lemma}[theorem]{Lemma}
\newtheorem{corollary}[theorem]{Corollary}
\theoremstyle{definition}
\newtheorem{definition}[theorem]{Definition}
\newtheorem{example}[theorem]{Example}
\theoremstyle{remark}
\newtheorem{remark}[theorem]{Remark}

\begin{document}
\title{` + n + r`}
\author{First Author}
\address{Department, University, City, Country}
\email{you@example.com}
\subjclass[2020]{Primary 00A00}
\keywords{one, two, three}
\begin{abstract}
  \hint{The main result, in words.}
\end{abstract}
\maketitle

\section{Introduction}
\hint{The question, what was known~\cite{example2020}, and your main result.}

\begin{theorem}\label{thm:main}
  State the main result here.
\end{theorem}

\section{Preliminaries}
\begin{definition}
  A term, and exactly what it means here.
\end{definition}

\begin{lemma}\label{lem:step}
  A step you need on the way.
\end{lemma}
\begin{proof}
  One step at a time, with a reason for each.
\end{proof}

\section{Proof of the main result}
\begin{proof}[Proof of Theorem~\ref{thm:main}]
  Use Lemma~\ref{lem:step}.
\end{proof}

\bibliographystyle{amsplain}
\bibliography{references}
\end{document}
`),
  journal('apa', 'APA', 'Social sciences', 'Psychology and social sciences, or a student paper', ['The abstract is usually at most 250 words.', 'Say how you chose the sample size, and give effect sizes with their intervals.'], (n, o) => `\\documentclass[${o === 'jou' ? 'jou' : o === 'stu' ? 'stu' : 'man'}, 12pt, a4paper]{apa7}
` + r`\usepackage[T1]{fontenc}
\usepackage[american]{babel}
\usepackage{csquotes, graphicx}
\usepackage[style=apa, backend=biber]{biblatex}
\addbibresource{references.bib}
` + X + r`
\title{` + n + r`}
\shorttitle{Short title}
\authorsnames{First Author}
\authorsaffiliations{Department, University}
` + (o === 'stu' ? r`\course{Course number and name}
\professor{Teacher's name}
\duedate{\today}
` : r`\leftheader{Author}
\authornote{\hint{Contact details and funding.}}
`) + r`\abstract{` + ABS + r`}
\keywords{one, two, three}

\begin{document}
\maketitle

\hint{Start the introduction here, with no heading. Say what is known~\parencite{example2020} and what you expected.}

\section{Method}
\subsection{Participants}
\hint{Who took part, and how you chose them.}
\subsection{Procedure}
\hint{What happened, in order.}

\section{Results}
\hint{What you found, with effect sizes.}

\section{Discussion}
\hint{What it means, its limits, and what comes next.}

\printbibliography
\end{document}
`, ['Kind', [['man', 'Manuscript to submit'], ['jou', 'Journal layout'], ['stu', 'Student paper']]]),
]

// ---------- applying ----------
const APPLY: More[] = [
  { id: 'academic-cv', name: 'Academic CV', group: 'Jobs and research', about: 'Research, publications, teaching and awards', rules: ['Newest first in every section.', 'An academic CV can run past one page. Leave out what doesn’t help.'],
    make: main(() => page('academic-cv', r`\usepackage{titlesec}
\titleformat{\section}{\large\bfseries}{}{0pt}{}[\vspace{-0.6em}\rule{\textwidth}{0.4pt}]
\newcommand{\entry}[2]{\noindent\makebox[2.8cm][l]{#1}\parbox[t]{\dimexpr\textwidth-2.8cm}{#2}\par\vspace{0.5em}}
` + LINK) + r`
\begin{document}
\begin{center}
  {\LARGE\bfseries Your Name}\\[0.4em]
  Department, University \quad \href{mailto:you@example.com}{you@example.com} \quad \href{https://example.com}{example.com}
\end{center}

\section{Education}
\entry{2024 to now}{\textbf{PhD in \ldots}, University. Supervisor: \ldots}
\entry{2020 to 2024}{\textbf{BSc in \ldots}, University}

\section{Research}
\entry{2024 to now}{\hint{What you work on and what you found.}}

\section{Publications}
\begin{enumerate}[leftmargin=*]
  \item \textbf{Y. Name}, A. Other. Title of the paper. \emph{Journal}, 1, 1--10 (2026).
\end{enumerate}

\section{Talks and posters}
\entry{2026}{Title, conference, city}

\section{Teaching}
\entry{2025}{Course, what you did}

\section{Awards}
\entry{2025}{Name of the award}
\end{document}
`) },
  { id: 'reference-letter', name: 'Reference letter', group: 'Jobs and research', about: 'Recommending someone else', words: 600, rules: ['Say how long you’ve known them, and how.', 'One specific story says more than a list of strengths.'],
    make: main(() => page('reference-letter', LINK + PAR) + r`\pagestyle{empty}

\begin{document}
\begin{flushright}
Your Name\\
Your position\\
\href{mailto:you@example.com}{you@example.com}
\end{flushright}

\today

To whom it may concern,

\hint{Who you are recommending, for what, and how you know them.}

\hint{What they did that impressed you, with details only you would know.}

\hint{How they compare with others you've worked with, and how they work with people.}

\hint{Your recommendation in one clear sentence, and how to reach you.}

Yours faithfully,

\vspace{3em}
Your Name
\end{document}
`) },
  { id: 'statement', name: 'Statement of purpose', group: 'Jobs and research', about: 'For a master’s, a PhD or a fellowship', words: 1000, rules: ['Check the limit. Many ask for 500 to 1,000 words.', 'Name the people or groups you want to work with, and why.'],
    make: main((n) => page('statement', '\\usepackage{tgpagella, setspace}\n\\onehalfspacing\n' + PAR, '\\documentclass[a4paper, 12pt]{article}') + r`\pagestyle{empty}

\begin{document}
%TC:ignore
\textbf{` + n + r`}\\
{\small Your Name}
%TC:endignore

\hint{The question or problem you want to work on, and how you came to it.}

\hint{What you've done already: a project, your part in it, and what it taught you.}

\hint{Why this place: people, projects or equipment you can name.}

\hint{Where you want to go after it.}
\end{document}
`) },
]

export type Cat = 'general' | 'study' | 'journal' | 'apply'
export const CATS: [Cat, string][] = [['general', 'Everyday'], ['study', 'Study'], ['journal', 'Journals'], ['apply', 'Applying']]
const old = (g: string) => COLLEGE.filter((m) => m.group === g)
const regroup = (l: More[], g: Record<string, string>) => l.map((m) => ({ ...m, group: g[m.id] ?? m.group }))
const study = regroup(old('At college'), { 'problem-set': 'Notes and talks', notes: 'Notes and talks', slides: 'Notes and talks', 'lab-report': 'Writing', paper: 'Any journal' })
const apply = regroup(old('Applying'), { cv: 'Jobs and research', letter: 'Jobs and research', 'common-app': 'University places', 'uc-piq': 'University places', ucas: 'University places' })
export const BY: Record<Cat, More[]> = {
  general: GENERAL,
  study: [...STUDY.slice(0, 1), ...study.filter((m) => m.id === 'lab-report'), ...STUDY.slice(1, 4), ...study.filter((m) => m.group === 'Notes and talks'), ...STUDY.slice(4)],
  journal: [...study.filter((m) => m.id === 'paper').map((m) => ({ ...m, name: 'Two-column preprint', about: 'A clean paper for arXiv or a class', takes: false })), ...JOURNALS],
  apply: [...apply.slice(0, 2), ...APPLY, ...apply.slice(2)],
}
export const MORE: More[] = CATS.flatMap(([c]) => BY[c])
export const findMore = (id?: string) => MORE.find((m) => m.id === id)

/** Puts an imported document's title and text where a template's own would be. */
export function fill(m: More, name: string, opt: string | undefined, from: { title?: string; body: string; extra?: string }): Record<string, string> {
  const made = m.make(name, opt), t = made['main.tex'], open = t.indexOf('\\begin{document}'), start = t.search(/\n\\(section|chapter)\{/), end = [t.search(/\n\\(printbibliography|bibliographystyle|section\*)/), t.indexOf('\n\\end{document}')].filter((i) => i > start).sort((a, b) => a - b)[0]
  let pre = t.slice(0, open)
  if (from.title) pre = pre.replace(/\\title\{.*\}/, () => `\\title{${from.title}}`)
  const has = (l: string) => { const p = /\\usepackage(?:\[[^\]]*\])?\{([^}]*)\}/.exec(l)?.[1]; return !!p && !p.includes(',') && new RegExp(`\\\\usepackage(\\[[^\\]]*\\])?\\{([^}]*,\\s*)?${p}(\\s*,[^}]*)?\\}`).test(pre) }
  const need = ['\\usepackage{amsmath, amssymb}', '\\usepackage{array}', ...(from.extra ?? '').split('\n')].filter((l) => l.trim() && !has(l))
  // hyperref goes last, so the import's packages go before it.
  const at = pre.search(/\\usepackage(\[[^\]]*\])?\{hyperref\}/), cut = at < 0 ? pre.length : at
  const body = t.slice(open, start).replace(/\n\\begin\{abstract\}[\s\S]*?\\end\{abstract\}/, '').replace(/\n\\newpage/, '')
  return { ...made, 'main.tex': pre.slice(0, cut) + need.join('\n') + '\n' + pre.slice(cut) + body + '\n\n' + from.body + '\n' + t.slice(end) }
}
