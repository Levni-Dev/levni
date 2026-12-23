// What people are asked to draw on /draw/. A new set is one more entry in PACKS: the picker, the drawing screen,
// the examples, the poster and the downloads read everything from here.
// Always ask for a thing you can see ("a ghost"), never for an idea ("hallucination"); the idea goes in `means`. A set has 9 or 12 drawings (rows of three).
export interface DrawItem {
  id: string;
  ask: string; // "Draw a"
  word: string; // "heart"
  means?: string; // what the icon stands for, when that has no shape of its own: ask for a ghost, get “hallucination”
  idea: string; // one line to get a stuck person going
  hints: string[][]; // examples to peek at: paths on a 24 grid. The first one is also the cover art. May be empty.
}
export interface DrawPack {
  id: string;
  title: string; // also on the poster: "Istanbul by Ada"
  line: string; // under the title on the picker
  color: string; // the card's ink; text on it is always --ink
  noSparkles?: boolean; // the coach objects to four-pointed stars
  place?: boolean; // the person names the place, and that becomes the title
  items: DrawItem[];
}

const ring = (x: number, y: number, r: number) => `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}Z`;

export const PACKS: DrawPack[] = [
  {
    id: 'agents',
    title: 'AI agents',
    line: 'No sparkles. No robots. Please.',
    color: '#ff39b4',
    noSparkles: true,
    items: [
      { id: 'agent', ask: 'Draw a', word: 'spy hat', means: 'agent', idea: 'We have enough robots.', hints: [['M3 10H21', 'M7 10L8.5 4H15.5L17 10', ring(8, 15.5, 2.7), ring(16, 15.5, 2.7), 'M10.7 15.5H13.3']] },
      { id: 'prompt', ask: 'Draw a', word: 'speech bubble', means: 'prompt', idea: 'You are a world-class illustrator…', hints: [['M4 5H20V16H12L8 20V16H4Z', 'M12 8V13']] },
      { id: 'thinking', ask: 'Draw an', word: 'hourglass', means: 'thinking', idea: 'Any second now.', hints: [['M6 3H18', 'M6 21H18', 'M7 3C7 9 17 15 17 21', 'M17 3C17 9 7 15 7 21']] },
      { id: 'hallucination', ask: 'Draw a', word: 'ghost', means: 'hallucination', idea: 'Very confident. Not there.', hints: [['M5 20V11A7 7 0 0 1 19 11V20L16.5 17.5L14.3 20L12 17.5L9.7 20L7.5 17.5Z', 'M9.5 11h.01', 'M14.5 11h.01']] },
      { id: 'memory', ask: 'Draw a', word: 'goldfish', means: 'memory', idea: 'You told it yesterday.', hints: [['M8 4H16', 'M9 4C2.5 8 2.5 20 12 20C21.5 20 21.5 8 15 4', 'M8.5 13C10.5 11 13 11 15 13C13 15 10.5 15 8.5 13Z', 'M15 13L17 11.5V14.5Z']] },
      { id: 'tool-use', ask: 'Draw a', word: 'hammer', means: 'tool use', idea: 'It has 400 tools. It opened a browser.', hints: [['M5 4H16V9H5Z', 'M10.5 9V21']] },
      { id: 'context-window', ask: 'Draw a', word: 'window', means: 'context window', idea: 'It was big. Then you pasted the PDF.', hints: [['M4 3H20V21H4Z', 'M12 3V21', 'M4 12H20']] },
      { id: 'human-in-the-loop', ask: 'Draw a', word: 'face in a circle', means: 'human in the loop', idea: 'You, clicking Allow.', hints: [[ring(12, 12, 9), ring(12, 9, 2.2), 'M7.5 17C7.5 12.5 16.5 12.5 16.5 17']] },
      { id: 'out-of-tokens', ask: 'Draw an', word: 'empty battery', means: 'out of tokens', idea: 'Come back at 5 pm.', hints: [['M3 8H18V16H3Z', 'M21 11V13', 'M6 10.8V13.2']] },
    ],
  },
  {
    id: 'istanbul',
    title: 'Istanbul',
    line: 'Tea first. Then draw it your way.',
    color: '#58c4f6',
    items: [
      { id: 'tea', ask: 'Draw a glass of', word: 'tea', idea: 'Small waist, no handle, too hot.', hints: [['M8 3C8 8 10 8.5 10 10.5C10 13 7.5 13.5 7.5 16.5C7.5 18.5 9 19 12 19C15 19 16.5 18.5 16.5 16.5C16.5 13.5 14 13 14 10.5C14 8.5 16 8 16 3Z', 'M5 21.5H19']] },
      { id: 'simit', ask: 'Draw a', word: 'simit', idea: 'A ring. The sesame is on you.', hints: [[ring(12, 12, 9), ring(12, 12, 4), 'M12 5.5h.01', 'M18 10.5h.01', 'M16 17h.01', 'M8 17h.01', 'M6 10.5h.01']] },
      { id: 'ferry', ask: 'Draw a', word: 'ferry', idea: 'The best commute in the world.', hints: [['M2 15H22L19 20H5Z', 'M5 15V11H18V15', 'M8 11V8H15V11', 'M10.5 8V4H13V8']] },
      { id: 'seagull', ask: 'Draw a', word: 'seagull', idea: 'It wants your simit.', hints: [['M2 9C6 6 10 8 12 12C14 8 18 6 22 9', 'M12 12C10.8 14 11 15.5 12 17C13 15.5 13.2 14 12 12Z']] },
      { id: 'cat', ask: 'Draw a', word: 'cat', idea: 'It owns the street. Show some respect.', hints: [['M5 9L6 3L10 6H14L18 3L19 9C20 15 17 20 12 20C7 20 4 15 5 9Z', 'M9 11.5h.01', 'M15 11.5h.01', 'M10.8 15L12 16L13.2 15']] },
      { id: 'tower', ask: 'Draw the', word: 'Galata Tower', idea: 'A tube with a pointy hat.', hints: [['M8 21V10H16V21Z', 'M7 10V8H17V10', 'M8 8L12 2L16 8', 'M11 21V17H13V21']] },
      { id: 'tram', ask: 'Draw the', word: 'tram', idea: 'Slower than walking. Worth it.', hints: [['M6 6H18V17H6Z', 'M6 12H18', 'M9 3L12 6L15 3', ring(9, 19.3, 1.3), ring(15, 19.3, 1.3)]] },
      { id: 'bridge', ask: 'Draw the', word: 'bridge', idea: 'Two continents, one line.', hints: [['M2 16H22', 'M7 20V5', 'M17 20V5', 'M2 13C4 12 6 9 7 5C9 14 15 14 17 5C18 9 20 12 22 13']] },
      { id: 'traffic', ask: 'Draw a', word: 'car', means: 'traffic', idea: 'Take your time. Everyone else is.', hints: [['M3 15V11L6 10L8 6H16L18 10L21 11V15Z', ring(7.5, 17, 1.8), ring(16.5, 17, 1.8)]] },
    ],
  },
  {
    id: 'london',
    title: 'London',
    line: 'Lovely weather for drawing indoors.',
    color: '#ff6b70',
    items: [
      { id: 'bus', ask: 'Draw a', word: 'big red bus', idea: 'Three will arrive at once.', hints: [['M4 3H20V17H4Z', 'M4 10H20', 'M9.3 3V10', 'M14.7 3V10', ring(8, 19, 1.7), ring(16, 19, 1.7)]] },
      { id: 'umbrella', ask: 'Draw an', word: 'umbrella', idea: 'The one you left on the train.', hints: [['M3 12A9 9 0 0 1 21 12Z', 'M12 12V18.5A2 2 0 0 0 16 18.5']] },
      { id: 'mug', ask: 'Draw a mug of', word: 'tea', idea: 'Milk goes in when? Draw carefully.', hints: [['M5 7H16V20H5Z', 'M16 10H20V16H16', 'M8.5 4V2.5', 'M12.5 4V2.5']] },
      { id: 'clock', ask: 'Draw the', word: 'clock tower', idea: 'Technically, Ben is the bell.', hints: [['M8 21V6H16V21Z', 'M8 6L12 2L16 6', ring(12, 10.5, 2.4)]] },
      { id: 'cab', ask: 'Draw a', word: 'black cab', idea: 'He knows a shortcut.', hints: [['M2 16V12L6 11L8 6H17L19 11L22 12V16Z', 'M10.5 6V4H14.5V6', ring(7, 17.5, 1.9), ring(17, 17.5, 1.9)]] },
      { id: 'phone-box', ask: 'Draw a', word: 'phone box', idea: 'For photos. Nobody has called since 2004.', hints: [['M6 3H18V21H6Z', 'M6 7H18', 'M9 10H15V18H9Z', 'M12 10V18', 'M9 14H15']] },
      { id: 'pigeon', ask: 'Draw a', word: 'pigeon', idea: 'Local. Unbothered.', hints: [['M3.5 9L7 7.5C8 4.5 12 5 12 8C12 11 16 11 21 13C18 17 14 18 10 17C7 16 6.5 12 7 9.5', 'M10.5 17V21', 'M13.5 17V21']] },
      { id: 'rain', ask: 'Draw the', word: 'rain', idea: 'A cloud and three drops.', hints: [['M7 13A4 4 0 0 1 7 6A5.5 5.5 0 0 1 17 6.5A3.5 3.5 0 0 1 17.5 13Z', 'M8 16L7 19', 'M12 16L11 20', 'M16 16L15 19']] },
      { id: 'queue', ask: 'Draw a', word: 'queue', idea: 'Three stick people will do. After you.', hints: [[ring(5, 7, 2), 'M5 9V15', 'M3.5 20L5 15L6.5 20', ring(12, 7, 2), 'M12 9V15', 'M10.5 20L12 15L13.5 20', ring(19, 7, 2), 'M19 9V15', 'M17.5 20L19 15L20.5 20']] },
    ],
  },
  {
    id: 'everyday',
    title: 'Everyday',
    line: 'The icons you tap all day. Do them better.',
    color: '#d6e521',
    // easy ones first; the ones people disagree about (save, settings) last
    items: [
      { id: 'heart', ask: 'Draw a', word: 'heart', idea: 'One line will do.', hints: [['M12 20C5 15 3 11.5 3 8.5C3 5.5 5.2 4 7.5 4C9.5 4 11 5 12 7C13 5 14.5 4 16.5 4C18.8 4 21 5.5 21 8.5C21 11.5 19 15 12 20Z']] },
      { id: 'home', ask: 'Draw a', word: 'home', idea: 'Yours, or the one every child draws.', hints: [['M3 11.5L12 4L21 11.5', 'M5.5 9.5V20H18.5V9.5', 'M10 20V14H14V20']] },
      { id: 'star', ask: 'Draw a', word: 'star', idea: 'Five points, six, or a sparkle.', hints: [['M12 3L14.6 9L21 9.6L16.2 13.9L17.6 20.3L12 17L6.4 20.3L7.8 13.9L3 9.6L9.4 9Z'], ['M12 3C12.6 9 15 11.4 21 12C15 12.6 12.6 15 12 21C11.4 15 9 12.6 3 12C9 11.4 11.4 9 12 3Z']] },
      { id: 'mail', ask: 'Draw an', word: 'envelope', means: 'mail', idea: 'A box with a V in it.', hints: [['M3 6H21V18H3Z', 'M3 6.5L12 13L21 6.5']] },
      { id: 'search', ask: 'Draw a', word: 'magnifying glass', means: 'search', idea: 'A circle and a stick.', hints: [[ring(10, 10, 6), 'M14.5 14.5L20 20']] },
      { id: 'lock', ask: 'Draw a', word: 'lock', idea: 'Open or shut, your call.', hints: [['M5 11H19V20H5Z', 'M8 11V8A4 4 0 0 1 16 8V11', 'M12 14.5V16.5']] },
      { id: 'bell', ask: 'Draw a', word: 'bell', idea: 'The one that keeps interrupting you.', hints: [['M5 17C7 15 7 13 7 10A5 5 0 0 1 17 10C17 13 17 15 19 17Z', 'M10 20H14']] },
      { id: 'trash', ask: 'Draw a', word: 'trash can', idea: 'With a lid, or already full.', hints: [['M4 7H20', 'M6 7L7 20H17L18 7', 'M9 7V4H15V7']] },
      { id: 'cart', ask: 'Draw a', word: 'cart', idea: 'A bag or a basket counts too.', hints: [['M3 4H6L8.5 15H18L20 7H7', ring(9.5, 18.8, 1.4), ring(17, 18.8, 1.4)], ['M5 8H19L20 20H4Z', 'M8.5 11V7A3.5 3.5 0 0 1 15.5 7V11']] },
      { id: 'camera', ask: 'Draw a', word: 'camera', idea: 'A box and a circle is a camera.', hints: [['M3 8H7.5L9 5H15L16.5 8H21V19H3Z', ring(12, 13, 3.5)]] },
      { id: 'save', ask: 'Draw a', word: 'floppy disk', means: 'save', idea: 'A square with a label. Ask your parents.', hints: [['M4 4H16L20 8V20H4Z', 'M8 4V9H15V4', 'M8 20V14H16V20']] },
      { id: 'settings', ask: 'Draw a', word: 'gear', means: 'settings', idea: 'A circle with teeth.', hints: [[ring(12, 12, 5), 'M12 7V3.5', 'M12 17V20.5', 'M7 12H3.5', 'M17 12H20.5', 'M8.5 8.5L6 6', 'M15.5 8.5L18 6', 'M8.5 15.5L6 18', 'M15.5 15.5L18 18']] },
    ],
  },
  {
    id: 'work',
    title: 'Work, honestly',
    line: 'Per my last drawing.',
    color: '#f7c744',
    items: [
      { id: 'coffee', ask: 'Draw the', word: 'coffee', idea: 'The only reason anyone is here.', hints: [['M5 8H16V15A4 4 0 0 1 12 19H9A4 4 0 0 1 5 15Z', 'M16 10H18A2.5 2.5 0 0 1 18 15H16', 'M8.5 5V3', 'M12.5 5V3']] },
      { id: 'meeting', ask: 'Draw a', word: 'calendar', means: 'meeting', idea: 'It could have been an email.', hints: [['M4 5H20V20H4Z', 'M4 9.5H20', 'M8 3V6.5', 'M16 3V6.5']] },
      { id: 'quick-question', ask: 'Draw a', word: 'question mark', means: 'quick question', idea: 'It is never quick.', hints: [['M7.5 8A4.5 4.5 0 1 1 13 12.4C12.2 12.8 12 13.5 12 15', 'M12 20h.01']] },
      { id: 'deadline', ask: 'Draw a', word: 'bomb', means: 'deadline', idea: 'A ball with a fuse. It was due yesterday.', hints: [[ring(10, 14, 6.5), 'M14.5 9.5L17 7', 'M17 7C18 4.5 20 4.5 21 6.5']] },
      { id: 'feedback', ask: 'Draw a', word: 'megaphone', means: 'feedback', idea: 'Can we make the logo bigger?', hints: [['M3 10V14H7L17 19V5L7 10Z', 'M20.5 9V15']] },
      { id: 'final-file', ask: 'Draw a', word: 'sheet of paper', means: 'final_v7', idea: 'There will be a v8.', hints: [['M6 3H14L19 8V21H6Z', 'M14 3V8H19', 'M9 13H16', 'M9 17H14']] },
      { id: 'focus-time', ask: 'Draw some', word: 'headphones', means: 'focus time', idea: 'Someone just booked over it.', hints: [['M4 14A8 8 0 0 1 20 14', 'M4 14H7.5V20H4Z', 'M16.5 14H20V20H16.5Z']] },
      { id: 'lunch', ask: 'Draw a', word: 'sandwich', means: 'lunch', idea: 'At your desk, obviously.', hints: [['M3 9L12 4L21 9Z', 'M3 12.5C6 14.5 9 10.5 12 12.5C15 14.5 18 10.5 21 12.5', 'M4 16H20V20H4Z']] },
      { id: 'friday', ask: 'Draw a', word: 'door', means: 'Friday', idea: '4:59 pm.', hints: [['M6 21V3H18V21', 'M3 21H21', 'M14.5 12h.01']] },
    ],
  },
  {
    id: 'city',
    title: 'My city',
    line: 'We don’t know your city. You do.',
    color: '#f28c38',
    place: true,
    // nothing to peek at: we have no idea what is on your postcard
    items: [
      { id: 'postcard', ask: 'What’s on', word: 'every postcard?', idea: 'A tower, a bridge, a statue.', hints: [] },
      { id: 'street-food', ask: 'What do you', word: 'eat at 2 am?', idea: 'A bun, a wrap, a bowl of something.', hints: [] },
      { id: 'transport', ask: 'How do you', word: 'get around?', idea: 'A bus, a bike, your shoes.', hints: [] },
      { id: 'animal', ask: 'Which animal', word: 'runs the place?', idea: 'Cat, pigeon, landlord.', hints: [] },
      { id: 'weather', ask: 'What’s the', word: 'weather doing?', idea: 'Right now, out of your window.', hints: [] },
      { id: 'drink', ask: 'What does', word: 'everyone drink?', idea: 'A cup, a glass, a bottle.', hints: [] },
      { id: 'ugly-building', ask: 'Which building', word: 'do you hate?', idea: 'A box with too many windows counts.', hints: [] },
      { id: 'secret', ask: 'What do', word: 'tourists miss?', idea: 'A bench, a café, a view.', hints: [] },
      { id: 'home-corner', ask: 'What says', word: 'you’re home?', idea: 'A door, a tree, a shop sign.', hints: [] },
    ],
  },
];
