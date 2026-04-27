import { EngineState } from "./states";

export interface TransitionContext {
  reason: string;
  timestampMs: number;
}

export type TransitionListener = (
  from: EngineState,
  to: EngineState,
  context: TransitionContext
) => void;

export type TransitionMap = Record<EngineState, EngineState[]>;

export class EngineStateMachine {
  private current: EngineState;
  private readonly listeners: TransitionListener[] = [];

  constructor(initial: EngineState, private readonly transitions: TransitionMap) {
    this.current = initial;
  }

  get state(): EngineState {
    return this.current;
  }

  /** Register a listener for state changes. */
  onTransition(listener: TransitionListener): void {
    this.listeners.push(listener);
  }

  /** Move to a new state if the transition is allowed. */
  transition(to: EngineState, reason: string): void {
    const allowed = this.transitions[this.current] ?? [];
    if (!allowed.includes(to)) {
      throw new Error(`Invalid transition from ${this.current} to ${to}.`);
    }

    const from = this.current;
    this.current = to;
    const context: TransitionContext = { reason, timestampMs: Date.now() };
    this.listeners.forEach((listener) => listener(from, to, context));
  }
}
