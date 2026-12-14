# Changelog

What's new in each version of Deatch, newest first.

## v0.5.6 — 14 December 2026

Messages Twitch won't send now stay in chat with a Resend button.

### Improved

- When Twitch won't send your message, it shows in chat as Not sent with the reason, like slow mode, and a Resend button.

### Fixed

- Whispers and other saved chat no longer fail to load with "database is locked" right after Deatch starts.

## v0.5.5 — 7 December 2026

Jump to message in the Inbox works again, and mentions can all be marked as read at once.

### New

- Mark all as read on the Inbox Mentions tab moves every unread mention to Earlier in one click.

### Fixed

- Jump to message in the Inbox opens the channel at the mention instead of at the latest messages.

## v0.5.4 — 6 December 2026

The message box always empties when you send, and fewer interruptions after small updates.

### Improved

- What's new only pops up after bigger updates. After small ones, a dot on the What's new button shows until you open it.

### Fixed

- The message box always empties when you press Enter. A message held by AutoMod no longer comes back into it.
- You can send again while your last message is still sending, and messages go out in order.

## v0.5.3 — 3 December 2026

Channel point rewards as cards, and previews for Twitch links in chat.

### New

- Channel point rewards show as cards, two per row. Rewards you can't redeem yet are faded and say why.
- Twitch links in chat always show a preview, like a clip or channel, and open without asking first.

### Improved

- Releases now come only as the setup installer. The .msi download is gone.

### Fixed

- Opening unban requests as a moderator no longer shows errors.
- The update pop-up no longer shows a send feedback button.

## v0.5.2 — 30 November 2026

Send feedback from the app, and mark new accounts in channels you moderate.

### New

- Send feedback from Settings, System or the What's new page.
- Mark new accounts in Settings, Moderation puts a sprout next to messages from young accounts in channels you moderate.
- Settings, Integrations has 7TV, BetterTTV and FrankerFaceZ cards for their emotes, badges and name styles.

### Improved

- Discord status shows what you're doing more accurately, like the Explore category you're browsing.
- The OBS widget follows your Integrations settings.
- Deatch sends anonymous error reports and usage statistics. Turn them off in Settings, System.
- Wording is clearer and more consistent across the app in English and Finnish.

### Fixed

- Animated FrankerFaceZ emotes now move instead of showing a still image.
- When a channel switches its 7TV emote set, the new emotes work right away.
- Middle-clicking a channel or clip on Home opens it in your browser.
- Hovering a name in chat no longer shows "false".
- The browser extension only says Connected while Deatch is open.
- Switching top categories in Explore no longer mixes up the list.

## v0.5.1 — 30 November 2026

Nicknames and notes for people, and no more pop-ups in the corner.

### New

- Give someone a nickname or a note only you can see. Right-click their name or open their user card.
- Sort live channels by Recommended to see the ones you chat in most first.
- The list on the left now always shows the live channels you follow.
- When you copy something, "Copied" shows for a moment at the top of the window.

### Improved

- Errors now show where you were working, like inside the form you filled in, not in a pop-up.
- Settings has a new Channels page for the order of your channels and keeping their chats open.
- Home is simpler, and its cards fit both small and large windows.
- Upcoming streams on Home show when they start, like "tomorrow 18:00".
- Explore now uses the whole width of the window.

### Fixed

- Upcoming streams no longer go missing when a streamer's schedule has no end time.
- Resizing the window no longer shows error messages.

### Removed

- The pop-up messages in the corner of the window.
- The chat stats and emote stats cards on Home.

## v0.5.0 — 28 November 2026

A new Home page to start your day, and Deatch can now live in the system tray.

### New

- Home is the new start page, with your chat activity, your stream, emotes, who went live, upcoming streams and top clips.
- Closing the window keeps Deatch running in the system tray, with a dot on the icon when something is unread.
- With Link, see your channel points, claim the bonus automatically and redeem rewards from Deatch.
- Drops show their progress in the activity strip and can be claimed automatically.
- Check for updates from the tray menu or Settings.

### Improved

- Emotes you use often come first in autocomplete.
- Filter Inbox mentions to show Replies, Mentions or Keywords.
- Deatch opens at sign-in the way you left it, and Settings pages are grouped more clearly.
- Link can show stream stats next to the uptime on Twitch.
- Tooltips wait a moment before showing and no longer appear on obvious buttons.

### Fixed

- Mention cards say whether it was a reply, a mention or a keyword match.

### Removed

- Clear all in the Inbox. Mentions leave when you mark them as read or after 7 days.

## v0.4.5 — 26 November 2026

Mentions and whispers now share one Inbox, and Deatch is easier to use from the keyboard.

### New

- The Inbox brings mentions and whispers together on one page, with unread counts on each tab.
- Press Ctrl+/ to see the keyboard shortcuts for where you are.
- Link can be turned off in Settings > Link, which hides it from the channel list.

### Improved

- Mentions show replies and follow your chat text size, pictures and timestamps settings.
- The whisper list shrinks to pictures when the window is narrow.
- Live channels show their viewer count next to the name, leaving room for the game.
- Focus outlines only appear when you use the keyboard.

### Fixed

- Message search shows channel names instead of numbers.

## v0.4.4 — 26 November 2026

See what's new in each update, right in the app.

### New

- A What's new page lists every release. Open it from the sparkle button in the title bar.
- After an update, a popup shows its highlights, with a link to the full list.

### Improved

- Release pages on GitHub include these notes too.

## v0.4.3 — 26 November 2026

Right-click menus work properly again, and event icons in compact mode look tidier.

### Improved

- In compact mode, event icons are now small coloured badges. Hover one to see what kind of event it is.
- The widget preview in Settings > Widgets shows your own name, colour and profile picture.

### Fixed

- Copy, Pin, Delete and Raid in right-click menus work again.

## v0.4.2 — 25 November 2026

Show your chat on stream with the new OBS widgets.

### New

- Widgets show your chat on stream as an OBS Browser Source. Style each one, hide !commands or chosen users, and preview it live in Settings > Widgets.

### Fixed

- The message box empties as soon as you send, even if you keep typing.
- Profile pictures that are already loaded no longer fade in again.

## v0.4.1 — 25 November 2026

Link previews, a live outline on your own channel, and clearer chat events.

### New

- Links from trusted sites show a preview, and Deatch asks before opening links from other sites. Trusted sites are listed in Settings > Embeds.
- Your own channel in the channel list has a red outline while you're live, with the same hover card as other channels.

### Improved

- Chat events are clearer: who did it in the title, short details below, clickable names, and their own colour for moderation.
- Frequently used emotes count the emotes you send, not only the ones you pick from the emote picker.
- Busy chats run more smoothly, and the app looks more consistent in light and dark themes.
- The Link browser extension skips private tabs and handles replaced tabs.

### Fixed

- Unread counts ignore hidden messages and clear when you mark a channel as read.
- Your settings are kept if saving fails.
- Escape closes suggestion lists, and focus returns where it was after you close a menu.

## v0.4.0 — 24 November 2026

Timers, chat history search, and moderation from the keyboard.

### New

- Timers post repeating messages in your channel while you're live. Set them up in Settings > Timers.
- Ctrl+F searches your saved chat history and jumps to the message, in one channel or all of them.
- Keyboard moderation: select a message, press M, then one key to delete, time out or ban. Turn it on in Settings > Moderation.

### Improved

- Live status is easier to spot: a red, pulsing broadcast icon on the channel header, and offline channels dimmed in the channel list.
- Moderator tools can be switched off in Settings > Moderation to see the app as a viewer.
- Followed channels are off by default, with a one-click prompt in the channel list to show them.
