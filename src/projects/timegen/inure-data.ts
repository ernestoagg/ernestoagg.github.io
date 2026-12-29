/** Sample data of the Inure mock-up. Its interface only exists in English, so it is not translated. */
import { ICON } from './icons';

export const TABS = [
  ['Dashboard', ICON.panel],
  ['Operations', ICON.briefcase],
  ['Accounting', ICON.book],
  ['Settings', ICON.gear],
] as const;

/** [customer, date, number, amount, state] */
export const INVOICES = [
  ['Fjellvik Bygg', '18.11.2025', '#26', '12 500 kr', 'Draft'],
  ['Lysbukta Renhold', '03.11.2025', '#25', '8 750 kr', 'Overdue'],
  ['Tindvoll Eiendom', '21.10.2025', '#24', '23 100 kr', 'Overdue'],
  ['Granmo Tak', '09.10.2025', '#23', '4 900 kr', 'Draft'],
] as const;

/** Operations menu: [group, [[entry, icon, colour, locked]]] */
export const OPERATIONS = [
  [
    'Business',
    [
      ['Items', ICON.box, '#e2554b', false],
      ['Contacts', ICON.people, '#3a78d8', false],
    ],
  ],
  [
    'Sales',
    [
      ['Invoices', ICON.invoice, '#2f9e6b', false],
      ['Credit Notes', ICON.creditNote, '#7a62d6', true],
      ['Purchase Orders', ICON.cart, '#e08a2c', true],
      ['Bills', ICON.banknote, '#9b4fc4', true],
      ['Expenses', ICON.card, '#2f86c9', false],
    ],
  ],
] as const;
