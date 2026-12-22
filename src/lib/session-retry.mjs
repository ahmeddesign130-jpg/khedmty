/**
 * Reading the signed-in account is the one step every page depends on, and it is
 * the one step that touches the database before anything else. A blip there used
 * to be indistinguishable from "not signed in": the read threw, the error was
 * swallowed, the caller saw no user and redirected to the login screen. A person
 * with a perfectly good session was logged out by a transient failure.
 *
 * So the read is retried a couple of times, and when it still fails it is raised
 * as its own error instead of being reported as "no session". The session cookie
 * is never touched on this path: a failed read says the store is unreachable, not
 * that the person is a stranger.
 */

/** The delays between attempts. Three attempts in total, under 200ms of waiting. */
export const RETRY_DELAYS_MS = [40, 120];

/** Raised when the account store could not be read at all. Never a sign-out. */
export class SessionUnavailableError extends Error {
  constructor(cause) {
    super("SESSION_STORE_UNAVAILABLE");
    this.name = "SessionUnavailableError";
    this.cause = cause;
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Run a database read, retrying the transient failures that are worth retrying.
 * Anything that fails every attempt is raised as SessionUnavailableError so the
 * page can say the connection dropped rather than pretending nobody is signed in.
 *
 * @template T
 * @param {() => Promise<T>} read
 * @param {{label?: string, delays?: number[], onAttemptFailed?: (error: unknown, attempt: number) => void}} [options]
 * @returns {Promise<T>}
 */
export async function withStoreRetry(read, options = {}) {
  const delays = options.delays ?? RETRY_DELAYS_MS;
  const label = options.label ?? "store_read";
  let last;

  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      return await read();
    } catch (error) {
      last = error;
      if (options.onAttemptFailed) options.onAttemptFailed(error, attempt);
      else {
        console.error(`[auth-session] ${label}_failed`, {
          attempt,
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
      }
      if (attempt < delays.length) await wait(delays[attempt]);
    }
  }

  throw new SessionUnavailableError(last);
}
