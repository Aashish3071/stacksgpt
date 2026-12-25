/**
 * For side numbers on a page (visits, unread counts): logs the failure and
 * gives an empty map, so one failed query does not take the whole page down.
 */
export const missing =
  (what: string) =>
  (error: unknown): Map<string, never> => {
    console.error(`Could not read ${what}:`, error);
    return new Map<string, never>();
  };
