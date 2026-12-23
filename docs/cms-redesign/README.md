# Kenvision CMS redesign: handover

This folder has everything needed to build the new Kenvision CMS screens. It is written for a developer working with Claude Code.

## How to use it

1. Copy this whole folder into the CMS repository as `docs/cms-redesign/`.
2. Add this line to the `CLAUDE.md` in the root of the repository. Create the file if there isn't one.

   ```
   @docs/cms-redesign/CLAUDE.md
   ```

3. Make a new branch, and take a backup of the staging database.
4. Start Claude Code in the repository and paste this:

   ```
   Read docs/cms-redesign/CLAUDE.md and docs/cms-redesign/spec/04-build-plan.md.
   Do phase 0 only. Do not change any code yet.
   Write the field map to docs/cms-redesign/field-map.md, then list what is
   missing from our data and anything you are unsure about. Stop there.
   ```

5. Read the field map together. Fix anything wrong before any code is written.
6. Do one phase at a time, in a new session, with its own pull request:

   ```
   Read docs/cms-redesign/CLAUDE.md. Do phase 1 from the build plan.
   When it is done, run the app, take screenshots at 1440px and 390px,
   compare them with the pictures in screens/, and fix the differences.
   Then go through the phase's checks and tell me which pass.
   ```

## What is inside

| Folder | What it holds |
|---|---|
| `CLAUDE.md` | Short rules the agent reads every time |
| `spec/01-foundations.md` | Colours, type, spacing, buttons, phone layout, accessibility |
| `spec/02-screens.md` | The menu and what each screen does |
| `spec/03-rules.md` | How it must behave, as numbered rules |
| `spec/04-build-plan.md` | The phases, with checks for each |
| `spec/05-open-questions.md` | Decisions Kenvision still has to make |
| `spec/06-content-fixes.md` | Problems in the current CMS data |
| `spec/fields.json` | Every list, form, field, option, message and role, as data |
| `screens/` | Pictures of 73 screens, and the same screens as plain HTML |
| `design/` | Colours as CSS, icons, logos and the prototype source |

## The clickable version

The clickable design is at https://claude.ai/artifact/8U2yo2qYawAWtsTb8jqEeV. It is private, so its owner has to share it with you first. Claude Code does not need it: `screens/` has the same screens.
