export interface Card {
  id: string;
  imageUrl: string;
  correctAnswer: string;
}

export interface Topic {
  id: string;
  name: string;
  cards: Card[];
}
