export interface PromptCard {
  id: string;
  text: string;
}

export interface TruthOrDareDeck {
  truths: PromptCard[];
  dares: PromptCard[];
}

export type DeckId = "family" | "friends" | "work" | "spicy18";

export function createDeck(
  id: string,
  truthTopics: string[],
  dareTopics: string[],
  truthFrames: string[],
  dareFrames: string[],
): TruthOrDareDeck {
  const createCards = (topics: string[], frames: string[], kind: string) =>
    topics.flatMap((topic, topicIndex) =>
      frames.map((frame, frameIndex) => ({
        id: `${id}-${kind}-${topicIndex * frames.length + frameIndex + 1}`,
        text: frame.replace("{topic}", topic),
      })),
    );

  return {
    truths: createCards(truthTopics, truthFrames, "truth"),
    dares: createCards(dareTopics, dareFrames, "dare"),
  };
}
