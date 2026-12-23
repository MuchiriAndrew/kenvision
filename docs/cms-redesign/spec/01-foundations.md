# Foundations

`design/styles.css` holds the real values. Light tokens are on `.kv` and dark tokens on `.kv.dark`.

## Colour tokens

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--bg` | #f4f5f9 | #11131b | Page background |
| `--card` | #ffffff | #1a1d29 | Cards, side menu, top bar |
| `--ink` | #171a2e | #f1f2f8 | Main text |
| `--mute` | #565c76 | #a9aec4 | Secondary text, help text |
| `--line` | #dcdfea | #2c3041 | Card borders, dividers |
| `--edge` | #8c92ab | #6c7290 | Input and outline button borders |
| `--in` | #ffffff | #131620 | Input background |
| `--acc` | #34439a | #aab4ff | Main button, links, current item, focus ring |
| `--on` | #ffffff | #141833 | Text on `--acc` |
| `--soft` | #e7e9f7 | #262b45 | Current menu item, hover, chosen option |
| `--red` | #b3312d | #ff9d94 | Errors, delete and reject |
| `--late` / `--latet` | #fbdedc / #8a1d19 | #561f1c / #ffc9c3 | Late label, error summary, Rejected |
| `--warn` / `--warnt` | #fdebc8 / #5e3b00 | #45320c / #ffd993 | Due soon, waiting, menu counts, notices |
| `--good` / `--goodt` | #d9f2e3 / #0d5130 | #143d2a / #a5e8c3 | Confirmed, Open, Active, Here |
| `--off` / `--offt` | #e6e8f0 / #40455c | #2e3140 / #cfd3e6 | Neutral label, disabled button |
| `--rest` | #b9bed2 | #4a5070 | Chart columns outside the chosen period |

Colour is never the only sign. Every coloured label also has words.

## Type
Outfit, weights 400, 500 and 600. Body is 16px with line height 1.5.

| Use | Size and weight |
|---|---|
| Page title | 32px, 500, line height 1.2 |
| Dialog title | 23px, 500 |
| Dashboard card title | 20px, 500 |
| Form card title | 19px, 500 |
| Large number | 28px, 500 |
| Label, button, table link | 16px, 500 (main button 600) |
| Help text | 15px |
| Table heading, label chip, menu group | 14px |

## Sizes
- Side menu 256px. Content is at most 1160px wide, with 36px side padding (20px on phones).
- Card: 1px `--line` border, 6px corners, 24px padding. No shadows.
- Buttons and inputs: 4px corners. Buttons are at least 44px high and inputs at least 46px.
- Gaps: 24px between form cards, 28px between dashboard cards, 20px by 24px between fields.
- Icons are line icons from `design/icons.json`: 24 by 24 box, 1.7 stroke, drawn at 18 to 22px.
- There is no animation. If you add any, respect `prefers-reduced-motion`.

## Components

| Component | Look | States |
|---|---|---|
| Main button | `--acc` fill, `--on` text | Disabled: `--off` fill, `--offt` text |
| Outline button | 1px `--edge` border | Disabled: 35% opacity |
| Danger button | `--red` fill, in dialogs only | |
| Danger link | `--red` text, no border | |
| Input | `--in` fill, `--edge` border | Error: `--red` border, message below in `--red` |
| Choice buttons | One button for each option | Chosen: `--soft` fill, `--acc` border |
| Label chip | 14px, 4px corners | Green, amber, red or grey: see `statusColours` in `fields.json` |
| Tabs | 3px `--acc` line under the current tab | Can carry a "To do" chip |
| Dialog | Card, at most 560px wide, on a dark cover | Scrolls inside when it is tall |

## Phone and small screens
- Below 860px the side menu becomes a "Menu" button at the top. Choosing a page closes it.
- Cards and form columns stack into one column.
- Tables scroll sideways inside their own card. The page itself never does.

## Accessibility
- Everything works with a keyboard. Focus shows a 2px `--acc` outline.
- Menu groups use `aria-expanded`. The current page uses `aria-current="page"`.
- Tabs use `role="tablist"` and `aria-selected`. Choice and toggle buttons use `aria-pressed`.
- Dialogs use `role="dialog"` and `aria-modal`. Focus moves in and stays in. Escape closes, and focus goes back to the button that opened it.
- Fields with errors use `aria-invalid` and `aria-describedby`. The error summary uses `role="alert"`.
- "Saved" and similar messages use `role="status"`.
- Touch targets are at least 44px where there is room.

## Not in the design
These are suggested defaults. Ask if you want something different.

| Situation | What to do |
|---|---|
| Loading | Keep the layout and show grey blocks where the content will be |
| Saving | Turn the button off and show "Saving…" |
| Save failed | "We couldn't save this. Your changes are still here. Try again." Keep everything typed |
| Signed out while working | Ask them to sign in again, then return to the same page |
| No permission | "You don't have access to this page. Ask a super admin." |
| Someone else changed the record | Say who changed it and when. Do not overwrite it silently |
