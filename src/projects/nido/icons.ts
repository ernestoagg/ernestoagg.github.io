/** Line icons on a 24 grid, as SVG strings for the mock-ups. */
export const ICON = {
  search: 'M10.5 4 a6.5 6.5 0 1 0 0.01 0 M15.3 15.3 L20 20',
  pin: 'M12 21 C8 16 5.5 13 5.5 9.8 a6.5 6.5 0 0 1 13 0 C18.5 13 16 16 12 21 Z M12 7.4 a2.4 2.4 0 1 0 0.01 0',
  map: 'M3.5 6.5 L9 4.5 L15 6.5 L20.5 4.5 V17.5 L15 19.5 L9 17.5 L3.5 19.5 Z M9 4.5 V17.5 M15 6.5 V19.5',
  menu: 'M4 7 H20 M4 12 H20 M4 17 H20',
  down: 'M6 9.5 L12 15.5 L18 9.5',
  next: 'M9.5 6 L15.5 12 L9.5 18',
  previous: 'M14.5 5 L7.5 12 L14.5 19',
  filters: 'M4 7 H20 M4 12 H20 M4 17 H20 M8 5 V9 M15 10 V14 M10 15 V19',
  heart: 'M12 20 C5 15.5 3 12 3 9 A4.6 4.6 0 0 1 12 7 A4.6 4.6 0 0 1 21 9 C21 12 19 15.5 12 20 Z',
  share:
    'M18 4 a2.6 2.6 0 1 0 0.01 0 M6 9.5 a2.6 2.6 0 1 0 0.01 0 M18 15 a2.6 2.6 0 1 0 0.01 0 M8.3 10.8 L15.7 7.2 M8.3 13.4 L15.7 16.8',
  person: 'M12 4.5 a3.8 3.8 0 1 0 0.01 0 M5 20 C5.5 15.8 8.5 14 12 14 C15.5 14 18.5 15.8 19 20',
  bed: 'M3.5 19 V6 M3.5 15 H20.5 V19 M3.5 11 H20.5 V15 M6.5 11 V8.5 H11 V11 M13 11 V8.5 H17.5 V11',
  bath: 'M3.5 12 H20.5 V14 a5 5 0 0 1 -5 5 H8.5 a5 5 0 0 1 -5 -5 Z M6 12 V6 a2 2 0 0 1 4 0 M7 19 L6 21 M17 19 L18 21',
  ruler: 'M4 4 H20 V20 H4 Z M4 9 H7 M4 14 H7 M9 20 V17 M14 20 V17',
  floors: 'M12 3.5 L21 8 L12 12.5 L3 8 Z M3 12.5 L12 17 L21 12.5 M3 16.5 L12 21 L21 16.5',
  photos: 'M4 4 H10 V10 H4 Z M14 4 H20 V10 H14 Z M4 14 H10 V20 H4 Z M14 14 H20 V20 H14 Z',
  expand: 'M14 4 H20 V10 M20 4 L13.5 10.5 M10 20 H4 V14 M4 20 L10.5 13.5',
};

export const icon = (name: keyof typeof ICON): string =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[name]}"/></svg>`;
