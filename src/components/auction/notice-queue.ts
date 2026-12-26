export type AuctionEvent = {
  type: "SOLD" | "UNSOLD" | "SKIPPED" | "UNDO";
  seq: number;
  playerName: string | null;
  photoSrc: string | null;
  role: string | null;
  teamName: string | null;
  amount: number;
};

export type NoticeState = {
  initialized: boolean;
  seen: number | null;
  queue: AuctionEvent[];
};

type NoticeAction = { type: "event"; event: AuctionEvent | null } | { type: "dismiss"; event: AuctionEvent };

export function noticeReducer(state: NoticeState, action: NoticeAction): NoticeState {
  if (action.type === "dismiss") {
    return state.queue[0] === action.event ? { ...state, queue: state.queue.slice(1) } : state;
  }

  const event = action.event;
  if (!state.initialized) return { ...state, initialized: true, seen: event?.seq ?? null };
  if (!event) return state.seen === null ? state : { ...state, seen: null };
  if (event.seq === state.seen) return state;

  return {
    ...state,
    seen: event.seq,
    queue: event.type === "SOLD" || event.type === "UNSOLD" ? [...state.queue, event] : state.queue,
  };
}
