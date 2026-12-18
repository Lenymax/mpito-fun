export const TRUTH_PROMPTS = [
  "What is the funniest lie you ever told to get out of plans?",
  "Who in this room would survive the longest in a zombie apocalypse—and why?",
  "What is the most embarrassing song on your playlist right now?",
  "Have you ever pretended to read a text so you wouldn't have to reply yet?",
  "What is one habit you wish you could secretly drop?",
  "Who here would you trust most with your phone unlocked for 10 minutes?",
];

export const DARE_PROMPTS = [
  "Send a funny voice note or meme to the group chat right now.",
  "Speak in a movie-trailer voice until your next turn.",
  "Do your best impression of someone in this room for 15 seconds.",
  "Let the group pick your profile nickname for the rest of this game.",
  "Give a dramatic 20-second acceptance speech for winning 'Best Napper'.",
  "Type your next message using only emojis and let everyone guess what it means.",
];

export const LUNA_BASIC_PROMPTS = [
  "What song can instantly improve your mood?",
  "What small thing makes you feel appreciated?",
  "Choose your ideal free afternoon: outdoors, at home, or exploring somewhere new?",
  "What is a skill you would love to learn just for fun?",
  "Which meal would you happily eat more than once a week?",
  "What is a kind thing someone did for you that you still remember?",
  "If you could take a weekend trip tomorrow, where would you go?",
  "What is one thing you are looking forward to this month?",
];

export const SPICY_TRUTH_PROMPTS = [
  "What kind of compliment makes you blush?",
  "What is your idea of a perfect romantic evening?",
  "What quality do you find most charming in someone?",
  "Have you ever had a crush you kept secret?",
  "What is the boldest first move you would make on a date?",
  "Which song would you put on a flirty playlist?",
];

export const SPICY_DARE_PROMPTS = [
  "Give someone a sincere, flirty compliment, if they are comfortable receiving one.",
  "Deliver your best movie-style romantic line to the group.",
  "Describe your ideal date in three dramatic sentences.",
  "Share a favorite feel-good love song and sing one line if you want to.",
  "Let the group choose a harmless, charming nickname for your next turn.",
  "Strike a playful red-carpet pose; anyone can pass without explanation.",
];

export const COUPLES_PROMPTS = [
  "Who is more likely to say 'we have food at home'?",
  "What is our ideal lazy Sunday activity?",
  "Who takes longer to get ready before going out?",
  "If we booked a surprise weekend trip tomorrow, beach or mountains?",
  "Who is better at keeping a straight face during an inside joke?",
  "What snack do we always end up sharing (even if one of us says we don't want any)?",
];

export const HINT_WORDS = [
  { word: "MATATU", category: "Transport" },
  { word: "SUNGLASSES", category: "Everyday" },
  { word: "KARAOKE", category: "Hangout" },
  { word: "CHAPATI", category: "Food" },
  { word: "BONFIRE", category: "Outdoor" },
  { word: "SELFIE", category: "Social" },
  { word: "UMBRELLA", category: "Weather" },
  { word: "FOOTBALL", category: "Sports" },
];

export function pickRandom<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}