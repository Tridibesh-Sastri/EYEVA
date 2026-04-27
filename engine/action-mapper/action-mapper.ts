import { Intent } from "../intent-detection/intent-detector";
import { Action } from "./actions";

export interface ActionMappingConfig {
  scrollScale: number;
  navToWindowSwitch: boolean;
}

export class ActionMapper {
  constructor(private readonly config: ActionMappingConfig) {}

  /** Map intent to executable action. */
  map(intent: Intent | null): Action {
    if (!intent) {
      return { type: "noop" };
    }

    if (intent.type === "scroll") {
      const delta = intent.direction === "up" ? -1 : 1;
      return { type: "scroll", delta: delta * this.config.scrollScale * intent.intensity };
    }

    if (intent.type === "navigate") {
      if (this.config.navToWindowSwitch) {
        return {
          type: "window-switch",
          direction: intent.direction === "left" ? "previous" : "next"
        };
      }

      // TODO: add alternative navigation actions.
      return { type: "noop" };
    }

    if (intent.type === "dwell") {
      return { type: "focus", target: "primary" };
    }

    return { type: "noop" };
  }
}
