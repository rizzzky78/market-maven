---
page: Chat History
route: /history
root: ../../README.md
related:
  - "../chat/README.md"
  - "../chat/c/[id]/README.md"
---

# Chat History

**Route / access:** `/history`, reached from the "Chat History" link in the app sidebar or navigation.
**Part of:** [Project root README](../../README.md)

## Purpose

Gives the user a single place to browse and jump back into their past conversations with Maven.

## What the user sees

A "Back to chat" link, the "History" title with the number of conversations and a New chat button, above a bento grid of chat tiles (1 column on mobile, 2 from `sm`, 3 from `lg`, 4 from `2xl`). Each tile shows when the chat was last active, its number of turns, its title and the opening prompt. The most recent chat is the single feature tile (2 columns, and 2 rows on `lg`) with a "Continue this chat" cue.

## What the user can do

Click any chat tile to reopen that conversation at [`/chat/c/[id]`](../chat/c/[id]/README.md).

## States & feedback

- Loading: `loading.tsx` renders the same header and a skeleton grid (feature tile plus five tiles).
- Empty: a single feature-sized tile explains that chats are saved here and links to a new chat.

## Flow

Reached from the sidebar inside [Chat](../chat/README.md). Selecting a tile returns the user to that specific [conversation](../chat/c/[id]/README.md).
