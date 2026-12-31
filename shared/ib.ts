// Templates for IB coursework. The facts (limits, criteria, required parts) are restated in our own words; nothing here is copied from an IB guide.
// `from` says where a template's limit and criteria were checked: 'ib' = read in an IB publication, 'schools' = two or more school or teacher sites that agree, 'unsure' = weaker than that.
type Sec = [title: string, hint: string, extra?: string]
export interface Doc { file: string; label?: string; limit?: number; min?: number; sections: Sec[] }
export interface Template {
  id: string; kind: 'ia' | 'ee' | 'core'; subject: string; group: string; task: string; guide?: string
  docs: Doc[]; pages?: [number, number]; headers?: boolean; notCounted?: string; criteria: [string, number][]; rules: string[]
  from: 'ib' | 'schools' | 'unsure'; note?: string
  cite: 'numeric' | 'apa' | 'mla' | 'notes'; size: 11 | 12; spacing: 'single' | 'onehalf' | 'double'
  front: 'cover' | 'block'; fields: [label: string, macro: string, value: string][]; contents?: boolean; question?: string
}

const r = String.raw
const CODE: [string, string, string] = ['Candidate code', 'code', 'abc123'], WORDS: [string, string, string] = ['Word count', 'wordtotal', '0']
const ANON = 'No name, session number or school name anywhere in the work, headers and footers included.'
const one = (sections: Sec[], limit?: number, min?: number): Doc[] => [{ file: 'main', limit, min, sections }]
const DATA = r`\begin{table}[htbp]
  \centering
  \caption{Raw data: what you measured, with units and uncertainties}
  \label{tab:raw}
  \begin{tabular}{cccc}
    \toprule
    Independent variable & Trial 1 & Trial 2 & Trial 3 \\
    (unit $\pm$ 0.1) & (unit $\pm$ 0.1) & (unit $\pm$ 0.1) & (unit $\pm$ 0.1) \\
    \midrule
    1.0 &  &  &  \\
    2.0 &  &  &  \\
    3.0 &  &  &  \\
    \bottomrule
  \end{tabular}
\end{table}`
const CALC = r`\begin{equation}
  \bar{x} = \frac{x_1 + x_2 + x_3}{3}
  \label{eq:mean}
\end{equation}`
const MARKET = r`\begin{figure}[htbp]
  \centering
  \begin{tikzpicture}[scale=0.8]
    \draw[->] (0,0) -- (6.4,0) node[below] {Quantity};
    \draw[->] (0,0) -- (0,5.4) node[left] {Price};
    \draw[thick] (0.6,0.6) -- (5.2,4.8) node[right] {$S$};
    \draw[thick] (0.6,4.8) -- (5.2,0.6) node[right] {$D$};
    \draw[dashed] (0,2.7) node[left] {$P_e$} -- (2.9,2.7) -- (2.9,0) node[below] {$Q_e$};
  \end{tikzpicture}
  \caption{The market for \ldots}
  \label{fig:market}
\end{figure}`

// ---------- sciences ----------
const SCI: Sec[] = [
  ['Introduction', 'State a focused research question that names both variables. Explain the science a reader needs to follow it, and why the question is worth asking. (Research design, 6 marks)'],
  ['Methodology', 'Say what you change, what you measure and what you keep the same, and why you chose this range and this many repeats. Give enough detail that somebody else could repeat it. Cover safety, ethics and the environment where they matter.'],
  ['Results', 'Show the raw data in a table with units and uncertainties, one sample of each calculation, then a graph with labelled axes and error bars. (Data analysis, 6 marks)', DATA + '\n\n' + CALC],
  ['Analysis', 'Describe the pattern the processed data shows and what the uncertainties say about how far to trust it.'],
  ['Conclusion', 'Answer the research question from your own data, then compare that answer with accepted science and cite it. (Conclusion, 6 marks)'],
  ['Evaluation', 'Pick the weaknesses that affected this result most, say how big their effect was, and give a realistic improvement for each. (Evaluation, 6 marks)'],
]
const sci = (id: string, subject: string, over: Partial<Template> = {}): Template => ({
  id: `ia-${id}`, kind: 'ia', subject, group: 'Sciences', task: 'Scientific investigation', guide: 'First assessment 2025', docs: one(SCI, 3000),
  notCounted: 'Charts and diagrams, data tables, equations and calculations, citations, the bibliography and headers.',
  criteria: [['Research design', 6], ['Data analysis', 6], ['Conclusion', 6], ['Evaluation', 6]],
  rules: ['Start with the title, your code, the codes of anyone you worked with, and the word count.', 'A cover page and a contents page aren’t needed.', ANON],
  from: 'ib', cite: 'numeric', size: 11, spacing: 'onehalf', front: 'block', fields: [CODE, ['Group members’ codes', 'groupcodes', 'none'], WORDS], question: 'How does \\ldots{} affect \\ldots?', ...over,
})

// ---------- extended essays ----------
const EE_CRIT: [string, number][] = [['Framework for the essay', 6], ['Knowledge and understanding', 6], ['Analysis and line of argument', 6], ['Discussion and evaluation', 8], ['Reflection (on the separate form)', 4]]
const EE_RULES = ['The title page has your code, research question, subject and word count.', ANON, 'A readable 12-point font, 1.5 line spacing, and page numbers from the first page after the contents.', 'No abstract. Examiners don’t have to read appendices.', 'The reflective statement (up to 500 words) goes on its own form, never in this file.', 'Any citation style is fine if you keep to one.']
const EE_SECS: Record<string, Sec[]> = {
  sci: [
    ['Introduction', 'Give the research question, the science behind it, and why it is worth 4,000 words. End with what you expect and why.'],
    ['Methodology', 'Explain where the data comes from (your own experiment, published data or both), the variables and controls, and why this method suits the question.'],
    ['Results', 'Tables and graphs with units and uncertainties, and one worked example of each calculation.', DATA],
    ['Analysis and discussion', 'Build the argument from the results and compare them with published work. Every paragraph should move the answer forward.'],
    ['Evaluation', 'Judge how reliable the method and the sources are, and how that limits the answer.'],
    ['Conclusion', 'Answer the research question directly from what you showed. Mention what stays open.'],
  ],
  soc: [
    ['Introduction', 'Set out the research question, the context it sits in, and how you will go about answering it.'],
    ['Background and theory', 'Introduce the theory and the existing research you rely on, and say how each helps with this question.'],
    ['First line of argument', 'Rename this to the point it makes. Make the point, give the evidence, then explain what it shows about the question.'],
    ['Second line of argument', 'Do the same for your second point. Weigh sources against each other as you go.'],
    ['Counter-argument', 'Give the strongest case against your view and answer it.'],
    ['Conclusion', 'Answer the research question from the evidence above. Bring in no new material.'],
  ],
  lang: [
    ['Introduction', 'Name the texts, the focus and the research question, and give your line of argument in a sentence or two.'],
    ['First aspect', 'Rename this to the aspect you discuss. Work from short quotations and say what each choice does.'],
    ['Second aspect', 'Keep the comparison running if you have more than one text, instead of treating them one after the other.'],
    ['Third aspect', 'Use critics to push your own reading further, and cite them.'],
    ['Conclusion', 'Draw the argument together and answer the question.'],
  ],
  maths: [
    ['Introduction', 'Give the research question, why it interests you mathematically, and the plan of the essay.'],
    ['Background theory', 'Define your terms and state the results you will use. Explain any theorem you don’t prove, with an example.', r`\begin{definition}
  A term, and exactly what it means here.
\end{definition}

\begin{theorem}\label{thm:main}
  The result you rely on.
\end{theorem}

\begin{proof}
  One step to a line, with a reason for each.
\end{proof}`],
    ['Development', 'Do the mathematics: proofs, a model or data. Show one step per line and say in words why each step follows.'],
    ['Discussion', 'What do the results mean, where do they stop working, and what other approach could you have taken?'],
    ['Conclusion', 'Answer the research question and say what could come next.'],
  ],
  arts: [
    ['Introduction', 'Introduce the works or practitioners, the research question and your approach.'],
    ['Context', 'Give only the background that the analysis needs.'],
    ['Analysis of the first work', 'Work closely from the piece itself. Put captioned images or extracts beside the point they support.'],
    ['Analysis of the second work', 'Compare as you go, and use critics to test your reading.'],
    ['Conclusion', 'Answer the research question from the analysis above.'],
  ],
}
const ee = (id: string, subject: string, group: string, secs: string, cite: Template['cite'], extra: string[] = [], over: Partial<Template> = {}): Template => ({
  id: `ee-${id}`, kind: 'ee', subject, group, task: 'Extended essay', guide: 'First assessment 2027', docs: one(EE_SECS[secs], 4000), headers: true,
  notCounted: 'Title page, contents, maps, charts, diagrams, tables, equations and calculations, citations, the bibliography and the reflection form. Quotations and section headings do count.',
  criteria: EE_CRIT, rules: [...extra, ...EE_RULES], from: 'schools', note: 'The 4,000-word limit is from an IB publication. The 2027 criteria and layout are from school sites that agree. The section list is a common structure, not a rule.',
  cite, size: 12, spacing: 'onehalf', front: 'cover', contents: true, fields: [['Subject', 'subject', subject], CODE, WORDS], question: 'To what extent \\ldots?', ...over,
})

const soc = (id: string, subject: string, task: string, docs: Doc[], criteria: [string, number][], over: Partial<Template> = {}): Template => ({
  id: `ia-${id}`, kind: 'ia', subject, group: 'Individuals and societies', task, docs, criteria, rules: [ANON], from: 'schools', cite: 'apa', size: 11, spacing: 'onehalf', front: 'cover', fields: [CODE, WORDS], question: 'To what extent \\ldots?', ...over,
})

const ECON: Sec[] = [
  ['Introduction', 'Say in two or three sentences what the article is about and which economic problem it shows. Define the key terms you need. (Terminology, 2 marks)'],
  ['Analysis', 'Draw the right diagram, label it fully, and explain it using numbers and facts from the article. (Diagrams, 3 marks. Application and analysis, 3 marks)', MARKET],
  ['Key concept', 'Show how your one key concept helps to explain what is happening. You can also weave this through the other sections. (Key concept, 3 marks)'],
  ['Evaluation', 'Judge the effects: short run and long run, who gains and who loses, and what it depends on. Finish with a reasoned judgement. (Evaluation, 3 marks)'],
]
const MATHS: Sec[] = [
  ['Introduction', 'Say what you are exploring, why you chose it, and what you aim to find out.'],
  ['Exploring the mathematics', 'Rename this. Develop the mathematics step by step, define every symbol, and explain in words what each result means. (Use of mathematics, 6 marks)', r`\begin{equation}
  f(x) = ax^2 + bx + c
  \label{eq:model}
\end{equation}`],
  ['Taking it further', 'Rename this. Test the result, change an assumption, or compare two methods. Reflect as you go, not only at the end. (Reflection, 3 marks)'],
  ['Conclusion', 'Return to the aim. What did you find, how far can it be trusted, and what would you try next?'],
]
const maths = (id: string, subject: string): Template => ({
  id: `ia-${id}`, kind: 'ia', subject, group: 'Mathematics', task: 'Mathematical exploration', guide: 'First assessment 2021', docs: one(MATHS), pages: [12, 20],
  criteria: [['Presentation', 4], ['Mathematical communication', 4], ['Personal engagement', 3], ['Reflection', 3], ['Use of mathematics', 6]],
  rules: ['About 12 to 20 pages with double spacing. Diagrams and graphs count, the bibliography doesn’t.', 'The cover shows the title and the number of pages. Photon fills that number in.', 'Put graphs and tables beside the text that discusses them, with every axis labelled.', 'Cite every source, pictures included.', ANON],
  from: 'ib', cite: 'numeric', size: 12, spacing: 'double', front: 'cover', fields: [['Number of pages', 'pagetotal', r`\pageref{LastPage}`]],
})
const essay = (id: string, subject: string): Template => ({
  id, kind: 'core', subject, group: 'Core and language', task: 'HL essay', guide: 'First assessment 2021', docs: one([
    ['', 'Introduce the work, its writer and your line of inquiry, and finish with the claim you will argue.'], ['', 'Make one point per paragraph. Quote briefly, then say what the writer’s choices do. (Analysis and evaluation, 5 marks)'], ['', 'Bring the points together and answer your line of inquiry.'],
  ], 1500, 1200), notCounted: 'The bibliography and footnotes that only give a reference.',
  criteria: [['Knowledge, understanding and interpretation', 5], ['Analysis and evaluation', 5], ['Focus, organization and development', 5], ['Language', 5]], rules: ['Between 1,200 and 1,500 words.', ANON],
  from: 'ib', note: 'The length and total marks are from the IB guide. The title page and what isn’t counted are from school sites.', cite: 'mla', size: 12, spacing: 'double', front: 'cover', fields: [WORDS], question: 'How does \\ldots?',
})

const MARKS: Record<string, [string, number][]> = {
  film: [['Cultural context', 6], ['Film elements', 12], ['Relationships within the film text', 6]],
  theatre: [['Theatre in context', 8], ['Theatre processes', 8], ['Presenting theatre: theory in practice', 8], ['Presenting theatre: evaluation and reflections', 8]],
}

export const TEMPLATES: Template[] = [
  soc('classical-languages', 'Classical languages', 'Research dossier', one([
    ['Starting point', 'Show a source from a different context that led you to this question, and explain the link. Give your prediction.'], ['Sources and annotations', 'Present each source, in the original and in translation when you analyse the language, and annotate what it shows about the question.'], ['Conclusion and assessment', 'Draw your conclusions, then judge how far your prediction was right.'],
  ], 1200), [['Sources', 8], ['Annotations', 8], ['Argument', 8], ['Conclusions and assessment', 4]], { group: 'Languages', guide: 'First assessment 2024', from: 'ib', cite: 'notes', notCounted: 'The text of the starting point and the sources, footnotes and the list of works cited. Put each source in a quote block and this counter leaves it out.', rules: ['Use footnotes for references only.', ANON] }),
  sci('biology', 'Biology'), sci('chemistry', 'Chemistry'), sci('physics', 'Physics'),
  sci('ess', 'Environmental systems and societies', { guide: 'First assessment 2026', task: 'Individual investigation', from: 'schools', docs: one([
    ['Research question and inquiry', 'Introduce the environmental issue, the background and a focused research question. (4 marks)'],
    ['Strategy', 'Describe an existing strategy that deals with this issue and the tensions between the people it affects. (4 marks)'],
    ['Method', 'Explain how you collected the data, with variables, sampling, safety and ethics, so that somebody could repeat it. (4 marks)'],
    ['Results and treatment of data', 'Show the data clearly, process it, and include uncertainty where it matters. (6 marks)', DATA],
    ['Analysis and conclusion', 'Explain what the data shows and answer the question. (6 marks)'],
    ['Evaluation', 'Judge the strengths, weaknesses and limits of the method, and suggest realistic improvements. (6 marks)'],
  ], 3000), criteria: [['Research question and inquiry', 4], ['Strategy', 4], ['Method', 4], ['Treatment of data', 6], ['Analysis and conclusion', 6], ['Evaluation', 6]] }),
  sci('sehs', 'Sports, exercise and health science', { guide: 'First assessment 2026', from: 'schools', docs: one(SCI, 3200), note: 'What is left out of the word count is assumed to match the other sciences. No source stated it.' }),
  sci('computer-science', 'Computer science', { guide: 'First assessment 2027', task: 'Computational solution', from: 'schools', front: 'cover', question: undefined, fields: [CODE, WORDS], notCounted: 'Code extracts and comments, diagrams, appendices and the bibliography.', docs: one([
    ['Problem specification', 'Describe the problem and who has it, why a computer helps, and success criteria that you can measure. About 300 words. (4 marks)'],
    ['Planning', 'Break the problem into parts and give a timeline. About 150 words. (4 marks)'],
    ['System overview', 'Show the system model, the main algorithms and how you will test them. About 150 words. (6 marks)'],
    ['Development', 'Explain the techniques you used and why, with short code extracts. About 1,000 words. (12 marks)', r`\begin{lstlisting}[language=Python, caption={What this extract does}, label={lst:one}]
def example(values):
    return sum(values) / len(values)
\end{lstlisting}`],
    ['Evaluation', 'Go through each success criterion with evidence, then suggest improvements. About 400 words. (4 marks)'],
  ], 2000), criteria: [['Problem specification', 4], ['Planning', 4], ['System overview', 6], ['Development', 12], ['Evaluation', 4]], rules: ['You also hand in a video of up to 5 minutes, and an appendix PDF with the full source code.', ANON] }),
  sci('design-technology', 'Design technology', { guide: 'First assessment 2027', task: 'Design project', from: 'schools', front: 'cover', question: undefined, fields: [CODE, WORDS], notCounted: undefined, docs: one([
    ['Empathize', 'Show who has the problem and what you learned from them. About 900 words. (9 marks)'], ['Defining the project', 'Turn the research into a brief and a specification. About 1,200 words. (6 marks)'],
    ['Ideation and modelling', 'Develop ideas and test models, with pictures and short notes. About 900 words. (6 marks)'], ['Designing a solution', 'Set out the final design in enough detail to make it. About 300 words. (6 marks)'], ['Presenting a solution', 'Present the result and how it meets the specification. About 200 words. (6 marks)'],
  ], 3500), criteria: [['Empathize', 9], ['Defining the project', 6], ['Ideation and modelling', 6], ['Designing a solution', 6], ['Presenting a solution', 6]], rules: ['About 35 pages is advised, not required.', ANON], note: 'No source said what is left out of the word count.' }),
  maths('maths-aa', 'Mathematics: analysis and approaches'), maths('maths-ai', 'Mathematics: applications and interpretation'),
  soc('economics', 'Economics', 'Portfolio of three commentaries', [1, 2, 3].map((n) => ({ file: `commentary-${n}`, label: `Commentary ${n}`, limit: 800, sections: ECON })), [['Diagrams', 3], ['Terminology', 2], ['Application and analysis', 3], ['Key concept', 3], ['Evaluation', 3], ['Rubric requirements (once, for all three)', 3]], {
    guide: 'First assessment 2022', from: 'ib', question: undefined, notCounted: 'Contents, diagrams, labels of up to 5 words, diagram headings of up to 10 words, tables of statistics, equations and calculations, citations and references. Definitions and quotations count, even in footnotes.',
    fields: [['Title of the article', 'articletitle', '\\ldots'], ['Source of the article', 'articlesource', '\\ldots{} (accessed \\ldots)'], ['Date the article was published', 'articledate', '\\ldots'], ['Date the commentary was written', 'writtendate', '\\ldots'], ['Unit of the syllabus', 'unit', 'Microeconomics'], ['Key concept', 'concept', 'Scarcity'], WORDS],
    rules: ['Each commentary uses a different unit, a different source and a different key concept.', 'Each article is no more than a year old when you write about it.', 'Include the article itself.', ANON],
  }),
  soc('business', 'Business management', 'Business research project', one([
    ['Introduction', 'Introduce the organization, the research question, your key concept, and how you will answer the question.'],
    ['Findings and analysis', 'Rename this. Apply the business tools and theories that suit the question, using evidence from the supporting documents. (Tools and theories, 4 marks. Analysis and evaluation, 5 marks)'],
    ['Evaluation', 'Weigh the findings against each other and keep linking them to the key concept. (Key concept, 5 marks)'], ['Conclusion', 'Answer the research question from the evidence, with nothing new. (3 marks)'],
  ], 1800), [['Integration of a key concept', 5], ['Supporting documents', 4], ['Selection and application of tools and theories', 4], ['Analysis and evaluation', 5], ['Conclusions', 3], ['Structure', 2], ['Presentation', 2]], {
    guide: 'First assessment 2024', headers: true, contents: true, fields: [['Key concept', 'concept', 'Change, creativity, ethics or sustainability'], WORDS], notCounted: 'Contents, tables of statistics, diagrams, equations and calculations, supporting documents, citations, references and the bibliography. Definitions and quotations do count.',
    rules: ['Exactly one key concept: change, creativity, ethics or sustainability.', 'Attach three to five supporting documents, none more than three years old, with the parts you used highlighted.', 'Label them Supporting document 1, 2 and so on, at the end, each no longer than about five pages.', 'The cover shows the word count. Contents, headings and page numbers are marked.', ANON], from: 'ib', note: 'Headings aren’t listed as left out, so this counter includes them.',
  }),
  soc('history', 'History', 'Historical investigation', one([
    ['Identification and evaluation of sources', 'State the question. Pick two sources and judge the value and limits of each through its origin, purpose and content. About 500 words. (6 marks)'],
    ['Investigation', 'Argue your answer from a range of evidence, and show where historians disagree. About 1,300 words. (15 marks)'], ['Reflection', 'What did this teach you about how historians work and the problems they face? About 400 words. (4 marks)'],
  ], 2200), [['Identification and evaluation of sources', 6], ['Investigation', 15], ['Reflection', 4]], { guide: 'Used until November 2027', cite: 'notes', fields: [WORDS], notCounted: 'The bibliography and references. This counter also leaves out the title page and headings.', rules: ['Keep to one citation style. This one uses footnotes.', ANON], from: 'ib' }),
  soc('history-2028', 'History (from 2028)', 'Historical investigation', one([
    ['Historical inquiry question', 'Give the question, why it matters, and the historical concept behind it. About 400 words. (6 marks)'], ['Sources and perspectives', 'Compare at least three perspectives and judge the sources they come from. About 400 words. (6 marks)'], ['Synthesis and evaluation', 'Bring the evidence together into a judgement that answers the question. About 1,400 words. (12 marks)'],
  ], 2200), [['Historical inquiry question', 6], ['Sources and perspectives', 6], ['Synthesis and evaluation', 12]], { guide: 'First assessment 2028', from: 'unsure', cite: 'notes', fields: [WORDS], notCounted: 'Title page, headings, references and the bibliography.', rules: ['No more than seven sources in the bibliography.', 'There is no reflection section any more.', ANON], note: 'All of this comes from a single teacher site. Check it with your teacher.' }),
  soc('geography', 'Geography', 'Fieldwork report', one([
    ['Fieldwork question and geographic context', 'Give the question, the theory behind it and a map of the area. About 300 words. (3 marks)'], ['Methods of investigation', 'Describe how, where and when you collected data, and justify the sampling. About 300 words. (3 marks)'],
    ['Results and analysis', 'Present the data in the clearest form, and explain it beside each figure. About 1,350 words. (Information collected, 6 marks. Written analysis, 8 marks)'], ['Conclusion', 'Answer the fieldwork question. About 200 words. (2 marks)'], ['Evaluation', 'Review the methods and suggest realistic improvements. About 300 words. (3 marks)'],
  ], 2500), [['Fieldwork question and geographic context', 3], ['Methods of investigation', 3], ['Quality and treatment of information collected', 6], ['Written analysis', 8], ['Conclusion', 2], ['Evaluation', 3]], { guide: 'First assessment 2019', contents: true, notCounted: 'Title page, contents, headings, references, footnotes of up to 15 words, map keys, labels of up to 10 words, tables of data, calculations, and appendices of raw data.', rules: ['Number every figure, map and table, refer to it in the text, and keep it in the body, not an appendix.', 'Use an author and date citation style.', ANON], from: 'ib' }),
  soc('psychology', 'Psychology', 'Research proposal', one([
    ['Introduction', 'Give the aim, the real problem it speaks to, and two published studies that lead to it. (6 marks)'], ['Research methodology', 'Choose a method and justify it. Cover sampling, procedure and ethics. (6 marks)'],
    ['Data collection', 'Explain the tool you designed, the choices behind it and the difficulties you expect. (6 marks)'], ['Discussion', 'Discuss what you might find, how your own bias could affect it, and one more method that would add to it. (6 marks)'],
  ], 2200), [['Introduction', 6], ['Research methodology', 6], ['Data collection', 6], ['Discussion', 6]], { guide: 'First assessment 2027', question: undefined, notCounted: 'References and appendices.', rules: ['You plan the study. You don’t carry it out, so there are no results.', 'Attach the tool you designed as an appendix.', ANON] }),
  soc('global-politics', 'Global politics', 'Engagement project', one([
    ['Explanation and justification', 'Introduce the political issue and explain why this engagement suits it. (4 marks)'], ['Process', 'Describe what you did and the research behind it. (3 marks)'], ['Analysis and synthesis', 'Analyse the issue using concepts, theories and what you learned from taking part. (8 marks)'],
    ['Evaluation and reflection', 'Compare perspectives, and be honest about your own position and its limits. (6 marks)'], ['Recommendation (HL only)', 'HL adds a separate recommendation of up to 400 words, outside the 2,000. SL students should delete this section. (6 marks)'],
  ], 2000), [['Explanation and justification', 4], ['Process', 3], ['Analysis and synthesis', 8], ['Evaluation and reflection', 6], ['Communication', 3], ['Recommendation (HL only)', 6]], { guide: 'First assessment 2026', notCounted: 'Contents, diagrams, short labels, tables of statistics, equations, citations and references. The HL recommendation has its own 400 words, but this counter includes it.', rules: ['Headings aren’t fixed. Following the criteria in order is a safe choice.', ANON] }),
  soc('philosophy', 'Philosophy', 'Philosophical analysis of a non-philosophical stimulus', one([
    ['Stimulus', 'Show the stimulus here. If it isn’t text, or runs past 200 words, describe it in at most 200 words.'], ['Introduction', 'Name the philosophical issue and explain how the stimulus raises it. (3 marks)'], ['Analysis', 'Develop the positions and arguments, using philosophers where they help. (8 marks)'], ['Evaluation', 'Test those arguments with counter-examples and objections. (6 marks)'], ['Conclusion', 'Give your own reasoned answer.'],
  ], 2000), [['Identification of issue and justification', 3], ['Clarity', 4], ['Knowledge and understanding', 4], ['Analysis', 8], ['Evaluation', 6]], { guide: 'First assessment 2025', notCounted: 'The bibliography and the description of the stimulus. This counter does include the stimulus section.', note: 'The 2,000-word limit is from an IB publication. The criteria are from school sites that agree.' }),
  soc('digital-society', 'Digital society', 'Inquiry project', one([['Inquiry focus', 'Give the inquiry question and explain why this digital system and its impacts matter. About 300 words. (3 marks)'], ['Claims and perspectives', 'Discuss the claims made in exactly three key sources, and the perspective behind each. About 1,200 words. (6 marks)']], 1500), [['Inquiry focus', 3], ['Claims and perspectives', 6], ['Analysis and evaluation', 6], ['Conclusion', 6], ['Communication', 3]], { guide: 'First assessment 2024', rules: ['The last three criteria are marked on a separate recorded presentation of up to 10 minutes.', ANON], note: 'Whether references count is not confirmed.' }),
  soc('anthropology-sl', 'Social and cultural anthropology SL', 'Limited fieldwork and critical reflection', one([['Observation report', 'Report your first observation. About 450 words. (4 marks)'], ['Methodological and conceptual extension', 'Explain which method and concept you add, and why. About 300 words. (6 marks)'], ['Second fieldwork', 'Collect and analyse new data with that method. About 400 words. (4 marks)'], ['Critical reflection', 'Reflect on the research, the methods and the concepts. About 850 words. (12 marks)']], 2000), [['Observation and report', 4], ['Methodological and conceptual extension', 6], ['Second fieldwork data collection and analysis', 4], ['Critical reflection', 12]], { guide: 'First assessment 2019', question: undefined, from: 'ib' }),
  soc('anthropology-hl', 'Social and cultural anthropology HL', 'Fieldwork report', one([['Critical reflection', 'Reflect on doing the fieldwork: your position, your choices and what you would change. About 800 words.'], ['Research report', 'Present and analyse the fieldwork with anthropological concepts and theory. About 1,600 words.']], 2400), [['Anthropological nature of the research', 4], ['Appropriateness and justification of methods', 4], ['Awareness of ethical considerations', 4], ['Knowledge and understanding in context', 6], ['Critical thinking', 9], ['Evaluation of the fieldwork process', 9]], { guide: 'First assessment 2019', from: 'ib', rules: ['Attach your fieldwork proposal form as an appendix.', 'Use three to five pieces of anthropological writing.', ANON] }),
  soc('world-religions', 'World religions', 'Investigative study', one([['Rationale and preliminary research', 'Explain why you chose this study and what you already found out. (8 marks)'], ['Plan for study', 'Set out what you will look into and how. (3 marks)'], ['Summary of significant findings', 'Give the main findings, with sources. (6 marks)'], ['Critical reflection and evaluation', 'Judge what the findings mean and how sound they are. (10 marks)']], 1800, 1500), [['Rationale and preliminary research', 8], ['Plan for study', 3], ['Summary of significant findings', 6], ['Critical reflection and evaluation', 10], ['References and format', 3]], { notCounted: 'Titles, citations, references and appendices.', rules: ['Keep these headings. They’re required.', 'The cover shows the title and the word count.', ANON], from: 'ib', guide: 'First assessment 2013' }),
  ...([
    ['music', 'Music', 'Portfolio: written parts', [
      { file: 'exploring', label: 'Exploring music in context', limit: 2400, sections: [['Exploring diverse musical material', 'Discuss the music you explored and how each example fits its context.'], ['Creating exercise', 'Explain how the music you studied shaped your own exercise.'], ['Performed adaptation', 'Explain how it shaped your adaptation for your own instrument.']] },
      { file: 'experimenting', label: 'Experimenting with music', limit: 1500, sections: [['Creating', 'Explain what you tried when creating, why, and what you learned from it.'], ['Performing', 'Do the same for performing.']] },
      { file: 'programme-notes', label: 'Programme notes', limit: 600, sections: [['Programme notes', 'Introduce the pieces you present to a listener, and the choices behind them.']] },
    ], 'ib', 'First assessment 2022', 'The word limits are from the IB guide. The marks aren’t listed here.', ['The recordings and scores are handed in separately.', ANON], 'The bibliography. For exploring, also track lists and timings.'],
    ['film', 'Film', 'Textual analysis', [{ file: 'main', limit: 1750, sections: [['Chosen film elements', 'Name the film, the extract (up to 5 minutes) and the film elements you focus on.'], ['Analysis of the extract', 'Work through the extract. Say what each choice does and support it with captioned frames.'], ['Context and the whole film', 'Link the extract to its cultural context and to the film as a whole.']] }], 'ib', 'First assessment 2019', undefined, ['State the word count at the end.', 'A sans serif font at 12 points, on A4 or US Letter.', 'Examiners won’t read appendices.', ANON], 'The list of sources and short labels on pictures.'],
    ['theatre', 'Theatre HL', 'Solo theatre piece report', [{ file: 'main', limit: 3000, sections: [['The theorist, the theory and the contexts', 'Introduce the theorist, the aspect of theory you chose, and the context of both. (8 marks)'], ['Practical explorations and development of the piece', 'Explain how you explored it in practice, what you intended, and how the solo piece grew from that. (8 marks)'], ['Evaluation and implications for my work', 'Judge the performance against what you set out to do, and say what it changes in your own theatre work. (8 marks)']] }], 'unsure', undefined, 'The limit, headings and marks are from the 2017 IB guide. Theatre has a newer guide, which may say 2,500 words, so check yours.', ['Write in the first person, but formally.', 'Hand in the list of sources separately.', ANON], undefined],
    ['visual-arts', 'Visual arts', 'Rationale', [{ file: 'main', limit: 700, sections: [['Rationale', 'Explain the ideas behind the works you chose, how they belong together, and how a viewer should meet them.']] }], 'unsure', 'First assessment 2027', 'Only the written rationale suits LaTeX. The 700-word limit comes from two school sites. The 2017 guide allows 400 words at SL and 700 at HL.', ['The images and screens are handed in separately.', ANON], undefined],
  ] as const).map(([id, subject, task, docs, from, guide, note, rules, notCounted]): Template => ({ id: `ia-${id}`, kind: 'ia', subject, group: 'The arts', task, guide, docs: docs as unknown as Doc[], criteria: [], rules: [...rules], notCounted, from, note, cite: 'mla', size: 12, spacing: 'onehalf', front: 'cover', fields: [CODE, WORDS], ...(MARKS[id] ? { criteria: MARKS[id] } : {}) })),

  ee('biology', 'Biology', 'Sciences', 'sci', 'numeric'), ee('chemistry', 'Chemistry', 'Sciences', 'sci', 'numeric', ['Use IUPAC names, and balanced equations with state symbols.']), ee('physics', 'Physics', 'Sciences', 'sci', 'numeric'),
  ee('computer-science', 'Computer science', 'Sciences', 'sci', 'numeric', ['Keep long code in an appendix.']), ee('design-technology', 'Design technology', 'Sciences', 'sci', 'numeric'), ee('sehs', 'Sports, exercise and health science', 'Sciences', 'sci', 'numeric'), ee('ess', 'Environmental systems and societies', 'Sciences', 'sci', 'numeric'),
  ee('maths', 'Mathematics', 'Mathematics', 'maths', 'numeric', ['Essays full of equations often come in well under 4,000 words. That’s fine.']),
  ee('economics', 'Economics', 'Individuals and societies', 'soc', 'apa', ['Test economic theory against real data.']), ee('business', 'Business management', 'Individuals and societies', 'soc', 'apa', ['Build it on secondary research. Your own research can only add to it.']),
  ee('history', 'History', 'Individuals and societies', 'soc', 'notes', ['Use footnotes or in-text citations, not both. This one uses footnotes.']),
  ee('geography', 'Geography', 'Individuals and societies', 'soc', 'apa', ['Give every map a number, a scale, a north arrow and a key.']), ee('psychology', 'Psychology', 'Individuals and societies', 'soc', 'apa', ['Use published research only. Don’t run your own experiment or survey.']),
  ee('philosophy', 'Philosophy', 'Individuals and societies', 'soc', 'apa'), ee('global-politics', 'Global politics', 'Individuals and societies', 'soc', 'apa'), ee('digital-society', 'Digital society', 'Individuals and societies', 'soc', 'apa'), ee('anthropology', 'Social and cultural anthropology', 'Individuals and societies', 'soc', 'apa'), ee('world-religions', 'World religions', 'Individuals and societies', 'soc', 'apa'),
  ee('language-a', 'Language A', 'Languages', 'lang', 'mla', ['Don’t use texts you study in your Language A course.']), ee('language-b', 'Language B', 'Languages', 'lang', 'mla', ['Write it in the language you’re learning, about texts first written in that language.', 'Translate any quotation from another language.']),
  ee('visual-arts', 'Visual arts', 'The arts', 'arts', 'mla', ['Caption and cite every image.']), ee('music', 'Music', 'The arts', 'arts', 'mla', ['Show clefs and key signatures on every score extract.']), ee('theatre', 'Theatre', 'The arts', 'arts', 'mla', ['Don’t link to audio or video.']), ee('film', 'Film', 'The arts', 'arts', 'mla', ['Write about at least two films.']), ee('dance', 'Dance', 'The arts', 'arts', 'mla'),
  ee('interdisciplinary', 'Two subjects (interdisciplinary)', 'Two subjects', 'soc', 'apa', ['The title page names both subjects and one framework.'], { fields: [['Subjects', 'subject', 'First subject and second subject'], ['Framework', 'framework', 'Sustainability, development, change'], CODE, WORDS] }),

  { id: 'ee-reflection', kind: 'core', subject: 'Extended essay reflective statement', group: 'Core and language', task: 'Reflective statement', guide: 'First assessment 2027', docs: one([
    ['', 'Write this after your viva voce. Pick two or three moments that changed how you worked, rather than telling the whole story.'], ['', 'Say what you learned about researching, and which skills you will use again.'], ['', 'Say what you would do differently, and why.'],
  ], 500), criteria: [['Reflection', 4]], rules: ['Examiners stop reading at 500 words.', 'Say how you changed, not only what you did.', 'It goes on the Reflection and Progress Form. Use More, Copy as plain text, then paste it in.', 'It doesn’t count towards the essay’s 4,000 words.'], from: 'schools', note: 'The 500 words come from the IB’s own subject brief. The marks come from school sites.', cite: 'apa', size: 12, spacing: 'onehalf', front: 'block', fields: [WORDS] },
  { id: 'tok-essay', kind: 'core', subject: 'Theory of knowledge essay', group: 'Core and language', task: 'Essay on a prescribed title', guide: 'First assessment 2022', docs: one([
    ['', 'Say how you read the title and which areas of knowledge you will use. Get to your argument quickly.'], ['', 'Make a claim about knowledge, support it with a specific real example, then test it against another view.'], ['', 'Do the same in the second area of knowledge, and compare the two.'], ['', 'Give your answer to the title and say what follows from it.'],
  ], 1600), notCounted: 'Acknowledgments, references, the bibliography, maps, charts, diagrams and tables. Quotations count.', criteria: [['A clear, coherent and critical exploration of the title', 10]],
    rules: ['Copy the prescribed title exactly. An essay on any other title gets zero.', 'No names, no session number and no personal code.', 'Leave out pictures unless the essay can’t do without them.'], from: 'ib', cite: 'mla', size: 12, spacing: 'double', front: 'block', fields: [WORDS] },
  { id: 'tok-exhibition', kind: 'core', subject: 'Theory of knowledge exhibition', group: 'Core and language', task: 'Commentary on three objects', guide: 'First assessment 2022', docs: one([1, 2, 3].map((n): Sec => [`Object ${n}`, 'Add a picture of the object with its source. Say what it is and its real-world context, why it belongs in the exhibition, and how it links to your prompt.']), 950),
    notCounted: 'Text on the objects themselves, acknowledgments, references and the bibliography.', criteria: [['How well the exhibition shows TOK in the world around us', 10]], rules: ['Use one IA prompt, exactly as it’s written, for all three objects.', 'Give the source of every picture, or say that the object is your own work.', 'No long footnotes or appendices.', ANON], from: 'ib', cite: 'mla', size: 11, spacing: 'onehalf', front: 'block', fields: [CODE, WORDS], question: 'Copy your IA prompt here, word for word' },
  essay('hl-essay-literature', 'HL essay: literature'), essay('hl-essay-lang-lit', 'HL essay: language and literature'),
]

/** Subjects whose documents are laid out the same way share one card. The subject still sets the title page, limits and rules. */
export interface Family { kind: Template['kind']; name: string; group: string; ids: string[] }
const JOINED: Family[] = [
  { kind: 'ia', name: 'Science', group: 'Sciences and maths', ids: ['ia-biology', 'ia-chemistry', 'ia-physics', 'ia-sehs'] },
  { kind: 'ia', name: 'Mathematics', group: 'Sciences and maths', ids: ['ia-maths-aa', 'ia-maths-ai'] },
  { kind: 'ia', name: 'History', group: 'Individuals and societies', ids: ['ia-history', 'ia-history-2028'] },
  { kind: 'ia', name: 'Social and cultural anthropology', group: 'Individuals and societies', ids: ['ia-anthropology-sl', 'ia-anthropology-hl'] },
  { kind: 'ee', name: 'Science and technology', group: 'By type', ids: ['ee-biology', 'ee-chemistry', 'ee-physics', 'ee-computer-science', 'ee-design-technology', 'ee-sehs', 'ee-ess'] },
  { kind: 'ee', name: 'Mathematics', group: 'By type', ids: ['ee-maths'] },
  { kind: 'ee', name: 'Humanities and social sciences', group: 'By type', ids: ['ee-economics', 'ee-business', 'ee-history', 'ee-geography', 'ee-psychology', 'ee-philosophy', 'ee-global-politics', 'ee-digital-society', 'ee-anthropology', 'ee-world-religions', 'ee-interdisciplinary'] },
  { kind: 'ee', name: 'Languages', group: 'By type', ids: ['ee-language-a', 'ee-language-b'] },
  { kind: 'ee', name: 'The arts', group: 'By type', ids: ['ee-visual-arts', 'ee-music', 'ee-theatre', 'ee-film', 'ee-dance'] },
  { kind: 'core', name: 'HL essay', group: 'Core and language', ids: ['hl-essay-literature', 'hl-essay-lang-lit'] },
]
export const FAMILIES: Family[] = [...JOINED, ...TEMPLATES.filter((t) => !JOINED.some((f) => f.ids.includes(t.id))).map((t) => ({ kind: t.kind, name: t.subject, group: t.group === 'Sciences' ? 'Sciences and maths' : t.group, ids: [t.id] }))]
export const familyOf = (id: string) => FAMILIES.find((f) => f.ids.includes(id))

export const findTemplate = (id?: string) => TEMPLATES.find((t) => t.id === id)
export const docFor = (t: Template, root: string) => t.docs.find((d) => root.replace(/^.*\//, '') === `${d.file}.tex`) ?? t.docs[0]

const tex = (s: string) => s.replace(/([&%$#_])/g, '\\$1').replace(/’/g, "'").replace(/“/g, '``').replace(/”/g, "''")

/** Two looks. Both follow the same rules; "adish" is modelled on Adish Parakh's own IAs and EE. */
export type Look = 'ib' | 'adish'
export const LOOKS: [Look, string, string][] = [['ib', 'IB standard', 'Arial-style font, plain cover'], ['adish', 'Adish edition', 'Palatino-style font, ruled title page']]
const label = (t: Template) => (t.kind === 'ee' ? 'Extended essay' : t.kind === 'ia' ? 'Internal assessment' : '')
/** The tall cover is for a title, a question and a few details. Longer lists, such as Economics, get a table. */
const tall = (t: Template) => t.fields.length <= 4
export function fieldsOf(t: Template, look: Look): Template['fields'] {
  if (look === 'ib' || t.id === 'tok-essay' || !tall(t)) return t.fields
  return [...(t.question ? [['Research question', 'question', t.question] as [string, string, string]] : []), ...t.fields, ['Session', 'session', 'May 2027']]
}

const BIB: Record<Look, Record<Template['cite'], string>> = {
  ib: { numeric: 'style=numeric-comp, sorting=none', apa: 'style=apa', mla: 'style=mla', notes: 'style=verbose-ibid' },
  adish: { numeric: 'style=ieee, sorting=none, urldate=long', apa: 'style=authoryear, dashed=false, maxcitenames=2, giveninits=true, uniquename=init, urldate=long', mla: 'style=mla', notes: 'style=verbose-ibid' },
}
const r2 = String.raw
const FONT: Record<Look, string> = {
  ib: r2`% The IB asks for a font such as Arial, at 11 points or more. For a serif font, delete the next three lines.
\@ifpackageloaded{fontspec}{\setsansfont{TeX Gyre Heros}}{\RequirePackage[T1]{fontenc}\RequirePackage{tgheros}}
\renewcommand{\familydefault}{\sfdefault}
\normalfont`,
  adish: r2`\@ifpackageloaded{fontspec}{\setmainfont{TeX Gyre Pagella}}{\RequirePackage[T1]{fontenc}\RequirePackage{tgpagella}}
\RequirePackage{microtype}
\normalfont`,
}
const HEAD: Record<Look, string> = {
  ib: '',
  adish: r2`\@ifpackageloaded{titlesec}{}{\RequirePackage{titlesec}}
\titleformat{\section}{\normalfont\Large\bfseries\setstretch{1.15}}{\thesection}{1em}{}
\titleformat{\subsection}{\normalfont\large\bfseries\setstretch{1.15}}{\thesubsection}{1em}{}
\titleformat{\subsubsection}{\normalfont\normalsize\bfseries\setstretch{1.15}}{\thesubsubsection}{1em}{}
\titlespacing*{\section}{0pt}{1.6em}{0.3em}
\titlespacing*{\subsection}{0pt}{1.1em}{0.2em}
\titlespacing*{\subsubsection}{0pt}{0.8em}{0.1em}
\RequirePackage{etoolbox}
\AtBeginEnvironment{table}{\setstretch{1.1}\renewcommand{\arraystretch}{1.25}}
\RequirePackage{enumitem}
\setlist{itemsep=0.2em, topsep=0.4em}
`,
}

function front(t: Template, look: Look): string {
  const F = fieldsOf(t, look), rows = (sc: string) => F.map(([l, m]) => r2`    ${sc}{${tex(l)}} & \csname ib${m}\endcsname \\`).join('\n')
  const toc = t.contents ? r2`  {\pagenumbering{roman}\pagestyle{empty}\setlength{\parskip}{0pt}${look === 'adish' ? r2`\setstretch{1.4}` : r2`\singlespacing`}\tableofcontents\thispagestyle{empty}\clearpage}\pagestyle{plain}%
` : ''
  const open = r2`\newcommand{\frontpage}{\hypersetup{pageanchor=false}%
`, shut = toc + r2`  \pagenumbering{arabic}\hypersetup{pageanchor=true}}`
  if (t.id === 'tok-essay' || (look === 'ib' && t.front === 'block')) return r2`\newcommand{\frontpage}{%
  {\singlespacing\centering{\Large\bfseries \@title\par}\vspace{0.8em}
${F.map(([l, m]) => r2`  \textbf{${tex(l)}:} \csname ib${m}\endcsname\par`).join('\n')}
  \vspace{1.2em}}}`
  const table = (sc: string) => r2`  \renewcommand{\arraystretch}{1.6}
  \begin{tabular}{@{}>{\raggedright}p{0.38\textwidth}>{\raggedright\arraybackslash}p{0.54\textwidth}@{}}
${rows(sc)}
  \end{tabular}\par
  \end{titlepage}
`
  if (look === 'ib') return open + r2`  \begin{titlepage}\centering\singlespacing
  \vspace*{4cm}
  {\LARGE\bfseries \@title\par}
  \vspace{2cm}
` + table('\\textbf') + shut
  const caps = r2`\newcommand{\ib@label}[1]{{\small\textls[120]{\MakeUppercase{#1}}\par}}
`
  if (!tall(t)) return caps + open + r2`  \begin{titlepage}\centering\setstretch{1.3}\setlength{\parskip}{0pt}\setlength{\parindent}{0pt}
  \vspace*{2cm}
  \rule{\linewidth}{0.6pt}\par\vspace{0.3cm}
  {\Large \@title\par}\vspace{0.3cm}
  \rule{\linewidth}{0.6pt}\par
  \vspace{1.6cm}
` + table('\\textsc') + shut
  const q = F.some((f) => f[1] === 'question')
  return caps + open + r2`  \begin{titlepage}\centering\setstretch{1.3}\setlength{\parskip}{0pt}\setlength{\parindent}{0pt}
  \vspace*{1cm}
  \ib@label{${tex(t.fields.some((f) => f[1] === 'subject') ? '\\ibsubject' : t.subject)}}
${label(t) ? `  \\ib@label{${label(t)}}\n` : ''}  \vspace{4cm}
  \rule{\textwidth}{0.6pt}\par\vspace{0.5cm}
  \ib@label{Title}\vspace{0.35cm}
  \parbox{0.8\textwidth}{\centering\large \@title\par}\par
  \vspace{0.5cm}\rule{\textwidth}{0.6pt}\par
  \vspace{1.6cm}
${q ? r2`  \ib@label{Research question}\vspace{0.35cm}
  \parbox{0.8\textwidth}{\centering\itshape \ibquestion\par}\par
` : ''}  \vfill
${F.filter(([, m]) => m !== 'question' && m !== 'subject').map(([l, m]) => m === 'session' ? r2`  \ib@label{\ibsession}` : r2`  {\small\textls[120]{\MakeUppercase{${tex(l)}:}} \ib${m}\par}`).join('\n')}
  \vspace*{1cm}
  \end{titlepage}
` + shut
}

/** The page layout. It copes with being loaded after a document's own packages, so it can restyle something that already exists. */
export function style(t: Template, look: Look = 'ib'): string {
  return r2`% Page layout for this document, made by Photon. You shouldn't need to change it.
\NeedsTeXFormat{LaTeX2e}
\ProvidesPackage{ibstyle}
\newif\ifhints \hintstrue
\newif\ifibbib \ibbibtrue
\DeclareOption{nohints}{\hintsfalse}
\DeclareOption{hints}{\hintstrue}
\DeclareOption{nobib}{\ibbibfalse}
\ProcessOptions\relax
\RequirePackage{geometry}
\geometry{a4paper, margin=2.54cm}
${FONT[look]}
\RequirePackage{amsmath, amssymb}
\RequirePackage{graphicx, booktabs, array, xcolor}
\RequirePackage{caption}
\captionsetup{font=small, labelfont=bf${look === 'adish' ? ', labelsep=period' : ''}}
\RequirePackage{setspace, lastpage}
\RequirePackage{csquotes}
${HEAD[look]}${t.group === 'Sciences' ? '\\RequirePackage{siunitx}\n\\sisetup{separate-uncertainty=true}\n' : ''}${/chemistry/.test(t.id) ? '\\@ifpackageloaded{mhchem}{}{\\RequirePackage[version=4]{mhchem}}\n' : ''}${/economics/.test(t.id) ? '\\RequirePackage{tikz}\n' : ''}${/computer/.test(t.id) ? '\\RequirePackage{listings}\n\\lstset{basicstyle=\\ttfamily\\small, keywordstyle={}, breaklines=true, frame=single}\n' : ''}\ifibbib
  \@ifpackageloaded{biblatex}{}{\RequirePackage[backend=biber, ${BIB[look][look === 'adish' && t.group === 'Mathematics' ? 'apa' : t.cite]}]{biblatex}${t.cite === 'notes' ? r2`
  \AtBeginDocument{\let\cite\footcite \let\parencite\footcite}% citations go in footnotes
  ` : ''}}
\fi
\@ifpackageloaded{hyperref}{}{\@ifpackageloaded{cleveref}{}{\RequirePackage{hyperref}}}
\@ifpackageloaded{hyperref}{\hypersetup{hidelinks}\urlstyle{same}}{\providecommand{\hypersetup}[1]{}}
${t.group === 'Mathematics' ? r2`\@ifundefined{proof}{\RequirePackage{amsthm}}{}
\@ifundefined{theorem}{\newtheorem{theorem}{Theorem}}{}
\@ifundefined{definition}{\theoremstyle{definition}\newtheorem{definition}{Definition}}{}
` : ''}${{ single: '\\singlespacing\n', onehalf: '\\onehalfspacing\n', double: '\\doublespacing\n' }[t.spacing]}${look === 'adish' ? '\\setlength{\\parindent}{1.25cm}\n\\setlength{\\parskip}{0.5em}' : '\\setlength{\\parindent}{0pt}\n\\setlength{\\parskip}{0.6em}'}
\pagestyle{plain}
% Grey notes that tell you what goes where. \usepackage[nohints]{ibstyle} hides them all.
\newcommand{\hint}[1]{\ifhints{\par\noindent\small\color{black!55}#1\par}\fi}
${front(t, look)}
`
}

export const FILL = '% ----- Fill these in -----'
export const magic = (t: Template, look: Look) => `% !Photon template = ${t.id}${look === 'ib' ? '' : `, ${look}`}`
export const fieldLines = (t: Template, look: Look, have: Record<string, string> = {}) => fieldsOf(t, look).map(([, m, v]) => `\\newcommand{\\ib${m}}{${have[m] ?? v}}`).join('\n')
export const counterLines = (t: Template) => `%TC:macro \\hint [ignore]${t.id === 'ia-classical-languages' ? '\n%TC:envir quote 0 ignore' : ''}`
export const FRONT = '%TC:ignore\n\\frontpage\n%TC:endignore'
export const sectionTex = ([h, hint, x]: [string, string, string?]) => `${h ? `\\section{${tex(h)}}\n` : ''}\\hint{${tex(hint)}}\n${x ? '\n' + x + '\n' : ''}`

/** Every file a new document starts with. With `from`, that text takes the place of the template's sections. */
export function files(t: Template, name: string, look: Look = 'ib', from?: { title?: string; body: string; extra?: string }): Record<string, string> {
  const out: Record<string, string> = { 'ibstyle.sty': style(t, look), 'references.bib': '% Your sources. Press Cite, then "Add a new source", and Photon fills this in for you.\n' }
  const asked = fieldsOf(t, look).some((f) => f[1] === 'question')
  for (const d of from ? t.docs.slice(0, 1) : t.docs) {
    const title = from ? from.title || tex(name) : (asked ? undefined : t.question) ?? (t.id === 'tok-essay' ? 'Copy the prescribed title here, word for word' : tex(d.label ?? name))
    out[`${d.file}.tex`] = `${magic(t, look)}
\\documentclass[a4paper, ${t.size}pt]{article}
\\usepackage[hints]{ibstyle} % change hints to nohints to hide the grey notes
${from?.extra ? from.extra + '\n' : ''}\\addbibresource{references.bib}

${FILL}
\\title{${title}}
${fieldLines(t, look)}

${counterLines(t)}
\\begin{document}
${FRONT}

${from ? from.body + '\n' : d.sections.map(sectionTex).join('\n')}
%TC:ignore
\\printbibliography[title={${t.cite === 'mla' ? 'Works cited' : t.cite === 'apa' || look === 'adish' ? 'References' : 'Bibliography'}}]
%TC:endignore

\\end{document}
`
  }
  return out
}

/** A plain document around imported text, for anything that isn't IB work. */
export const plain = (name: string, from: { title?: string; body: string; extra?: string }): Record<string, string> => ({ 'main.tex': `\\documentclass[a4paper, 11pt]{article}
\\usepackage[T1]{fontenc}
\\usepackage[margin=2.54cm]{geometry}
\\usepackage{amsmath, amssymb}
\\usepackage{graphicx, booktabs, array}
\\usepackage[hidelinks]{hyperref}
${from.extra ? from.extra + '\n' : ''}\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{0.6em}

\\title{${from.title || tex(name)}}
\\author{}
\\date{}

\\begin{document}
\\maketitle

${from.body}

\\end{document}
` })
