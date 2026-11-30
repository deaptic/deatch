---
name: deatch-commit
description: Write a commit message for the changes that are not committed yet. Use when asked for a commit message, "commit message?", or what to call a commit. Writes the message only; never commits.
---

# Commit message

Writes a message for what is uncommitted right now. It does not commit, stage or
push.

Commit messages are the source the release notes are written from. Someone
reading only the log, without the diff, must be able to tell what a user will
notice and what they won't.

## Steps

1. Look before writing: `git status --short` and `git diff HEAD --stat`, then
   `git diff HEAD` for anything the file names don't explain. Note what is
   staged and what is not.
2. Read the last few subjects (`git log --format=%s -15`) and follow the same
   style.
3. Describe only what is uncommitted. Work that is already committed, or was
   only discussed, stays out.
4. Write one message that covers everything uncommitted, staged or not. Pick
   the type from the change a user notices most. Don't offer to split the
   commit unless the user asks for that.

## Pick the type by what the user notices

- `feat`: the user can do something new, or something looks or works
  differently.
- `fix`: something the user could hit was wrong and now is right.
- `refactor`, `chore`, `test`, `docs`, `build`, `ci`: nothing changes for the
  user. Use these even when the change was large; they tell release notes to
  skip the commit.
- A change that is faster or lighter but looks the same is `refactor`, unless
  the user would feel it, then `fix`.

## The subject line

- Format: `type(scope): summary`. The scope is the place in the product the
  user knows by name, like a page or panel. Leave it out when the change spans
  several places.
- For `feat` and `fix`, write the summary as the user would notice it, in the
  words the screen uses. Say what is different now, not how it was done.
- For the other types, say what changed in the code, plainly.
- One change per subject. If a `feat` or `fix` holds two or more things a user
  would notice, keep the subject to the main one and list the rest in the body.
- Lowercase, no full stop, about 50 to 70 characters.
- No internal names, code terms or the team's nicknames for parts of the
  product in `feat` and `fix` subjects.

## The body

Add one whenever a `feat` or `fix` changes more than the subject says, or the
subject alone wouldn't tell a user what changed. Skip it for small, obvious
commits.

- Keep it short: at most 5 lines, each under about 80 characters. Merge
  related changes into one line and leave out small ones.
- One line per change a user notices, in plain words, each able to stand alone.
- Then one line per change a user would not see but that changes how the app
  behaves, like retries or limits, in the same plain words.
- Then, only if needed, one line on why, or what was removed.
- If the change answers feedback someone sent, end the body with "From
  feedback." so the release notes can credit it.
- No file lists, no code walkthrough, no line-by-line retelling of the diff.

## Never

- Nothing beyond the subject and body: no lines about who or what wrote the
  change.
- No commit, stage or push unless the user asks for it.
- No describing changes that are not in the working tree.

## Output

The whole message goes in one code block, ready to copy: the subject, a blank
line, then the body lines. Nothing else goes in the reply: no notes on files,
staging or how to split it.

```
feat(scope): what the user notices first

One line for each change a user notices.
One line for each change a user would not see but that changes how the app behaves.
```
