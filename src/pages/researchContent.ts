// Keep the evidence scope and qualifications in sync with PRD §6.
export const sources = {
  stress: ['Fincham et al. · 2023 review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9828383/'],
  pace: ['Fincham et al. · 2023 trial', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10719279/'],
  mood: ['Balban et al. · 2023 trial', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947/'],
  ratio: ['Exhale duration · 2023 trial', 'https://pubmed.ncbi.nlm.nih.gov/36871835/'],
  timing: ['4-7-8 · 2022 study', 'https://pubmed.ncbi.nlm.nih.gov/35822447/'],
  heart: ['Heart rate and breathing · 2025', 'https://pubmed.ncbi.nlm.nih.gov/40328963/'],
  variability: ['Laborde et al. · 2022 review', 'https://pubmed.ncbi.nlm.nih.gov/35623448/'],
  gentle: [
    'NHS · Gentle breathing',
    'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/',
  ],
  stop: ['NHS · When to stop', 'https://www.asph.nhs.uk/nervous-system-regulation'],
  sleep: ['Breathing before bed · 2026 review', 'https://pubmed.ncbi.nlm.nih.gov/41886931/'],
  box: ['Box breathing · 2026 review', 'https://pubmed.ncbi.nlm.nih.gov/42768274/'],
  pilot: ['One-minute practices · 2026 pilot', 'https://pubmed.ncbi.nlm.nih.gov/42002307/'],
  review: [
    'Breathing exercises in healthy adults · 2026 review',
    'https://pubmed.ncbi.nlm.nih.gov/43216945/',
  ],
  mechanisms: ['Zaccaro et al. · 2018 review', 'https://doi.org/10.3389/fnhum.2018.00353'],
  adult: ['Morgan et al. · 2025 review', 'https://pubmed.ncbi.nlm.nih.gov/39150318/'],
} as const;
export type Source = keyof typeof sources;
type Note = { title: string; copy: string; evidence: string; refs: Source[] };
export const notes: Record<string, Note> = {
  box: {
    title: 'Four equal parts',
    copy: 'Breathe in, pause, breathe out and pause again. Lamptide gives each part four seconds.',
    evidence:
      'Trials have used different groups, timings and measures of stress. Some results are encouraging, but the evidence for box breathing specifically is limited. No particular count has emerged as best.',
    refs: ['box', 'pilot'],
  },
  '478': {
    title: 'A pause after the inhale',
    copy: 'A seven-second hold separates a four-second inhale from an eight-second exhale.',
    evidence:
      'One study of 4-7-8 in young adults measured immediate changes in heart rate variability and blood pressure. It did not measure how quickly people fell asleep. A broader review of slow breathing before bed found more consistent benefits in sleep diaries and questionnaires than in objective sleep measurements.',
    refs: ['timing', 'sleep'],
  },
  coherent: {
    title: 'An even rhythm',
    copy: 'Breathe in and out for 5½ seconds each, without pauses. That works out to about 5½ breaths a minute.',
    evidence:
      'A trial compared this pace with 12 breaths a minute. Both groups reported less stress after four weeks. The researchers found no clear advantage for the slower pace.',
    refs: ['pace'],
  },
  calm: {
    title: 'More time breathing out',
    copy: 'A four-second inhale flows into a six-second exhale, with no pause in between.',
    evidence:
      'A 12-week trial in 100 healthy adults compared longer exhales with equal inhale and exhale times. The difference in stress between groups was small and statistically inconclusive. The study does not establish an ideal ratio.',
    refs: ['ratio'],
  },
  sigh: {
    title: 'Two inhales, one exhale',
    copy: 'A shorter second inhale follows the first. A long exhale completes the cycle.',
    evidence:
      'In a month-long trial, participants assigned to five minutes of daily cyclic sighing reported greater improvements in positive mood than those assigned to meditation. Even a shorter pilot tested a minute of repeated practice. Neither tells us what one sigh can do.',
    refs: ['mood', 'pilot'],
  },
};
export const findings: { title: string; copy: string; refs: Source[] }[] = [
  {
    title: 'People reported less stress on average',
    copy: 'A 2023 review pooled 12 randomized trials involving 785 adults for its stress analysis. On average, people practicing breathwork reported modestly less stress than comparison groups. Most trials had a moderate risk of bias. The analyses of anxiety and depressive symptoms drew on different sets of studies, 20 and 18 respectively.',
    refs: ['stress'],
  },
  {
    title: 'Slower breathing had no clear edge over faster pacing',
    copy: 'Researchers randomly assigned 400 people to about 5½ or 12 breaths a minute for about ten minutes daily. After four weeks, stress scores improved in both groups. The difference between groups was not statistically significant. This trial compared two paced exercises, so it cannot tell us how either would compare with doing nothing.',
    refs: ['pace'],
  },
  {
    title: 'Mood changed after short sessions',
    copy: 'In a 28-day trial, participants rated their mood before and after five minutes of breathwork or mindfulness meditation. The three breathing groups combined reported a larger rise in positive mood. The individual groups were small. A change immediately after practice does not establish a lasting benefit.',
    refs: ['mood'],
  },
  {
    title: 'Brief exercises have also been studied',
    copy: 'In a pilot study with 47 university students, anxiety fell more after a minute of box breathing or repeated sighing than in a group without an exercise. Reaction times were slower after both exercises. These early findings may not apply to other people or situations.',
    refs: ['pilot'],
  },
  {
    title: 'Sleep findings depend on how sleep is measured',
    copy: 'A review of nine studies involving 457 people found that participants often reported sleeping better after slow breathing before bed. Findings from devices and sleep labs were inconclusive. Studies also varied in how long people practiced. The review covered several techniques, so it cannot settle whether 4-7-8 helps with sleep.',
    refs: ['sleep'],
  },
  {
    title: 'How long do the effects last?',
    copy: 'A 2026 review looked beyond the first 24 hours in healthy adults. Across 12 studies with 1,521 participants, mental health outcomes on average favored breathing exercises. Results varied across studies. Longer follow-up is needed to learn how long any benefit lasts.',
    refs: ['review'],
  },
];
export const introduction =
  'In controlled studies, people practicing breathwork reported modestly less stress on average. In one trial of 400 people, breathing at 5½ breaths a minute had no clear advantage for stress over breathing at 12.';
export const SAFETY_POINTS: string[] = [
  'This site is an educational pacing tool, not medical advice, and is not a treatment for anxiety disorders, depression, or any condition.',
  'Stop if you feel dizzy, lightheaded or uncomfortable. Return to your usual breathing.',
  'If you are pregnant or have cardiovascular, respiratory, or panic-related conditions, check with a clinician before breath-hold practices.',
];

export const CRISIS_LINE = {
  text: 'If you are in crisis, seek professional help — in the US, call or text 988.',
  label: '988 Suicide & Crisis Lifeline',
  url: 'https://988lifeline.org',
};
