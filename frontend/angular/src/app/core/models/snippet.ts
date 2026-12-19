export interface Snippet {
  id: string;
  title: string;
  description: string;
  code: string;
  language: string;
  isFavorite: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

/** Payload di creazione/modifica: id e date sono gestiti dal backend. */
export type SnippetInput = Omit<Snippet, 'id' | 'createdAt' | 'updatedAt'>;
