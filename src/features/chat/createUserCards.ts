import { createStore } from "solid-js/store";
import type { CardEdit } from "../user-card/index.ts";

type OpenUserCard = {
  key: number;
  x: number;
  y: number;
  chatterId: string;
  pinned: boolean;
  edit?: CardEdit;
};

export function createUserCards() {
  const [cards, setCards] = createStore<OpenUserCard[]>([]);
  let nextKey = 0;

  function open(x: number, y: number, chatterId: string, edit?: CardEdit) {
    setCards((all) => [
      ...all.filter((c) => c.pinned),
      { key: nextKey++, x, y, chatterId, pinned: false, edit },
    ]);
  }

  function close(key: number) {
    setCards((all) => all.filter((c) => c.key !== key));
  }

  function update(key: number, patch: Partial<Omit<OpenUserCard, "key">>) {
    setCards((c) => c.key === key, patch);
  }

  return { cards, open, close, update };
}
