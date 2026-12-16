# Saved Discover Issues

The **Saved** issues feature lets contributors bookmark recommended good-first issues on the **Discover** page (`/discover`) so they can revisit them later without keeping GitHub tabs open.

## How it works

### Bookmarking on Discover cards

- Each issue card in the **Good-first issues for you** list includes a **Save / Saved** toggle button (`apps/web/src/pages/DiscoverPage.tsx`).
- Clicking **Save** bookmarks the issue in `localStorage` and switches the button to the active **Saved** state.
- Clicking **Saved** removes the bookmark immediately.
- An inline status message confirms each save or unsave action, and the **Saved** tab counter updates right away.

### Saved tab & empty state

- The **Discover** page includes a segmented **Discover / Saved** tab bar.
- Switching to **Saved** renders bookmarked issues directly from `localStorage` without triggering additional API calls.
- Each saved row shows:
  - Issue title (links to the original GitHub issue in a new tab)
  - Repository link (`/repo/:owner/:name`)
  - Saved date (`savedAt`)
  - **View on GitHub** link and **Unsave** button
- When no issues are bookmarked, a friendly empty state explains how bookmarks work and provides a **Back to Discover** button.

## Persistence & data model

Storage helpers live in `apps/web/src/lib/savedIssues.ts` using the `osct-saved-issues` `localStorage` key.

Each saved entry stores:

| Field     | Type     | Source / Meaning                                               |
| --------- | -------- | -------------------------------------------------------------- |
| `id`      | `number` | GitHub issue ID (`GoodFirstIssueItem.id`)                      |
| `title`   | `string` | Issue title                                                    |
| `htmlUrl` | `string` | Original GitHub issue URL (`http`/`https`)                     |
| `repo`    | `string` | Repository full name (`owner/name`, from `repositoryFullName`) |
| `savedAt` | `string` | ISO-8601 timestamp when the issue was saved                    |

### Safeguards

- **Duplicate prevention:** Saving an already-bookmarked issue ID is a no-op; reads also deduplicate by `id`.
- **Malformed data resilience:** Non-JSON values, non-array payloads, and invalid/unsafe items (e.g., missing required fields or non-HTTP URLs) are ignored without crashing the page.
- **Restricted storage fallback:** If `localStorage` is unavailable or throws (such as in private browsing or full quota scenarios), actions degrade gracefully and show a status notice.
- **Cross-tab synchronization:** Listening to the browser `storage` event keeps the **Saved** count and list synchronized across open tabs.

## Known limitations

- Bookmarks are stored locally in the current browser (`localStorage`) — there is no backend or database sync in v1, so saved issues do not transfer across devices or browsers and are cleared if browser site data is wiped.
- Issue open/closed status is not refreshed automatically inside the **Saved** tab; click **View on GitHub** to see the latest issue state.

## Testing

Run the workspace verification checks from the repository root:

```bash
npm run build --workspace=@osct/shared
npm run typecheck
npm test
npm run lint
npm run build
```

### Manual verification checklist

1. Sign in and open `/discover`.
2. Click **Save** on one or more good-first issue cards and verify the button changes to **Saved** and the **Saved** tab count increments.
3. Open the **Saved** tab and confirm each saved issue displays its title, repository link, saved date, GitHub link, and **Unsave** button.
4. Refresh the browser and confirm saved issues remain in both the **Saved** tab and the **Discover** cards' **Saved** state.
5. Click **Unsave** (or **Saved** on the Discover card) and verify the item disappears immediately and the empty state renders once all bookmarks are removed.
6. Set `localStorage.setItem('osct-saved-issues', '{broken json')` in DevTools, reload `/discover`, and confirm the page loads cleanly without errors.
