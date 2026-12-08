// Hand-picked titles used when no AI key is configured or the AI call fails.
// type: movie | tv   kind: film | drama | series

const W = (title, year, type, kind, region, reason) => ({ title, year, type, kind, region, reason });

export const CURATED_WATCH = {
  romantic: [
    W('Humsafar', 2011, 'tv', 'drama', 'Pakistani', 'Slow-burn love, misunderstandings and that OST. The comfort drama for a romantic evening with chai.'),
    W('Zindagi Gulzar Hai', 2012, 'tv', 'drama', 'Pakistani', 'Two opposites, one quiet love story. Grounded, warm and endlessly rewatchable.'),
    W('Mere Humsafar', 2022, 'tv', 'drama', 'Pakistani', 'A sweet, hard-won romance that kept the whole country watching.'),
    W('Parizaad', 2021, 'tv', 'drama', 'Pakistani', 'A poetic, bittersweet love story about being seen for who you are.'),
    W('Bin Roye', 2015, 'movie', 'film', 'Pakistani', 'Big-screen romance: longing, a wedding season and a soundtrack that stays with you.'),
    W('Punjab Nahi Jaungi', 2017, 'movie', 'film', 'Pakistani', 'A loud, colourful love story with plenty of laughs along the way.'),
    W('Jab We Met', 2007, 'movie', 'film', 'Bollywood', 'Warm, chaotic, train-window love. Pure comfort.'),
    W('Before Sunrise', 1995, 'movie', 'film', 'Hollywood', 'Two strangers, one night of walking and talking. Romance at its simplest.'),
    W('Dhoop Ki Deewar', 2021, 'tv', 'series', 'Pakistani', 'Two grieving strangers from across the border, slowly falling for each other.'),
    W('Normal People', 2020, 'tv', 'series', 'World', 'An intimate, honest first-love story told in short episodes.'),
    W('Bridgerton', 2020, 'tv', 'series', 'Hollywood', 'Lush, swoony period romance that never takes itself too seriously.'),
    W('Made in Heaven', 2019, 'tv', 'series', 'Bollywood', 'Wedding planners, big weddings and complicated love behind them.'),
  ],
  heartbreak: [
    W('Pyarey Afzal', 2013, 'tv', 'drama', 'Pakistani', 'The love story that broke every heart in Pakistan. Bring tissues.'),
    W('Sadqay Tumhare', 2014, 'tv', 'drama', 'Pakistani', 'A tender, aching story of first love that life gets in the way of.'),
    W('Mere Paas Tum Ho', 2019, 'tv', 'drama', 'Pakistani', 'Betrayal and heartbreak played at full volume.'),
    W('Humsafar', 2011, 'tv', 'drama', 'Pakistani', 'Love tested by distance and doubt. Hits hard when you are missing someone.'),
    W('Joyland', 2022, 'movie', 'film', 'Pakistani', 'A quiet, beautiful film about longing and the lives we do not get to live.'),
    W('Rockstar', 2011, 'movie', 'film', 'Bollywood', 'Heartbreak turned into music. Big feelings, bigger soundtrack.'),
    W('Ae Dil Hai Mushkil', 2016, 'movie', 'film', 'Bollywood', 'One-sided love, done beautifully. You will know every song by the end.'),
    W('Eternal Sunshine of the Spotless Mind', 2004, 'movie', 'film', 'Hollywood', 'What if you could erase someone? A strange, tender breakup film.'),
    W('Normal People', 2020, 'tv', 'series', 'World', 'Two people who keep missing each other. Quietly devastating.'),
    W('Fleabag', 2016, 'tv', 'series', 'World', 'Grief and heartbreak, somehow very funny. Short and sharp.'),
    W('Dhoop Ki Deewar', 2021, 'tv', 'series', 'Pakistani', 'Loss, grief and the slow start of healing.'),
  ],
  hype: [
    W('The Legend of Maula Jatt', 2022, 'movie', 'film', 'Pakistani', 'Huge, loud, Punjabi action. Pakistan\'s biggest blockbuster.'),
    W('Waar', 2013, 'movie', 'film', 'Pakistani', 'Slick Pakistani action thriller that kicked off a new era.'),
    W('Pathaan', 2023, 'movie', 'film', 'Bollywood', 'Over-the-top spy action. Turn your brain off and enjoy.'),
    W('Mad Max: Fury Road', 2015, 'movie', 'film', 'Hollywood', 'Two hours of pure adrenaline.'),
    W('John Wick', 2014, 'movie', 'film', 'Hollywood', 'Stylish, relentless action that never slows down.'),
    W('Sinf-e-Aahan', 2021, 'tv', 'drama', 'Pakistani', 'Young women in military training. Big energy, bigger heart.'),
    W('Ehd-e-Wafa', 2019, 'tv', 'drama', 'Pakistani', 'Four friends, four paths, one promise. Feel-good and fired up.'),
    W('Alpha Bravo Charlie', 1998, 'tv', 'drama', 'Pakistani', 'The classic army drama that a whole generation grew up on.'),
    W('Diriliş: Ertuğrul', 2014, 'tv', 'series', 'World', 'Epic battles and loyalty. The Turkish hit Pakistan fell in love with.'),
    W('Money Heist', 2017, 'tv', 'series', 'World', 'A heist so tense you will binge it in a weekend.'),
    W('The Boys', 2019, 'tv', 'series', 'Hollywood', 'Superheroes, but make it chaotic. Wild and loud.'),
  ],
  chill: [
    W('Suno Chanda', 2018, 'tv', 'drama', 'Pakistani', 'Light, funny Ramadan drama full of family chaos.'),
    W('Chupke Chupke', 2021, 'tv', 'drama', 'Pakistani', 'A breezy family romcom. Easy, warm and silly.'),
    W('Ankahi', 2023, 'tv', 'drama', 'Pakistani', 'A gentle, grounded drama that never gets too heavy.'),
    W('Parey Hut Love', 2019, 'movie', 'film', 'Pakistani', 'Colourful, easy-going romcom with great music.'),
    W('Zindagi Na Milegi Dobara', 2011, 'movie', 'film', 'Bollywood', 'Three friends, one road trip, a lot of sunshine.'),
    W('Wake Up Sid', 2009, 'movie', 'film', 'Bollywood', 'A soft, slow coming-of-age story in Mumbai.'),
    W('The Secret Life of Walter Mitty', 2013, 'movie', 'film', 'Hollywood', 'Beautiful landscapes and a gentle push to go explore.'),
    W('Chef', 2014, 'movie', 'film', 'Hollywood', 'Food, a food truck and a feel-good road trip.'),
    W('Ted Lasso', 2020, 'tv', 'series', 'Hollywood', 'The kindest show on TV. Pure good mood.'),
    W('Panchayat', 2020, 'tv', 'series', 'Bollywood', 'Small-town life, slow and funny. Very relaxing.'),
    W('Only Murders in the Building', 2021, 'tv', 'series', 'Hollywood', 'A cosy mystery-comedy. Low stakes, high charm.'),
  ],
  nostalgic: [
    W('Dhoop Kinare', 1987, 'tv', 'drama', 'Pakistani', 'The PTV classic. Hospital corridors, Rahat Kazmi and Marina Khan.'),
    W('Tanhaiyan', 1985, 'tv', 'drama', 'Pakistani', 'Haseena Moin\'s timeless PTV drama. Pure nostalgia.'),
    W('Alif Noon', 1965, 'tv', 'drama', 'Pakistani', 'Kamal Ahmed Rizvi\'s legendary comedy duo.'),
    W('Fifty Fifty', 1978, 'tv', 'drama', 'Pakistani', 'The sketch comedy show your parents still quote.'),
    W('Armaan', 1966, 'movie', 'film', 'Pakistani', 'Waheed Murad\'s golden-era classic.'),
    W('Dilwale Dulhania Le Jayenge', 1995, 'movie', 'film', 'Bollywood', 'Mustard fields and train platforms. The 90s in one film.'),
    W('Kuch Kuch Hota Hai', 1998, 'movie', 'film', 'Bollywood', 'College romance that defined a generation.'),
    W('Forrest Gump', 1994, 'movie', 'film', 'Hollywood', 'A life story that runs through decades of memories.'),
    W('Cinema Paradiso', 1988, 'movie', 'film', 'World', 'A love letter to old cinemas and growing up.'),
    W('Friends', 1994, 'tv', 'series', 'Hollywood', 'The comfort rewatch. Central Perk is always open.'),
    W('Stranger Things', 2016, 'tv', 'series', 'Hollywood', 'Bikes, walkie-talkies and 80s nostalgia (with monsters).'),
    W('The Wonder Years', 1988, 'tv', 'series', 'Hollywood', 'Growing up, narrated by your older self.'),
  ],
};

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const titleKey = (s) => s.toLowerCase().trim();

export function curatedWatch({ mood, kind, regions, exclude = [] }) {
  const seen = new Set(exclude.map(titleKey));
  const pool = (CURATED_WATCH[mood] ?? []).filter((w) => w.kind === kind);
  const inRegion = pool.filter((w) => regions.includes(w.region));
  const fresh = inRegion.filter((w) => !seen.has(titleKey(w.title)));
  // Prefer unseen titles in the chosen regions; fall back gracefully.
  const ordered = [...shuffle(fresh), ...shuffle(inRegion.filter((w) => seen.has(titleKey(w.title))))];
  return ordered.slice(0, 4);
}

