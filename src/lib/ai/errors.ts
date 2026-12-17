import type { CoachErrorCode } from "@/lib/types";

/** An error the coach endpoint knows how to turn into a user-facing message. */
export class CoachError extends Error {
  constructor(
    readonly code: CoachErrorCode,
    message: string,
    readonly status = 502,
  ) {
    super(message);
    this.name = "CoachError";
  }
}
