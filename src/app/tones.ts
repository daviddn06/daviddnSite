/* A colour for each company and project, and one of my own for the pages
   about me. Light, then dark: the page, the ribbon and the ribbon's core. */
export type Tone = [ground: string, ribbon: string, core: string];
export const TONES: Record<string, [Tone, Tone]> = {
  shosoft: [['#F0E6F4', '#E0C8E9', '#CDA7DC'], ['#1B131F', '#33203C', '#4D2F5B']],
  reve: [['#EDEBE4', '#DAD6C9', '#C3BEAD'], ['#171715', '#2A2A26', '#3D3C36']],
  sightpane: [['#E4ECF2', '#C8D8E4', '#A8C0D2'], ['#12181D', '#22303A', '#33485A']],
  vecka: [['#E4ECFD', '#C3D6FB', '#9CBBF7'], ['#10162A', '#1C2D55', '#284480']],
  handoff: [['#E3F1E8', '#C1E2CE', '#98CEAD'], ['#111A15', '#1D3728', '#2A523B']],
  wedge: [['#F7EAE4', '#EFCFC1', '#E3AE98'], ['#1E1613', '#3D2922', '#5D3A2E']],
  me: [['#F7F1DF', '#F1E1AE', '#E8CD76'], ['#191610', '#372F1A', '#554824']],
};
export const toneOf = (slug?: string) => {
  const k = slug?.split('-')[0] ?? 'me';
  return k in TONES ? k : 'me';
};
