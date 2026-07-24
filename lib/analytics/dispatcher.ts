import {
  assertAnalyticsEvent,
  type AnalyticsEvent,
  type AnalyticsEventName,
  type AnalyticsPropertyValue,
} from "./contract";

export type AnalyticsTransport = (event: AnalyticsEvent) => void | Promise<void>;

export type AnalyticsDispatcherOptions = {
  readonly enabled?: boolean;
  readonly transport?: AnalyticsTransport;
  readonly onRejected?: (error: Error) => void;
};

export type DispatchOptions = {
  /**
   * A local-only occurrence key. It is used for deduplication and is never
   * included in the analytics payload.
   */
  readonly onceKey?: string;
};

export type DispatchResult =
  | { readonly status: "sent"; readonly event: AnalyticsEvent }
  | { readonly status: "validated-disabled"; readonly event: AnalyticsEvent }
  | { readonly status: "duplicate-suppressed"; readonly event: AnalyticsEvent }
  | { readonly status: "rejected"; readonly error: Error };

export class AnalyticsDispatcher {
  private readonly enabled: boolean;
  private readonly transport?: AnalyticsTransport;
  private readonly onRejected?: (error: Error) => void;
  private readonly sentOccurrenceKeys = new Set<string>();

  constructor(options: AnalyticsDispatcherOptions = {}) {
    this.enabled = options.enabled ?? false;
    this.transport = options.transport;
    this.onRejected = options.onRejected;
  }

  async dispatch(
    name: AnalyticsEventName,
    properties: Readonly<Record<string, AnalyticsPropertyValue>>,
    options: DispatchOptions = {},
  ): Promise<DispatchResult> {
    let event: AnalyticsEvent;
    try {
      event = assertAnalyticsEvent({ name, properties });
    } catch (error) {
      const safeError =
        error instanceof Error ? error : new Error("Analytics event rejected.");
      this.onRejected?.(safeError);
      return { status: "rejected", error: safeError };
    }

    if (
      options.onceKey &&
      this.sentOccurrenceKeys.has(`${name}:${options.onceKey}`)
    ) {
      return { status: "duplicate-suppressed", event };
    }

    if (options.onceKey) {
      this.sentOccurrenceKeys.add(`${name}:${options.onceKey}`);
    }

    if (!this.enabled) {
      return { status: "validated-disabled", event };
    }

    if (!this.transport) {
      const error = new Error(
        "Analytics is enabled without an approved transport; event was not sent.",
      );
      this.onRejected?.(error);
      return { status: "rejected", error };
    }

    await this.transport(event);
    return { status: "sent", event };
  }

  resetOccurrenceKeys(): void {
    this.sentOccurrenceKeys.clear();
  }
}
