// Sample wedding shown on /demo. Lives only in the browser: never sent to or saved in the database.
export const SAMPLE_NOTICE = 'Sample wedding. Example data to show how Wedflow works. Nothing here is real or saved.';
const addDays = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return d; };
const fmt = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const sample = {
 couple: 'Ananya & Kabir', city: 'Udaipur', daysToGo: 96, date: addDays(96).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
 tasks: [
  { id: 's1', title: 'Confirm the sangeet choreographer', meta: 'Overdue by 2 days · Photography and entertainment', late: true, owner: 'Kabir' },
  { id: 's2', title: 'Send save-the-dates to the guest list', meta: `Due ${fmt(addDays(4))} · Guests and invitations`, late: false, owner: 'Ananya' },
  { id: 's3', title: 'Book the mehendi artist', meta: `Due ${fmt(addDays(9))} · Beauty and grooming`, late: false, owner: 'Meera (Mom)' },
 ],
 done: 14, total: 38,
 ceremonies: [
  { title: 'Mehendi', date: fmt(addDays(94)), open: 3 },
  { title: 'Haldi', date: fmt(addDays(95)), open: 2 },
  { title: 'Sangeet', date: fmt(addDays(95)), open: 5 },
  { title: 'Wedding', date: fmt(addDays(96)), open: 7 },
  { title: 'Reception', date: fmt(addDays(97)), open: 4 },
 ],
 people: [
  { name: 'Ananya', role: 'Admin', side: 'Bride’s family' },
  { name: 'Meera (Mom)', role: 'Can edit', side: 'Bride’s family' },
  { name: 'Kabir', role: 'Admin', side: 'Groom’s family' },
  { name: 'Raj Uncle', role: 'View only', side: 'Groom’s family' },
 ],
};
