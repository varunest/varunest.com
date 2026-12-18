---
slug: pokerfriends
topic: projects
date: 2026-12-18
title: "I built a poker game so my friends and family can play on a video call"
summary: "Texas Hold'em on your phone, with everyone's face at the table. Play coins only. Built in four days with a team of AI agents."
image: ../../assets/posts/pokerfriends/hero-1600x900.png
ogImage: ../../assets/posts/pokerfriends/og-1200x630.png
tags:
- side-project
- cloudflare
- react
- ai-agents
- games
---


![pokerfriends on a phone: a blue poker table with live video tiles at every seat and five cards in the middle.](../../assets/posts/pokerfriends/hero-1600x900.png)

I play a lot of poker with friends and family whenever we hang out. The cards are almost an excuse. What we really like is the table talk, the bad bluffs and the arguments about who should have folded.

The problem is that we don't all live in the same place anymore. So I made a game we can play together on a video call. It's called **pokerfriends**, and you can try it at [poker.varunest.com](https://poker.varunest.com).

<video controls muted loop playsinline preload="none" data-autoplay width="360" height="640" poster="/posts/pokerfriends/demo-stock-poster.jpg" aria-label="pokerfriends demo: friends laughing on video calls, then a hand of poker at a table with a live video tile at every seat">
  <source src="/posts/pokerfriends/demo-stock.mp4" type="video/mp4" />
</video>

*The faces in these clips are licensed stock footage, not my family. Credits at the end.*

## What it does

**Video at every seat.** Each seat at the table is a live video tile. You see who's thinking, who's laughing, and who is very obviously bluffing. A small ring lights up on whoever is talking. Camera off is fine too: you get a cartoon avatar instead.

![The table on the flop: seven players in video tiles around a blue table, three cards in the middle, and your own two cards at the bottom.](../../assets/posts/pokerfriends/table-flop-phone.png)

**Made for phones.** Almost everyone in my family plays on their phone, often from the couch. So the whole game was designed phone first, with big buttons you can reach with one thumb. It works in any browser, with nothing to install.

**Host a table, share a code.** One person taps *Host a table* and shares a short code. Everyone else types it in and picks a seat. No sign-up, no accounts.

![The pokerfriends home screen with a name box, Host a table and Join with code.](../../assets/posts/pokerfriends/home-phone.png)

**Play coins, just for fun.** Everyone sits down with 1,000 play coins. Nobody pays anything and nothing real changes hands. The game keeps score so you know who had a good night, and the chip leader gets a little crown above their tile that hops over when someone takes the lead.

![The table on the last card, with a crown above the chip leader's tile.](../../assets/posts/pokerfriends/play-coins-1080x1350.png)

**Host controls.** The host runs the night: when to deal, the blinds, the turn timer, how far players can top up, and whether everyone needs their camera on to sit down.

**An Android app.** There's also an Android app, now in testing with family, for those who prefer an icon on their home screen. On iPhone, the website works in the browser.

<video controls muted loop playsinline preload="none" data-autoplay width="360" height="640" poster="/posts/pokerfriends/at-the-table-poster.jpg" aria-label="A hand at normal speed: cards dealt to seats with live video, bets sliding into the pot, then the flop">
  <source src="/posts/pokerfriends/at-the-table.mp4" type="video/mp4" />
</video>

*A hand at normal speed: the deal, the bets sliding into the pot, and the flop.*

## How it's built

I wanted three things from the tech: nobody can cheat by peeking at the deck, the game keeps going if someone's phone dies, and a family game night costs nothing to run.

![Diagram: phones talk to one Durable Object per table over a WebSocket for moves, and to Cloudflare Realtime over WebRTC for video. A pure TypeScript game engine runs inside the Durable Object, and Cloudflare Workers serve the app.](../../assets/posts/pokerfriends/how-it-works-2400x1350.png)

- **One small server per table.** Each table is a [Cloudflare Durable Object](https://developers.cloudflare.com/durable-objects/). It shuffles, deals, checks every move and pays out the pot. Phones only send what the player wants to do ("call", "raise 40") and draw what the server tells them. Your two cards go only to your phone, so nobody sees them unless the hand reaches a showdown.
- **A pure game engine.** The rules of Texas Hold'em (betting rounds, side pots, ranking hands) live in their own TypeScript package with no network code at all. That makes them easy to test on their own, and it leaves room for Omaha and other variants later.
- **Video on Cloudflare Realtime.** Camera and mic go through [Cloudflare Realtime](https://developers.cloudflare.com/realtime/), so each phone sends one stream and receives everyone else's. A Worker hands out short-lived tokens, and the game server never touches the video.
- **React on the front.** The app is React and Vite, served from Cloudflare Workers. The Android app is the same web app inside a thin native shell (Capacitor), so a fix to the website is a fix to the app.

Everything runs on one Cloudflare account, and a family-sized game fits inside the free allowances.

## Built by a team of AI agents

I didn't write most of this code myself. I set it up like a small studio, with AI agents in different roles, and I made the calls.

There's a game engine developer, a realtime (server) developer, a frontend developer, a UX designer, a design critic, an animation designer, a sound engineer, a reviewer, QA, a product lead, an architect, a maintainer, a mobile engineer, a release manager, and even a marketing lead who made the images in this post. Fifteen roles in all. They ran on OpenAI Codex and Claude.

Each role has a short written profile: what it owns, and what it must never do. A few rules apply to everyone. The server is the only authority on the game. Your cards only go to your phone. Coins are always whole numbers. Nothing secret ever goes in the code. Every change goes through a review and a full set of tests before it merges.

From the first plan to a game my family could play took about four days, and around 200 small pull requests.

## What I learned

**Design first, then build.** The agents built clickable prototypes before writing any real code, and nothing got built until I liked the design. That saved a lot of back-and-forth later.

**"The tests pass" is not the same as "it works."** Early on, video was reported as done because every test passed. On the real site, it didn't work: the tests used a fake video service that accepted a request the real one rejected. After that, a feature only counts as live when an automated test plays it end to end, on a phone-sized screen, against the real website.

**A critic is worth its own role.** The designer kept adding helpful things, and the screens got busy. A separate critic whose only job is to say "this is cluttered" or "this sentence is too long" made the game much calmer to look at.

**Write the rules down once.** The most useful thing I did was put the non-negotiables in one file every agent reads first. When something slipped through, we wrote down which role should have caught it and changed that role's profile, so it doesn't happen twice.

**Phones are a different product.** Testing on a laptop told us almost nothing about a phone with a small screen, a notch and a thumb. Every screen now gets checked at phone widths, with long names, huge stacks and nine players squeezed in.

## Try it

Grab a few friends, host a table and play a hand: [poker.varunest.com](https://poker.varunest.com). If nobody's around, there's a practice table with bots.

It's play coins only, just for fun. It's also a side project, so a few things are still being fixed, like voice on iPhone and Safari. An iPhone app is on the list. If you play a hand and something feels off, I'd love to hear about it.

<video controls muted loop playsinline preload="none" data-autoplay width="360" height="640" poster="/posts/pokerfriends/last-card-poster.jpg" aria-label="The last card of a hand turning over at the pokerfriends table">
  <source src="/posts/pokerfriends/last-card.mp4" type="video/mp4" />
</video>

---

*The people in the video tiles are licensed stock footage from [Mixkit](https://mixkit.co), used under the Mixkit Free License. They aren't real players and don't endorse the game. No real friends or family appear in this post.*
