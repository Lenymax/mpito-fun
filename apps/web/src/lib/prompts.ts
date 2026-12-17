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