# Zen Browser

Search and open Zen Browser tabs from search query, opened tabs, bookmarks and history.

I just copied the Mozilla Firefox extension of crisboarna and adjusted it to fit Zen Browser, so all the credit goes to that extension.

New Tab search can be configured to search from the following sources:
- Browser Default (default, uses Zen's configured default search engine)
- Google
- DuckDuckGo
- Bing
- Brave
- Baidu
- Qwant
- Kagi

Limitations (due to limited AppleScript support in Firefox-based browsers):
- When searching open tabs, the session file is read and parsed to get the list of open tabs. This means that the list of open tabs will not be updated until the session file is updated. This is done by Firefox-based browsers when it checkpoints itself or when Zen is closed.
- Selecting an open tab will result in cycling through open tabs until desired tab. This is due to the fact that AppleScript does not support opening a specific tab in Zen.

## Open Tab by Number

Opens one of your first 8 tabs, such as an Essential, even when Zen is closed. It sends Zen's default `⌘1`–`⌘8` shortcuts (`Ctrl+1`–`Ctrl+8` on Windows), so it does not work if you have remapped them. You can also pick a workspace by its position: the command then switches to it first, using the workspace shortcuts set in your Zen. Without one, it uses the active workspace. To give a tab its own hotkey, create a Raycast Quicklink for this command with the tab and workspace numbers filled in.
