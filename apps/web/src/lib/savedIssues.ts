import type { GoodFirstIssueItem } from '@osct/shared';

export const SAVED_ISSUES_STORAGE_KEY = 'osct-saved-issues';

export type SavedIssue = {
  id: number;
  title: string;
  htmlUrl: string;
  repo: string;
  savedAt: string;
};

export type SavedIssueInput =
  GoodFirstIssueItem | (Omit<SavedIssue, 'savedAt'> & { savedAt?: string });

export type SavedIssuesMutationResult = {
  items: SavedIssue[];
  changed: boolean;
  persisted: boolean;
};

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (
      typeof globalThis !== 'undefined' &&
      'localStorage' in globalThis &&
      globalThis.localStorage
    ) {
      return globalThis.localStorage;
    }
    return null;
  } catch {
    return null;
  }
}

function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function parseSavedIssue(raw: unknown): SavedIssue | null {
  if (raw === null || typeof raw !== 'object') return null;

  const record = raw as Record<string, unknown>;
  const { id, title, htmlUrl, repo, savedAt } = record;

  if (typeof id !== 'number' || !Number.isFinite(id)) return null;
  if (typeof title !== 'string' || title.trim().length === 0) return null;
  if (typeof htmlUrl !== 'string' || !isSafeHttpUrl(htmlUrl.trim())) return null;

  const normalizedRepo = typeof repo === 'string' ? repo.trim() : '';
  const normalizedSavedAt =
    typeof savedAt === 'string' && !Number.isNaN(Date.parse(savedAt)) ? savedAt : '';

  return {
    id,
    title: title.trim(),
    htmlUrl: htmlUrl.trim(),
    repo: normalizedRepo,
    savedAt: normalizedSavedAt,
  };
}

function writeSavedIssues(items: readonly SavedIssue[]): boolean {
  const storage = getSafeStorage();
  if (!storage) return false;

  try {
    storage.setItem(SAVED_ISSUES_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

/** Map a Discover issue (or saved-issue input) to the persisted SavedIssue shape. */
export function toSavedIssue(
  issue: SavedIssueInput,
  savedAt = new Date().toISOString(),
): SavedIssue {
  const repo = 'repositoryFullName' in issue ? issue.repositoryFullName : issue.repo;
  const existingSavedAt =
    'savedAt' in issue && typeof issue.savedAt === 'string' && issue.savedAt.length > 0
      ? issue.savedAt
      : savedAt;

  return {
    id: issue.id,
    title: issue.title.trim(),
    htmlUrl: issue.htmlUrl.trim(),
    repo: (repo ?? '').trim(),
    savedAt: existingSavedAt,
  };
}

/** Read and validate all saved issues from localStorage, returning [] on invalid or missing data. */
export function getSavedIssues(): SavedIssue[] {
  const storage = getSafeStorage();
  if (!storage) return [];

  let raw: string | null;
  try {
    raw = storage.getItem(SAVED_ISSUES_STORAGE_KEY);
  } catch {
    return [];
  }

  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  const seenIds = new Set<number>();
  const validItems: SavedIssue[] = [];

  for (const entry of parsed) {
    const item = parseSavedIssue(entry);
    if (!item || seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    validItems.push(item);
  }

  return validItems;
}

/** Check whether an issue ID is currently saved. */
export function isIssueSaved(issueId: number, savedIssues?: readonly SavedIssue[]): boolean {
  const list = savedIssues ?? getSavedIssues();
  return list.some((item) => item.id === issueId);
}

/** Save an issue to localStorage if it is not already bookmarked. */
export function saveIssue(
  issue: SavedIssueInput,
  fallbackItems?: readonly SavedIssue[],
): SavedIssuesMutationResult {
  const storage = getSafeStorage();
  const current = storage ? getSavedIssues() : [...(fallbackItems ?? [])];
  if (isIssueSaved(issue.id, current)) {
    return {
      items: current,
      changed: false,
      persisted: storage !== null,
    };
  }

  const nextEntry = toSavedIssue(issue);
  if (!isSafeHttpUrl(nextEntry.htmlUrl) || nextEntry.title.length === 0) {
    return {
      items: current,
      changed: false,
      persisted: false,
    };
  }

  const next = [nextEntry, ...current];
  const persisted = writeSavedIssues(next);
  return {
    items: next,
    changed: true,
    persisted,
  };
}

/** Remove a saved issue by ID from localStorage. */
export function removeSavedIssue(
  issueId: number,
  fallbackItems?: readonly SavedIssue[],
): SavedIssuesMutationResult {
  const storage = getSafeStorage();
  const current = storage ? getSavedIssues() : [...(fallbackItems ?? [])];
  const next = current.filter((item) => item.id !== issueId);

  if (next.length === current.length) {
    return {
      items: current,
      changed: false,
      persisted: storage !== null,
    };
  }

  const persisted = writeSavedIssues(next);
  return {
    items: next,
    changed: true,
    persisted,
  };
}

/** Format an ISO savedAt timestamp for display, returning null if missing or invalid. */
export function formatSavedAtDate(savedAt: string): string | null {
  if (!savedAt) return null;
  const parsed = Date.parse(savedAt);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
