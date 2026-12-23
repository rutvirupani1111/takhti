// Content for a visitor's private demo board. Every visitor gets a fresh copy that is deleted after 24 hours.

export const DEMO_HOURS = 24;

export function demoSeed() {
  return {
    notes: [
      { text: 'Milk, bread and eggs', color: 'yellow', by: 'Mummy' },
      { text: 'दादी जी की दवा कल खत्म हो जाएगी', color: 'pink', by: 'Papa' },
      { text: 'Riya has a school trip on Friday. Sign the form.', color: 'blue', by: 'Riya' },
      { text: 'પાણીનું બિલ ભરવાનું છે', color: 'green', by: 'Mummy' },
    ],
    reminders: [
      { text: 'Water the plants', time: '07:30' },
      { text: 'शाम की आरती', time: '19:00' },
      { text: 'BP tablet for Dadi', time: '21:00' },
    ],
    photos: [
      { src: '/img/sample-diyas.svg', cap: 'Diwali diyas' },
      { src: '/img/sample-kites.svg', cap: 'Kites on Uttarayan' },
      { src: '/img/sample-hills.svg', cap: 'Evening walk' },
    ],
    slides: [
      { title: 'Masala dosa', price: '₹80', body: 'With sambar and two chutneys', color: 'turmeric' },
      { title: 'आज की खास थाली', price: '₹120', body: 'दाल, सब्ज़ी, चार रोटी और चावल', color: 'slate' },
      { title: 'Filter coffee', price: '₹30', body: 'Fresh every morning from 8 am', color: 'green' },
      { title: 'Open every day', price: '', body: '8 am to 10 pm', color: 'blue' },
    ],
    token: { n: 23, label: 'Counter 1' },
    slideSec: 8,
  };
}
