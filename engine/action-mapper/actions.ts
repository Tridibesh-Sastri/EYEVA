export type Action =
  | { type: "scroll"; delta: number }
  | { type: "window-switch"; direction: "previous" | "next" }
  | { type: "focus"; target: "primary" | "secondary" }
  | { type: "noop" };
