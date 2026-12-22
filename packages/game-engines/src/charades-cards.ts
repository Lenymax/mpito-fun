export type CharadesDifficulty = "easy" | "medium" | "hard";

export type CharadesVisual =
  | { kind: "emoji-scene"; art: string }
  | { kind: "svg-icon"; icon: "paw" | "ball" | "briefcase" | "home" | "star" | "matatu" };

export interface CharadesCard {
  id: string;
  answer: string;
  category: string;
  difficulty: CharadesDifficulty;
  visualType: CharadesVisual;
  altWords?: string[];
}

const card = (
  id: string,
  answer: string,
  category: string,
  difficulty: CharadesDifficulty,
  visualType: CharadesVisual,
  altWords?: string[],
): CharadesCard => ({ id, answer, category, difficulty, visualType, altWords });

export const CHARADES_CARDS: CharadesCard[] = [
  card("animal-lion", "Lion", "Animals", "easy", { kind: "emoji-scene", art: "🌾🦁🌞" }),
  card("animal-penguin", "Penguin", "Animals", "easy", { kind: "emoji-scene", art: "❄️🐧🐟" }),
  card("animal-giraffe", "Giraffe", "Animals", "easy", { kind: "svg-icon", icon: "paw" }),
  card("animal-elephant", "Elephant", "Animals", "easy", { kind: "emoji-scene", art: "🌳🐘💦" }),
  card("animal-frog", "Frog", "Animals", "easy", { kind: "emoji-scene", art: "🪷🐸🦟" }),
  card("animal-monkey", "Monkey", "Animals", "easy", { kind: "emoji-scene", art: "🌴🐒🍌" }),
  card("animal-octopus", "Octopus", "Animals", "medium", { kind: "emoji-scene", art: "🌊🐙🫧" }),
  card("animal-flamingo", "Flamingo", "Animals", "medium", { kind: "emoji-scene", art: "🦩🏝️🌊" }),
  card("animal-turtle", "Turtle", "Animals", "easy", { kind: "emoji-scene", art: "🐢🐚🌿" }),
  card("animal-bee", "Bee", "Animals", "easy", { kind: "emoji-scene", art: "🌼🐝🍯" }),
  card("animal-peacock", "Peacock", "Animals", "medium", { kind: "emoji-scene", art: "🦚🌳✨" }),
  card("animal-kangaroo", "Kangaroo", "Animals", "medium", { kind: "emoji-scene", art: "🦘🌾☀️" }),
  card("animal-dolphin", "Dolphin", "Animals", "easy", { kind: "emoji-scene", art: "🌊🐬🐠" }),
  card("animal-chameleon", "Chameleon", "Animals", "hard", { kind: "emoji-scene", art: "🦎🌿👁️" }),

  card("sport-football", "Football", "Sports", "easy", { kind: "svg-icon", icon: "ball" }, ["Soccer"]),
  card("sport-basketball", "Basketball", "Sports", "easy", { kind: "emoji-scene", art: "🏀⛹️‍♀️🧺" }),
  card("sport-tennis", "Tennis", "Sports", "easy", { kind: "emoji-scene", art: "🎾🏸🏆" }),
  card("sport-swimming", "Swimming", "Sports", "easy", { kind: "emoji-scene", art: "🏊‍♂️🌊🥽" }),
  card("sport-boxing", "Boxing", "Sports", "medium", { kind: "emoji-scene", art: "🥊🛎️🏆" }),
  card("sport-golf", "Golf", "Sports", "medium", { kind: "emoji-scene", art: "⛳🏌️‍♀️🌳" }),
  card("sport-cycling", "Cycling", "Sports", "easy", { kind: "emoji-scene", art: "🚴‍♂️🚲🏁" }),
  card("sport-skateboarding", "Skateboarding", "Sports", "medium", { kind: "emoji-scene", art: "🛹🧢🛝" }),
  card("sport-volleyball", "Volleyball", "Sports", "easy", { kind: "emoji-scene", art: "🏐🏖️🙌" }),
  card("sport-yoga", "Yoga", "Sports", "easy", { kind: "emoji-scene", art: "🧘‍♀️🌿☀️" }),
  card("sport-bowling", "Bowling", "Sports", "medium", { kind: "emoji-scene", art: "🎳🎯✨" }),
  card("sport-skiing", "Skiing", "Sports", "medium", { kind: "emoji-scene", art: "⛷️❄️🏔️" }),
  card("sport-cricket", "Cricket", "Sports", "medium", { kind: "emoji-scene", art: "🏏🏟️🏃" }),
  card("sport-boxing-referee", "Referee", "Sports", "hard", { kind: "emoji-scene", art: "🧑‍⚖️📣🏟️" }, ["Umpire"]),

  card("job-chef", "Chef", "Jobs", "easy", { kind: "svg-icon", icon: "briefcase" }, ["Cook"]),
  card("job-firefighter", "Firefighter", "Jobs", "easy", { kind: "emoji-scene", art: "🧑‍🚒🚒🧯" }),
  card("job-astronaut", "Astronaut", "Jobs", "easy", { kind: "emoji-scene", art: "🧑‍🚀🚀🌙" }),
  card("job-teacher", "Teacher", "Jobs", "easy", { kind: "emoji-scene", art: "🧑‍🏫📚✏️" }),
  card("job-dentist", "Dentist", "Jobs", "medium", { kind: "emoji-scene", art: "🦷🪥🧑‍⚕️" }),
  card("job-photographer", "Photographer", "Jobs", "medium", { kind: "emoji-scene", art: "📷🧑‍🎨✨" }),
  card("job-gardener", "Gardener", "Jobs", "easy", { kind: "emoji-scene", art: "🧑‍🌾🌱🪴" }),
  card("job-musician", "Musician", "Jobs", "easy", { kind: "emoji-scene", art: "🎸🎤🎶" }),
  card("job-detective", "Detective", "Jobs", "medium", { kind: "emoji-scene", art: "🕵️‍♀️🔎🗂️" }),
  card("job-pilot", "Pilot", "Jobs", "easy", { kind: "emoji-scene", art: "🧑‍✈️✈️☁️" }),
  card("job-mail-carrier", "Mail Carrier", "Jobs", "medium", { kind: "emoji-scene", art: "📬🚲✉️" }, ["Postperson", "Postal worker"]),
  card("job-artist", "Artist", "Jobs", "easy", { kind: "emoji-scene", art: "🎨🖌️🖼️" }),
  card("job-barber", "Barber", "Jobs", "medium", { kind: "emoji-scene", art: "💈✂️🪞" }),
  card("job-vet", "Veterinarian", "Jobs", "hard", { kind: "emoji-scene", art: "🐕🩺🐈" }, ["Vet"]),

  card("daily-brushing-teeth", "Brushing your teeth", "Daily Life", "easy", { kind: "emoji-scene", art: "🪥🦷🚰" }),
  card("daily-making-bed", "Making the bed", "Daily Life", "easy", { kind: "emoji-scene", art: "🛏️🧺☀️" }),
  card("daily-cooking", "Cooking", "Daily Life", "easy", { kind: "emoji-scene", art: "🍳🥕🧑‍🍳" }),
  card("daily-vacuuming", "Vacuuming", "Daily Life", "easy", { kind: "emoji-scene", art: "🧹🧼🛋️" }),
  card("daily-laundry", "Doing laundry", "Daily Life", "easy", { kind: "emoji-scene", art: "🧺👕🫧" }),
  card("daily-waking-up", "Waking up late", "Daily Life", "medium", { kind: "emoji-scene", art: "⏰🛌😵" }),
  card("daily-rain-walk", "Walking in the rain", "Daily Life", "easy", { kind: "emoji-scene", art: "☔🚶‍♀️🌧️" }),
  card("daily-selfie", "Taking a selfie", "Daily Life", "easy", { kind: "emoji-scene", art: "🤳📱✨" }),
  card("daily-grocery", "Shopping for groceries", "Daily Life", "easy", { kind: "emoji-scene", art: "🛒🥦🛍️" }),
  card("daily-lost-keys", "Looking for lost keys", "Daily Life", "medium", { kind: "emoji-scene", art: "🔑🕵️‍♂️🚪" }),
  card("daily-sneezing", "Sneezing", "Daily Life", "easy", { kind: "emoji-scene", art: "🤧🌸💨" }),
  card("daily-watering-plants", "Watering plants", "Daily Life", "easy", { kind: "emoji-scene", art: "🪴🚿🌱" }),
  card("daily-tying-shoes", "Tying your shoes", "Daily Life", "easy", { kind: "emoji-scene", art: "👟🪢🏃" }),
  card("daily-video-call", "Joining a video call", "Daily Life", "medium", { kind: "emoji-scene", art: "💻🎧🙋" }),

  card("pop-superhero", "A superhero", "Movies/Pop", "easy", { kind: "emoji-scene", art: "🦸‍♀️🦹‍♂️💥" }, ["Superhero"]),
  card("pop-wizard", "A wizard casting a spell", "Movies/Pop", "medium", { kind: "emoji-scene", art: "🧙‍♂️✨🪄" }),
  card("pop-robot", "A friendly robot", "Movies/Pop", "easy", { kind: "emoji-scene", art: "🤖⚙️💙" }),
  card("pop-pirate", "A pirate searching for treasure", "Movies/Pop", "medium", { kind: "emoji-scene", art: "🏴‍☠️🗺️💎" }),
  card("pop-vampire", "A vampire", "Movies/Pop", "medium", { kind: "emoji-scene", art: "🧛🦇🌙" }),
  card("pop-alien", "An alien visiting Earth", "Movies/Pop", "medium", { kind: "emoji-scene", art: "👽🛸🌍" }),
  card("pop-rockstar", "A rock star", "Movies/Pop", "easy", { kind: "emoji-scene", art: "🎸🤘🎤" }),
  card("pop-princess", "A royal ball", "Movies/Pop", "medium", { kind: "emoji-scene", art: "👑💃🏰" }),
  card("pop-spy", "A secret agent", "Movies/Pop", "medium", { kind: "emoji-scene", art: "🕶️🕵️‍♀️📡" }),
  card("pop-monster", "A friendly movie monster", "Movies/Pop", "easy", { kind: "emoji-scene", art: "👾🍿🎬" }),
  card("pop-time-travel", "Time travel", "Movies/Pop", "hard", { kind: "emoji-scene", art: "⏳🚪⚡" }),
  card("pop-detective", "A mystery-solving detective", "Movies/Pop", "medium", { kind: "emoji-scene", art: "🕵️🔍🧩" }),
  card("pop-giant", "A gentle giant", "Movies/Pop", "medium", { kind: "emoji-scene", art: "🦣🏙️💛" }),
  card("pop-mime", "A mime in an invisible box", "Movies/Pop", "hard", { kind: "emoji-scene", art: "🎭🧱🤹" }),

  card("east-matatu", "Riding a matatu", "Kenyan/East African Vibes", "easy", { kind: "svg-icon", icon: "matatu" }, ["Matatu ride"]),
  card("east-chapati", "Making chapati", "Kenyan/East African Vibes", "easy", { kind: "emoji-scene", art: "🫓🥣👐" }),
  card("east-safari", "Going on safari", "Kenyan/East African Vibes", "easy", { kind: "emoji-scene", art: "🦒🚙🌅" }),
  card("east-running", "A long-distance runner", "Kenyan/East African Vibes", "medium", { kind: "emoji-scene", art: "🏃‍♂️🏅⛰️" }),
  card("east-tea", "Pouring a cup of chai", "Kenyan/East African Vibes", "easy", { kind: "emoji-scene", art: "🫖☕🥛" }),
  card("east-drum", "Playing a hand drum", "Kenyan/East African Vibes", "medium", { kind: "emoji-scene", art: "🥁🪘🎶" }),
  card("east-market", "Shopping at a lively market", "Kenyan/East African Vibes", "easy", { kind: "emoji-scene", art: "🧺🍍🛍️" }),
  card("east-nyama", "Grilling nyama choma", "Kenyan/East African Vibes", "medium", { kind: "emoji-scene", art: "🔥🍖🌽" }, ["Nyama choma"]),
  card("east-ferry", "Taking a ferry", "Kenyan/East African Vibes", "easy", { kind: "emoji-scene", art: "⛴️🌊🧳" }),
  card("east-rain", "A sudden tropical rain shower", "Kenyan/East African Vibes", "medium", { kind: "emoji-scene", art: "🌧️🏃‍♀️☂️" }),
  card("east-football", "Playing football in the neighborhood", "Kenyan/East African Vibes", "easy", { kind: "emoji-scene", art: "⚽👟🏘️" }),
  card("east-kanga", "Wearing a colorful kanga", "Kenyan/East African Vibes", "hard", { kind: "emoji-scene", art: "🧣🌈💃" }),
  card("east-ugali", "Making ugali", "Kenyan/East African Vibes", "medium", { kind: "emoji-scene", art: "🍲🥄🔥" }),
  card("east-lake", "Watching the sunset by a lake", "Kenyan/East African Vibes", "easy", { kind: "emoji-scene", art: "🌅🛶🦛" }),
];

export function matchesCharadesGuess(guess: string, acceptedAnswers: string[]) {
  const normalize = (value: string) =>
    value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const left = normalize(guess);

  return acceptedAnswers.some((answer) => {
    const right = normalize(answer);
    if (!left || !right) return false;
    if (left === right) return true;
    if (
      Math.abs(left.length - right.length) > 1 ||
      Math.min(left.length, right.length) < 5
    ) {
      return false;
    }

    let leftIndex = 0;
    let rightIndex = 0;
    let differences = 0;
    while (leftIndex < left.length && rightIndex < right.length) {
      if (left[leftIndex] === right[rightIndex]) {
        leftIndex += 1;
        rightIndex += 1;
        continue;
      }
      differences += 1;
      if (differences > 1) return false;
      if (left.length > right.length) leftIndex += 1;
      else if (right.length > left.length) rightIndex += 1;
      else {
        leftIndex += 1;
        rightIndex += 1;
      }
    }
    return differences + (left.length - leftIndex) + (right.length - rightIndex) <= 1;
  });
}
