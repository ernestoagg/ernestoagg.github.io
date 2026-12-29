/** Line icons on a 24 grid, as SVG strings for the mock-ups. */
export const ICON = {
  menu: 'M4 7 H20 M4 12 H20 M4 17 H20',
  panel: 'M4 4 H10.5 V12 H4 Z M13.5 4 H20 V8.5 H13.5 Z M13.5 11.5 H20 V20 H13.5 Z M4 15 H10.5 V20 H4 Z',
  sheet: 'M6 3.5 H14 L18.5 8 V20.5 H6 Z M14 3.5 V8 H18.5 M9 12.5 H15.5 M9 16 H15.5',
  bell: 'M6 17 V11 a6 6 0 0 1 12 0 V17 L19.5 18.5 H4.5 Z M10 21 a2 2 0 0 0 4 0',
  gear: 'M12 8.5 a3.5 3.5 0 1 0 0.01 0 M12 2.8 V5.6 M12 18.4 V21.2 M2.8 12 H5.6 M18.4 12 H21.2 M5.5 5.5 L7.5 7.5 M16.5 16.5 L18.5 18.5 M18.5 5.5 L16.5 7.5 M7.5 16.5 L5.5 18.5',
  note: 'M5 4.5 H19 V15 L14.5 19.5 H5 Z M14.5 19.5 V15 H19 M8.5 9 H15.5 M8.5 12.5 H12.5',
  briefcase: 'M4 8 H20 V19 H4 Z M9 8 V5 H15 V8 M4 13 H20',
  cup: 'M5 9 H16 V15 a4 4 0 0 1 -4 4 H9 a4 4 0 0 1 -4 -4 Z M16 10.5 h1.5 a2.5 2.5 0 0 1 0 5 H16 M8 3.5 V6 M12 3.5 V6',
  pin: 'M12 21 C8 16 5.5 13 5.5 9.8 a6.5 6.5 0 0 1 13 0 C18.5 13 16 16 12 21 Z M12 7.4 a2.4 2.4 0 1 0 0.01 0',
  stopwatch: 'M12 6 a7.5 7.5 0 1 0 0.01 0 M12 9.5 V13.5 L14.5 15 M9.5 2.8 H14.5 M12 2.8 V6',
  recentre:
    'M12 6 a6 6 0 1 0 0.01 0 M12 10.5 a1.5 1.5 0 1 0 0.01 0 M12 2.5 V6 M12 18 V21.5 M2.5 12 H6 M18 12 H21.5',
  chevron: 'M9.5 6 L15.5 12 L9.5 18',
  plus: 'M12 5 V19 M5 12 H19',
  lock: 'M6 11 H18 V20 H6 Z M8.5 11 V7.5 a3.5 3.5 0 0 1 7 0 V11',
  box: 'M12 3 L20 7.5 V16.5 L12 21 L4 16.5 V7.5 Z M4 7.5 L12 12 L20 7.5 M12 12 V21',
  people:
    'M9 5 a3.5 3.5 0 1 0 0.01 0 M2.5 19.5 C3 15.500 6 14 9 14 C12 14 15 15.5 15.5 19.5 M16 5.5 a3 3 0 0 1 0 6 M17.5 14 C20 14.5 21.3 16.500 21.5 19.5',
  invoice: 'M6 3 H18 V21 L15 19 L12 21 L9 19 L6 21 Z M9 8 H15 M9 12 H15',
  creditNote: 'M6 3 H18 V21 L15 19 L12 21 L9 19 L6 21 Z M9 11 H15',
  cart: 'M3 4 H5.500 L8 15 H18 L20.500 7 H6.2 M9 18.500 a1 1 0 1 0 0.01 0 M17 18.500 a1 1 0 1 0 0.01 0',
  banknote: 'M3 6 H21 V18 H3 Z M12 9.500 a2.500 2.500 0 1 0 0.01 0',
  card: 'M3 6 H21 V18 H3 Z M3 10 H21 M6.500 14.500 H10',
  book: 'M4 4.500 H10 a2 2 0 0 1 2 2 V20 a2 2 0 0 0 -2 -2 H4 Z M20 4.500 H14 a2 2 0 0 0 -2 2 V20 a2 2 0 0 1 2 -2 H20 Z',
};

export const icon = (path: string): string =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
