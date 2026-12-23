# Kenvision CMS redesign: rules for the agent

You are restyling and extending an existing Payload CMS. You are not starting a new app.

## Read first
- `spec/04-build-plan.md`: do only the phase you were asked for.
- `spec/03-rules.md`: behaviour. Rule numbers such as PAY-3 are used in the build plan.
- `spec/01-foundations.md` before any styling. `spec/02-screens.md` before any screen.
- `spec/fields.json`: exact labels, options, help text and error messages. Look things up there; do not retype from memory.
- `screens/INDEX.md`: which picture shows which screen. Open the picture before you build the screen.

## Always
- Keep the existing collections, field names and data. Change labels, grouping, order and screens. `fields.json` ids are the design's own names, not Payload names: use `field-map.md`, made in phase 0.
- Check the installed Payload version in `package.json`, and read the docs for that version before using a feature. Prefer Payload's own custom components, custom views, hooks and access control over a separate admin app.
- Enforce every permission and money rule on the server, in access control and hooks. Hiding a button is not enough.
- Use the design tokens in `design/styles.css`. No new colours, fonts or corner sizes.
- Copy the words exactly: labels, buttons, help text and errors.
- Check every screen in light, dark and at 390px wide.
- Write a test for each rule marked **Test** in `spec/03-rules.md`.

## Never
- Never run against the production database. Never delete or rewrite real records, including the test ones in `spec/06-content-fixes.md`, without a person saying yes.
- Never rename or drop a database field without asking. New fields need a migration that keeps old data.
- Never add KES and USD together.
- Never put example people, payments or figures from the screens into the database.
- Never copy the prototype's code into the app. `design/prototype/` and `screens/html/` show layout and behaviour only.

## When something is unclear
- Check `spec/05-open-questions.md`. If it is listed there, use the "for now" answer and make it easy to change.
- If the design and the existing data disagree, stop and ask. Do not guess.
