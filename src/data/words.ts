import { WordItem } from '../types';

export const CATEGORIES = {
  SCIFI: 'Sci-Fi',
  CODING: 'Coding',
  MOVIES: 'Movies',
  POPCULTURE: 'Pop Culture',
  MYTHOLOGY: 'Mythology',
  HARDCORE: 'Hardcore',
};

export const WORD_LIST: WordItem[] = [
  // Sci-Fi
  { word: 'TELEPORT', category: CATEGORIES.SCIFI, hint: 'Instant travel across space without walking.' },
  { word: 'CYBORG', category: CATEGORIES.SCIFI, hint: 'Part human, part machine, fully awesome.' },
  { word: 'SUPERNOVA', category: CATEGORIES.SCIFI, hint: 'The spectacular, explosive death of a giant star.' },
  { word: 'XENOMORPH', category: CATEGORIES.SCIFI, hint: 'The acid-blooded nightmare creature from the movie Alien.' },
  { word: 'MULTIVERSE', category: CATEGORIES.SCIFI, hint: 'Infinite parallel dimensions where you might be a superhero.' },
  { word: 'HOVERBOARD', category: CATEGORIES.SCIFI, hint: 'A skateboard that leaves wheels behind and floats.' },
  { word: 'STARSHIP', category: CATEGORIES.SCIFI, hint: 'Cruising through interstellar galaxies in a mega vessel.' },
  { word: 'TIMEWARP', category: CATEGORIES.SCIFI, hint: 'A bend in the space-time continuum.' },
  { word: 'ANDROMEDA', category: CATEGORIES.SCIFI, hint: 'Our closest spiral galaxy neighbor.' },
  { word: 'NEBULA', category: CATEGORIES.SCIFI, hint: 'A cosmic cloud of gas and dust where baby stars are born.' },

  // Coding
  { word: 'TYPESCRIPT', category: CATEGORIES.CODING, hint: 'Javascript with training wheels and compile-time safety.' },
  { word: 'RECURSION', category: CATEGORIES.CODING, hint: 'To understand this, you must first understand this.' },
  { word: 'COMPILER', category: CATEGORIES.CODING, hint: 'Translates human code-babble into 1s and 0s.' },
  { word: 'ASYNCHRONOUS', category: CATEGORIES.CODING, hint: 'Do not wait up! Let it finish in the background.' },
  { word: 'CALLBACK', category: CATEGORIES.CODING, hint: 'A function passed to another function to run later.' },
  { word: 'ALGORITHM', category: CATEGORIES.CODING, hint: 'A step-by-step recipe used by programmers to solve a puzzle.' },
  { word: 'DEPRECATED', category: CATEGORIES.CODING, hint: 'Outdated, uncool, and scheduled for deletion soon.' },
  { word: 'MIDDLEWARE', category: CATEGORIES.CODING, hint: 'The glue that catches requests between client and server.' },
  { word: 'BOOTSTRAP', category: CATEGORIES.CODING, hint: 'Loading up a system from its bare metal origins.' },
  { word: 'REPOSITORY', category: CATEGORIES.CODING, hint: 'Where developers store their code and merge conflicts.' },

  // Movies
  { word: 'BLOCKBUSTER', category: CATEGORIES.MOVIES, hint: 'A massive cinema hit that blows up the box office.' },
  { word: 'AVATAR', category: CATEGORIES.MOVIES, hint: 'Tall blue humanoids riding banshees in Pandora.' },
  { word: 'GLADIATOR', category: CATEGORIES.MOVIES, hint: 'Are you not entertained in the Roman Colosseum?' },
  { word: 'INCEPTION', category: CATEGORIES.MOVIES, hint: 'A dream within a dream within a spinning top.' },
  { word: 'INTERSTELLAR', category: CATEGORIES.MOVIES, hint: 'Love crossing gravity fields and black hole dimensions.' },
  { word: 'TERMINATOR', category: CATEGORIES.MOVIES, hint: 'A chrome cyborg assassin who promises: I will be back.' },
  { word: 'JURASSIC', category: CATEGORIES.MOVIES, hint: 'Cloning dinosaurs for an amusement park gone wrong.' },
  { word: 'SOUNDTRACK', category: CATEGORIES.MOVIES, hint: 'The epic musical notes playing in the cinematic background.' },
  { word: 'CLIFFHANGER', category: CATEGORIES.MOVIES, hint: 'Leaving the viewer in absolute suspense until the sequel.' },
  { word: 'PROTAGONIST', category: CATEGORIES.MOVIES, hint: 'The hero or lead star driving the whole plot.' },

  // Pop Culture
  { word: 'INFLUENCER', category: CATEGORIES.POPCULTURE, hint: 'Someone with a camera, ring light, and millions of followers.' },
  { word: 'METAVERSE', category: CATEGORIES.POPCULTURE, hint: 'Virtual reality worlds where people hang out as 3D avatars.' },
  { word: 'CLICKBAIT', category: CATEGORIES.POPCULTURE, hint: 'You will NOT believe what this simple word means!' },
  { word: 'FEASTABLES', category: CATEGORIES.POPCULTURE, hint: 'Vibrant, mouth-watering chocolate bars made by MrBeast.' },
  { word: 'PODCAST', category: CATEGORIES.POPCULTURE, hint: 'Two people in front of high-end mics talking for three hours.' },
  { word: 'MEMELORD', category: CATEGORIES.POPCULTURE, hint: 'A champion who posts the funniest viral images online.' },
  { word: 'TIKTOK', category: CATEGORIES.POPCULTURE, hint: 'Endless vertical scrolling of dances and life hacks.' },
  { word: 'HASHTAG', category: CATEGORIES.POPCULTURE, hint: 'The pound symbol used to group social media trends.' },
  { word: 'BINGEWATCH', category: CATEGORIES.POPCULTURE, hint: 'Viewing an entire season of a show in a single sitting.' },
  { word: 'SOUNDBITE', category: CATEGORIES.POPCULTURE, hint: 'A brief, extremely memorable audio clip from a speech.' },

  // Mythology
  { word: 'VALHALLA', category: CATEGORIES.MYTHOLOGY, hint: 'The majestic, gold-shielded hall where Viking warriors feast.' },
  { word: 'POSEIDON', category: CATEGORIES.MYTHOLOGY, hint: 'The ocean-shaking Greek god wielding a mighty trident.' },
  { word: 'RAGNAROK', category: CATEGORIES.MYTHOLOGY, hint: 'The ultimate Norse end-of-the-world battle.' },
  { word: 'MINOTAUR', category: CATEGORIES.MYTHOLOGY, hint: 'Half-man, half-bull monster locked in a giant maze.' },
  { word: 'PEGASUS', category: CATEGORIES.MYTHOLOGY, hint: 'The legendary winged white horse born of Medusa.' },
  { word: 'CHIMERA', category: CATEGORIES.MYTHOLOGY, hint: 'A fire-breathing hybrid monster: lion, goat, and snake.' },
  { word: 'ODYSSEY', category: CATEGORIES.MYTHOLOGY, hint: 'An epic ten-year sea journey to find home.' },
  { word: 'HERCULES', category: CATEGORIES.MYTHOLOGY, hint: 'The strongest demigod, famous for twelve impossible labors.' },
  { word: 'ZEUS', category: CATEGORIES.MYTHOLOGY, hint: 'Lobs lightning bolts from the summit of Mount Olympus.' },
  { word: 'VALKYRIE', category: CATEGORIES.MYTHOLOGY, hint: 'Norse shieldmaidens choosing who lives and dies in battle.' },

  // Hardcore
  { word: 'SPHINX', category: CATEGORIES.HARDCORE, hint: 'Egyptian lion-human hybrid famous for lethal riddles.' },
  { word: 'CRYPTIC', category: CATEGORIES.HARDCORE, hint: 'Incredibly mysterious, coded, and difficult to comprehend.' },
  { word: 'LABYRINTH', category: CATEGORIES.HARDCORE, hint: 'A confusing, winding maze with no easy escape route.' },
  { word: 'QUETZALCOATL', category: CATEGORIES.HARDCORE, hint: 'The ancient Aztec feathered-serpent sky deity.' },
  { word: 'SYZYGY', category: CATEGORIES.HARDCORE, hint: 'Perfect straight-line alignment of three celestial bodies.' },
  { word: 'PHARAOH', category: CATEGORIES.HARDCORE, hint: 'Absolute ancient ruler buried in a monumental pyramid.' },
  { word: 'OSTRACIZE', category: CATEGORIES.HARDCORE, hint: 'Excluding or banishing someone from a community.' },
  { word: 'ZEPHYR', category: CATEGORIES.HARDCORE, hint: 'A very gentle, warm, and mild western breeze.' },
  { word: 'JUXTAPOSE', category: CATEGORIES.HARDCORE, hint: 'Placing two wildly contrasting things side-by-side.' },
  { word: 'XENOPHON', category: CATEGORIES.HARDCORE, hint: 'Ancient Athenian student of Socrates, soldier, and historian.' }
];

export function getRandomWord(category?: string): WordItem {
  const filtered = category ? WORD_LIST.filter(w => w.category === category) : WORD_LIST;
  return filtered[Math.floor(Math.random() * filtered.length)];
}
