const base = { text: '#ececef', muted: '#9a9aa4', onAccent: '#121214', danger: '#ff6b6b' };

export const THEMES = {
  violet: { ...base, name: 'Violet', background: '#121214', surface: '#1c1c21', raised: '#2e2e36', border: '#2b2b32', accent: '#9d6bff' },
  ocean: { ...base, name: 'Ocean', background: '#0f1418', surface: '#182027', raised: '#2a3640', border: '#26323b', accent: '#22c1ff' },
  forest: { ...base, name: 'Forest', background: '#101412', surface: '#19211d', raised: '#2b3831', border: '#28342d', accent: '#1ed92f' },
  ember: { ...base, name: 'Ember', background: '#151210', surface: '#211c19', raised: '#382f2a', border: '#352d28', accent: '#ff8a2a' },
  crimson: { ...base, name: 'Crimson', background: '#151011', surface: '#21191a', raised: '#382a2c', border: '#35282a', accent: '#ff4d5e' },
};

export type ThemeId = keyof typeof THEMES;
export type Theme = (typeof THEMES)[ThemeId];
