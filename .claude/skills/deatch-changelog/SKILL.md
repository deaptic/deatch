---
name: deatch-changelog
description: Write the CHANGELOG.md section for the next Deatch release from the commits since the last tag. Use when asked for a changelog, release notes, or "what's new" before running `vp run release`.
---

# Changelog

Writes one new section at the top of `CHANGELOG.md`. The section becomes the
GitHub Release text and an entry on the app's "What's new" page; its summary and
`New` and `Improved` lines also pop up the first time an updated copy starts,
but only for a minor or major release; a patch only puts a dot on the "What's
new" button.

## Steps

1. Find the last release: `git describe --tags --abbrev=0`.
2. Read what changed since then: `git log <tag>..HEAD --format="%h %s%n%b"`.
   - Skip `refactor`, `chore`, `test`, `docs`, `build` and `ci` commits: they
     change nothing a user notices.
   - For `feat` and `fix`, the subject and each body line are the user-facing
     changes. Merge lines about the same feature into one.
   - Open a commit's diff only when its message still doesn't make clear what a
     user would notice.
3. Ask which version this is if the user didn't say: the next patch, unless the
   release adds something users should hear about, then a minor, since only
   minor and major releases pop up.
4. Write the section under the `# Changelog` intro, following the writing rules
   in `docs/RELEASING.md`, in this shape:

   ```markdown
   ## v0.4.4 — 27 November 2026

   One sentence that sums up the release.

   ### New

   - …

   ### Improved

   - …

   ### Fixed

   - …
   ```

5. Show the user the section and wait for changes before they commit. Don't
   commit, tag or release yourself.

## Keep it short

- The summary names the one or two biggest changes, in under 15 words.
- Group by feature, not by commit: one line per feature, briefly saying what it
  adds, even when it took many commits. At most 5 lines in `New` and 5 in
  `Improved`. They're what users see in the app, so each must make sense alone.
- Fixes users would have hit get their own line; leave the rest out, with no
  catch-all line like "Many smaller fixes".
- Commits whose body ends with "From feedback." came from users. End those
  lines with "(thanks for the feedback)", so people see their reports lead
  somewhere.
- Plain text only: no bold, code marks or links. The app shows lines as written.
- No line over about 20 words. One sentence per line, two at most.
- A release with only invisible changes still gets a section: just the summary.

## Write for someone who has never seen the code

Readers are users, not developers. Use simple words, but never so simple that
the line stops saying anything. Every line answers two questions: what changed,
and where the user finds it or what they do.

- Name things the way the screen names them: page titles, menu items and
  button labels exactly as shown.
- Say how to reach a new feature when it isn't obvious, in one short step.
- Add a short example when it makes the change clear, introduced with "like".
- No internal or technical words: component names, code terms, protocols,
  architecture, or the team's own nicknames for things. Describe what the user
  sees instead.
- Removed features name what went away, in the words users knew it by.

Each line sits between two failures:

- Too technical: it explains how the change works inside.
- Too vague: it drops the detail that tells the user what actually changed.
- Right: one concrete change, where to find it, and an example if needed.
