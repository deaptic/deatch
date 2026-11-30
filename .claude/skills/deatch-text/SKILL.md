---
name: deatch-text
description: Write, review, rename or translate user-facing UI text in any app — message keys, wording, language variants, translations, ICU MessageFormat, adding a language. Use whenever a change adds or edits UI strings or locale files.
---

# UI text

Good UI text is short, consistent and unambiguous, and every locale says the
same thing. Treat strings like code: one home per string, named for what it is,
checked by tests.

## First, learn the project

Before writing anything, find out:

- Where messages live (locale files, message catalogs) and which file is the
  source language.
- How code reads them (`t("KEY")`, `intl.formatMessage`, …) and whether keys
  are type-checked.
- The message syntax (usually ICU MessageFormat) and the formatting locale per
  language.
- Any project glossary or style notes (look next to the locale files, in
  CLAUDE.md, or docs). Follow them over these defaults; if none exists and the
  project has more than one language, create one next to the locale files.
- Which tests assert exact text, and what checks the project runs.

## Keys

Name a key for where the text appears and what it is, never for its wording:
`WHERE_WHAT_KIND` (or the project's existing case style, e.g. `where.what.kind`).

- `WHERE` — the surface: a screen, panel or feature (`FEED`, `COMPOSER`,
  `SETTINGS_<SECTION>`, `MENU`, …), or a shared bucket (`UI` for shared
  controls, `ERROR` for generic failures). Toasts take their feature's WHERE.
- `WHAT` — the specific thing, short.
- `KIND` — ends every key:

| Suffix         | Is                                                           |
| -------------- | ------------------------------------------------------------ |
| `_LABEL`       | button, menu item, field, toggle, tab                        |
| `_TITLE`       | heading of a page, card, dialog                              |
| `_DESCRIPTION` | helper text under a label                                    |
| `_PLACEHOLDER` | text in an empty input                                       |
| `_HINT`        | short inline hint                                            |
| `_EMPTY`       | empty-state text                                             |
| `_STATUS`      | state word or phrase                                         |
| `_TOAST`       | pop-up confirmation                                          |
| `_ERROR`       | error message                                                |
| `_LINE`        | sentence in a feed, log or activity stream                   |
| `_REPLY`       | text the app posts on the user's behalf (bots, auto-replies) |
| `_VALUE`       | fragment inserted into other text (units, plural nouns)      |

A new key goes into every locale file in the same change. Delete keys nothing
uses. Same concept in two places may keep two keys (they can diverge in
translation), but the wording must match.

## Writing

Less is more: the fewest natural words that tell the user what they need.

- Labels: 1–3 words, sentence case, no period; actions are imperative.
- Descriptions add something the label doesn't. If one only restates its
  label, remove it.
- Toasts: past-tense confirmation, no period. Errors: what failed, plus one fix
  only when it helps. No apologies, no "please", no "successfully".
- Event lines use the tense of what actually happened: something started but
  still cancelable is "started", not done.
- Exclamation marks only for genuine celebration.
- Text posted on the user's behalf addresses its reader ("you" when replying
  to the person who asked) and skips context the reader already has.
- One word per concept across the whole app (sign in vs log in, turn on vs
  enable — pick one).
- Product names, key names, command syntax and units the user types stay
  untranslated and unchanged.
- Examples and test fixtures use generic names (user1, someone), never real
  people.
- Don't hardcode formatting into text: dates, times, numbers, lists and
  durations come from the locale's formatter, so they follow the language.

## Language variants and translations

- The source file is complete; every other locale has exactly the same keys.
- Regional variants of one language (en-US / en-GB, pt-BR / pt-PT) differ
  only in what genuinely differs (spelling, vocabulary, formatting locale).
  Keep each variant a full file unless the project chose overrides.
- Translate meaning, not words, and keep it as short as the source. Use the
  glossary; add new terms to it.
- Inflected languages: interpolated values (durations, names, counts) arrive
  in one fixed form, usually nominative. Word the sentence so that form is
  grammatical (colon, parentheses, a construction that takes it) rather than
  forcing a case the value can't have.
- Plural categories differ per language (`one`/`other`, `few`, `many`, …):
  use the target language's categories and correct noun forms in each.
- Translate per message, never by concatenating fragments; give translators
  whole sentences with placeholders.

## ICU MessageFormat

- Keep placeholder names, rich-text tags, plural/select variables and branch
  keys (`one`, `other`, `=0`, select values) identical to the source; only the
  text inside branches changes. A translation may nest branches differently
  when grammar needs it.
- Keep `#` inside plural branches.
- A single quote before `{` or `}` starts a literal section (`'{'` renders a
  brace). Avoid an apostrophe right before a brace by accident; verify any
  string with apostrophes renders as intended.
- Format-check by rendering, not just parsing, when wording around a
  placeholder changed.

## Adding a language

1. Copy the source file's keys; translate every value.
2. Register the language where the app lists languages: its name in its own
   language, its formatting locale, and its mapping from the system language.
3. Add it to the locale tests.

## Checks

Make sure tests exist that (a) parse every message in every locale and (b)
compare key sets across locales; add them if missing. After any text change,
run the project's format, lint, type, test and build checks, update tests that
assert exact text, and look at the running UI when wording could truncate or
reflow.
