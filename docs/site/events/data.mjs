// The 45 events: nine holidays, eight of the owner's own and twenty-eight characters' days. `main` and `accent` are OKLCH hues with a chroma; palettes.mjs turns them into every theme.
// `e` holds the colours an effect draws with. Words come from docs/content.md, never from here.
export const events = [
  { id: 'new-year', title: "New Year's Day", heading: "New Year's Day", when: '1 January', kind: 'uae', main: [268, 0.05], accent: [88, 0.11], e: ['#e8c777', '#c9d6ea', '#7f9bea'], light: ['#a87a12', '#3450b4', '#5f7de0'] },
  { id: 'eid-al-fitr', title: 'Eid Al Fitr', heading: 'Eid Al Fitr', when: '1 to 3 Shawwal', kind: 'uae', main: [165, 0.042], accent: [160, 0.11], e: ['#d9a93a', '#1c9a6c', '#f6e7bd'] },
  { id: 'arafah', title: 'Arafah Day', heading: 'Arafah Day', when: '9 Dhu Al-Hijjah', kind: 'uae', main: [80, 0.035], dark: [55, 0.03], accent: [68, 0.08], e: ['#e6c88f', '#fff3d6', '#c79a5b'] },
  { id: 'eid-al-adha', title: 'Eid Al Adha', heading: 'Eid Al Adha', when: '10 to 12 Dhu Al-Hijjah', kind: 'uae', main: [95, 0.05], dark: [155, 0.05], accent: [150, 0.09], e: ['#b0803a', '#2f7d4f', '#e9d9ae'] },
  { id: 'hijri-new-year', title: 'Islamic New Year', heading: 'Islamic New Year', when: '1 Muharram', kind: 'uae', main: [285, 0.05], accent: [195, 0.08], e: ['#dfe6f5', '#6f78cf', '#58b3b3'], light: ['#ffffff', '#4a53b5', '#237f80'] },
  { id: 'mawlid', title: "Prophet Muhammad's Birthday ﷺ", heading: "Prophet Muhammad's Birthday ﷺ", when: '12 Rabi Al-Awwal', kind: 'uae', main: [140, 0.04], accent: [145, 0.1], e: ['#cda84c', '#6fae7c', '#fbf6e6'], light: ['#94700f', '#2f7a41', '#fbf6e6'] },
  { id: 'flag-day', title: 'UAE Flag Day', heading: 'UAE Flag Day', when: '3 November', kind: 'uae', main: [150, 0.022], accent: [24, 0.17], e: ['#00843d', '#ffffff', '#111111', '#c8102e'] },
  { id: 'commemoration', title: 'Commemoration Day', heading: 'Commemoration Day', when: '30 November', kind: 'uae', main: [250, 0], accent: [250, 0], e: ['#8a8f94'], quiet: true },
  { id: 'national-day', title: 'National Day, Eid Al Etihad', heading: 'UAE National Day · Eid Al Etihad', when: '2 and 3 December', kind: 'uae', main: [155, 0.04], accent: [25, 0.18], e: ['#00a24b', '#ffffff', '#e0202f', '#0b0b0b'] },
  { id: 'star-rail', title: 'Honkai: Star Rail', heading: 'Honkai: Star Rail', when: '26 April', kind: 'personal', main: [292, 0.06], accent: [300, 0.14], e: ['#f2cf7b', '#a88bf0', '#ffffff'], art: ['Firefly', 'Cerydra', 'Sparkle', 'Sparxie', 'Robin'] },
  { id: 'wuthering-waves', also: 'rover', title: 'Wuthering Waves', heading: 'Wuthering Waves', when: '23 May', kind: 'personal', main: [215, 0.02], accent: [95, 0.1], e: ['#d9c27a', '#7f98a8', '#2c3b45'], light: ['#94780f', '#456273', '#2c3b45'], art: ['Jinhsi', 'Jianxin', 'Cartethyia', 'Carlotta', 'Rover (female)', 'Rover (male)', 'Denia'] },
  { id: 'zenless', title: 'Zenless Zone Zero', heading: 'Zenless Zone Zero', when: '4 July', kind: 'personal', main: [112, 0.09], dark: [110, 0.012], accent: [40, 0.17], e: ['#d6f02c', '#ff6a1f', '#191919', '#2bd0d0'], art: ['Astra Yao', 'Robin', 'Miyabi', 'Remielle', 'Alice'] },
  { id: 'birthday', title: 'My birthday', heading: "snowy's birthday", when: '25 August', kind: 'personal', main: [10, 0.055], accent: [2, 0.16], e: ['#ff7f9f', '#ffd36b', '#7fd6ef', '#b79bf5'] },
  { id: 'miku', title: 'Hatsune Miku', heading: 'Hatsune Miku', when: '31 August', kind: 'personal', main: [190, 0.09], accent: [355, 0.17], e: ['#39c5bb', '#e12885', '#ffffff'], art: ['Hatsune Miku', 'Kasane Teto', 'Kagamine Rin', 'Kagamine Len'] },
  { id: 'programmers', title: "Programmer's Day", heading: "Programmer's Day", when: 'Day 256', kind: 'personal', main: [128, 0.045], accent: [135, 0.14], e: ['#5fbf3f', '#f2b632', '#4a90e2'] },
  { id: 'genshin', also: 'ayaka', title: 'Genshin Impact', heading: 'Genshin Impact', when: '28 September', kind: 'personal', main: [240, 0.05], accent: [60, 0.1], e: ['#74c2a8', '#fab632', '#af8ec1', '#a5c83b', '#4cc2f1', '#ef7938', '#9fd6e3'], art: ['Furina', 'Anastasya', 'Navia', 'Columbina', 'Sandrone', 'Citlali', 'Ayaka', 'Raiden', 'Yoimiya', 'Kokomi'] },
  { id: 'strinova', title: 'Strinova', heading: 'Strinova', when: '22 November', kind: 'personal', main: [75, 0.018], accent: [262, 0.17], e: ['#2f5bea', '#ff8a3c', '#ffffff'], art: ['Michele'] },

  // Characters' birthdays, on their official dates.
  { id: 'furina', title: "Furina’s birthday", name: 'Furina', when: '13 October', kind: 'cast', from: 'genshin', main: [255, 0.055], accent: [262, 0.15], e: [] },
  { id: 'navia', title: "Navia’s birthday", name: 'Navia', when: '16 August', kind: 'cast', from: 'genshin', main: [88, 0.05], dark: [60, 0.02], accent: [75, 0.11], e: [] },
  { id: 'columbina', title: "Columbina’s birthday", name: 'Columbina', when: '14 January', kind: 'cast', from: 'genshin', main: [292, 0.035], accent: [285, 0.1], e: [] },
  { id: 'sandrone', title: "Sandrone’s birthday", name: 'Sandrone', when: '13 January', kind: 'cast', from: 'genshin', main: [45, 0.03], accent: [22, 0.12], e: [] },
  { id: 'citlali', title: "Citlali’s birthday", name: 'Citlali', when: '20 January', kind: 'cast', from: 'genshin', main: [310, 0.05], accent: [340, 0.14], e: [] },
  { id: 'ayaka', title: "Kamisato Ayaka’s birthday", name: 'Kamisato Ayaka', when: '28 September', kind: 'cast', from: 'genshin', main: [238, 0.04], accent: [5, 0.11], e: [] },
  { id: 'raiden', title: "Raiden Shogun’s birthday", name: 'Raiden Shogun', when: '26 June', kind: 'cast', from: 'genshin', main: [300, 0.07], accent: [305, 0.17], e: [] },
  { id: 'yoimiya', title: "Yoimiya’s birthday", name: 'Yoimiya', when: '21 June', kind: 'cast', from: 'genshin', main: [50, 0.06], accent: [35, 0.17], e: [] },
  { id: 'kokomi', title: "Sangonomiya Kokomi’s birthday", name: 'Sangonomiya Kokomi', when: '22 February', kind: 'cast', from: 'genshin', main: [210, 0.045], accent: [10, 0.12], e: [] },
  { id: 'anastasya', title: "Anastasya’s birthday", name: 'Anastasya', when: '22 December', kind: 'cast', from: 'genshin', main: [232, 0.035], accent: [245, 0.1], e: [] },
  { id: 'jinhsi', title: "Jinhsi’s birthday", name: 'Jinhsi', when: '6 March', kind: 'cast', from: 'wuthering-waves', main: [92, 0.035], accent: [195, 0.08], e: [] },
  { id: 'jianxin', title: "Jianxin’s birthday", name: 'Jianxin', when: '6 April', kind: 'cast', from: 'wuthering-waves', main: [172, 0.035], accent: [170, 0.09], e: [] },
  { id: 'astra', title: "Astra Yao’s birthday", name: 'Astra Yao', when: '31 January', kind: 'cast', from: 'zenless', main: [20, 0.035], accent: [25, 0.17], e: [] },
  { id: 'miyabi', also: 'firefly', title: "Hoshimi Miyabi’s birthday", name: 'Hoshimi Miyabi', when: '19 June', kind: 'cast', from: 'zenless', main: [268, 0.045], accent: [258, 0.16], e: [] },
  { id: 'alice', title: "Alice Thymefield’s birthday", name: 'Alice Thymefield', when: '30 August', kind: 'cast', from: 'zenless', main: [255, 0.04], accent: [5, 0.12], e: [] },
  { id: 'remielle', title: "Remielle Dan’s birthday", name: 'Remielle Dan', when: '14 March', kind: 'cast', from: 'zenless', main: [295, 0.045], accent: [298, 0.13], e: [] },
  { id: 'michele', title: "Michele’s birthday", name: 'Michele', when: '25 March', kind: 'cast', from: 'strinova', main: [262, 0.05], accent: [58, 0.14], e: [] },
  { id: 'teto', title: "Kasane Teto’s birthday", name: 'Kasane Teto', when: '1 April', kind: 'cast', from: 'miku', main: [15, 0.05], accent: [18, 0.19], e: [] },
  { id: 'rin-len', title: "Kagamine Rin and Len’s birthday", name: 'Kagamine Rin and Len', when: '27 December', kind: 'cast', from: 'miku', main: [90, 0.09], accent: [55, 0.15], e: [] },

  // Characters without an official birthday: the first day they could be played. Robin’s is from Honkai: Star Rail.
  { id: 'firefly', also: 'miyabi', title: "Firefly’s release day", name: 'Firefly', when: '19 June', kind: 'cast', from: 'star-rail', main: [172, 0.045], accent: [45, 0.15], e: [] },
  { id: 'cerydra', title: "Cerydra’s release day", name: 'Cerydra', when: '3 September', kind: 'cast', from: 'star-rail', main: [225, 0.04], accent: [82, 0.1], e: [] },
  { id: 'sparkle', title: "Sparkle’s release day", name: 'Sparkle', when: '29 February', kind: 'cast', from: 'star-rail', main: [12, 0.045], accent: [28, 0.17], e: [] },
  { id: 'sparxie', title: "Sparxie’s release day", name: 'Sparxie', when: '3 March', kind: 'cast', from: 'star-rail', main: [345, 0.055], accent: [352, 0.17], e: [] },
  { id: 'robin', title: "Robin’s release day", name: 'Robin', when: '8 May', kind: 'cast', from: 'star-rail', main: [280, 0.04], accent: [200, 0.09], e: [] },
  { id: 'carlotta', title: "Carlotta’s release day", name: 'Carlotta', when: '2 January', kind: 'cast', from: 'wuthering-waves', main: [245, 0.025], accent: [355, 0.13], e: [] },
  { id: 'cartethyia', title: "Cartethyia’s release day", name: 'Cartethyia', when: '12 June', kind: 'cast', from: 'wuthering-waves', main: [205, 0.05], accent: [215, 0.1], e: [] },
  { id: 'denia', title: "Denia’s release day", name: 'Denia', when: '21 May', kind: 'cast', from: 'wuthering-waves', main: [335, 0.035], accent: [48, 0.15], e: [] },
  { id: 'rover', title: "Rover’s release day", name: 'Rover', when: '23 May', kind: 'cast', from: 'wuthering-waves', main: [90, 0.015], accent: [88, 0.09], e: [] },
];

/** The part of docs/content.md under one of the message headings, as { greeting, lines }. */
export function messages(markdown) {
  const at = markdown.indexOf('## UAE holiday messages');
  const found = new Map();
  for (const block of markdown.slice(at).split(/^### /m).slice(1)) {
    const [name, ...rest] = block.split('\n');
    const lines = rest.join('\n').split(/^## /m)[0].trim().split(/\n\s*\n/).filter(line => line !== '— snowy').map(line => line.replaceAll('\n', ' '));
    const bold = /^\*\*(.+)\*\*$/.exec(lines[0]);
    found.set(name.trim(), { greeting: bold ? bold[1] : '', lines: bold ? lines.slice(1) : lines });
  }
  return found;
}
