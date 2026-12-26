---
slug: home-lab-claude-code
topic: home-lab
date: 2026-12-25
title: "My home lab runs on pull requests that Claude Code writes"
summary: "I ask in plain words, Claude Code writes a plan, and nothing big changes until I say yes. Underneath: a Raspberry Pi, a NAS and about 30 Docker stacks."
image: ../../assets/posts/home-lab/hero-1600x900.png
ogImage: ../../assets/posts/home-lab/og-1200x630.png
tags:
- home-lab
- claude-code
- docker
- self-hosting
- ai-agents
---

![A transit map of a change. I ask, Claude writes a plan, and the line stops at my yes before it goes on to the NAS or the Raspberry Pi. A second line joins my devices to both machines.](../../assets/posts/home-lab/hero-1600x900.png)

Home Assistant, the app that runs my lights, restarted 11 times in about nine days. The culprit was one of my own automations. When one device's connection timed out, it could restart Home Assistant, even if the device had simply dropped off the network. No number of restarts was going to bring it back.

I had a hunch about that, so I asked Claude Code to check. It went through the history and the logs and told me I was right. The fix was small: when a device drops off the network, the automation now waits instead of restarting Home Assistant.

That's how I look after my home lab these days. I ask, Claude Code does the digging, and most changes arrive as a pull request against a Git repo that describes both of my machines.

I already had the machines and a good number of the apps when I created that repo on 18 November 2026. That's when they started moving into Git, and more have joined since. As of 25 December the repo has had about 250 pull requests, nearly all of them merged.

## Two machines, about 30 Docker stacks

Nearly all the apps on both machines run in Docker. I count them in stacks. A stack is usually one app and its helpers, described in one Compose file, which tells Docker what to run.

![What runs where, as a transit map. Docker, Portainer and Tailscale are on both machines. The NAS runs Immich, Plex, Paperless-ngx, Calibre-Web, Audiobookshelf and Homepage. The Raspberry Pi runs Home Assistant and the MCP gateway.](../../assets/posts/home-lab/what-runs-where-2400x2240.png)

**The Raspberry Pi** is a Pi 5 with 8&nbsp;GB of memory and an SD card. It runs [Home Assistant](https://www.home-assistant.io) for lights, TV and routines. It also runs a few small services I built so Claude can use my own tools. They're called MCP servers, after the Model Context Protocol, a standard way to connect AI models to tools. They share one gateway. One of them manages YouTube Music playlists.

**The NAS** (network-attached storage, a small server full of disks) is a four-bay UGREEN with 32&nbsp;GB of memory. It does the heavy lifting. Four hard disks in RAID 5 hold files and media, and two mirrored NVMe drives hold app data. A small UPS keeps it up through short power cuts.

The apps I'd name first are **Immich** for photos, **Plex** for films, TV and music, **Paperless-ngx** for scanned documents, **Calibre-Web** for ebooks, **Audiobookshelf** for audiobooks, and **Homepage**, one dashboard for all of it.

Portainer deploys the stacks and Backrest runs the nightly backups. Watchtower sends me a note when it spots an update, but installs nothing.

## One Git repo describes both machines

There's a folder for every stack, a page that says what runs where, step-by-step notes for the jobs done by hand, and a short plan for each bigger change. The apps' secrets are kept out of it.

It also has a file called [`CLAUDE.md`](https://code.claude.com/docs/en/memory), which Claude Code reads before it does anything. That's where the rules live. Here is a shortened version:

```md
# Rules

- Read anything. Change it in Git.
- Never delete without a clear yes.
- Back up first.
- Never print a secret.
- Look versions up. Don't guess.
- Each fact lives in one place.
```

Next to the rules are five [agent roles](https://code.claude.com/docs/en/sub-agents). Each is a short Markdown file:

- **Inspector.** Looks at what is really running. Read-only.
- **Planner.** Writes one page: what changes, what data is at risk, how we'll check it, and how to roll it back.
- **Stack author.** Writes the Compose file and the docs.
- **Verifier.** Compares the work with the running machine, before and after.
- **Reviewer.** Reads everything once more for leaked secrets, accidental exposure and data loss. Also read-only.

I built [my poker game](/blog/pokerfriends) with a similar setup, only with fifteen roles.

## Nothing big changes until I say yes to the plan

A bigger change starts with me asking for something in plain words, from my phone or the laptop. The inspector looks at the machine, and the planner writes its page. Then everything stops and waits for me.

![How a change ships, as one transit line. I ask, then Claude inspects and plans. The plan lists what changes, what data is at risk, how we’ll check it and how to roll it back. Everything waits for my yes. Then: write, verify, review, pull request, merge, redeploy, check.](../../assets/posts/home-lab/how-a-change-ships-2400x2180.png)

This is my part of the job. I read the plan and say yes, or I change it. The data at risk and the rollback are on the page, so I see both before anything has been touched.

After a yes, the change gets written, verified and reviewed, and becomes a pull request. When it merges, a GitHub Action gives Portainer a poke, and Portainer redeploys that one stack, usually within a minute. The checks from the plan run against the live app, and the plan goes into an archive with its results. There are around 50 finished plans in there now.

Early on I merged the pull requests myself. Now my yes on the plan is the approval. Once the change has been checked and reviewed, it merges without waiting for me. Independent jobs run as separate threads, so one waiting on my answer doesn't hold up the rest.

One scheduled job doesn't wait for my yes. Every week, a Claude run looks for better open AI models for an archive I keep on the NAS. It can add models on its own, but it can't delete any without asking me.

## New apps start out private

My phone, laptop, Pi and NAS are on one [Tailscale](https://tailscale.com) network. Apps get private HTTPS names on it. They open at home or away, as long as the device I'm using is on that network.

![Private by default, as two transit lines. My devices reach my apps at private addresses over a private network. A few things can be reached from the internet through a tunnel opened from inside, each with its own check.](../../assets/posts/home-lab/private-by-default-2400x1320.png)

For admin apps I also use one sign-in with two-factor. When something needs a public web address, it gets its own check on who gets in, and I put it behind a [Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/), which dials out from home.

## Naming the Paperless scans took two tries

When I scanned something with my phone, it arrived in Paperless called "Adobe Scan" and a date. That tells you when I scanned it and nothing about what it is.

The plan was to have a small AI model name them. It would run on the NAS itself, so naming a document wouldn't mean sending it to anyone.

The first try used the AI feature built into Paperless. At best, it gave one good title in six. The model was working from the text layer inside each scan, and on many scans that text was garbled.

The second try kept the same model but gave it a picture of page one instead of the text. All six titles were usable. Each took between 75 and 97 seconds on the NAS's processor, which is fine for a job nobody is standing over.

I added one rule of my own: never replace a name I typed myself.

## The dashboard needed a better memory

This fix was smaller. Some cards on my Homepage dashboard took a few seconds to fill in. So now each card shows its last numbers, dimmed, while the live ones load.

![A dark dashboard with system stats for the NAS and the Pi along the top, and cards for Plex, Immich, Calibre-Web, Audiobookshelf and Paperless with a few numbers on each.](../../assets/posts/home-lab/homepage-dashboard-2400x1142.png)

*A trimmed rebuild of my Homepage dashboard, with real numbers from 25 December.*

That worked, except the last numbers were saved in each browser, so a new device still started empty. The second fix keeps one shared copy on the NAS.

## What I'd tell someone starting out

**Get what you have into Git before you change it.** Then you can see exactly what each change did.

**Write the rules down once.** I said the same after the poker game, and it held up here. Put them in a file the agent always reads, so you don't have to repeat them with every request.

**Don't let the writer check its own work.** My verifier and reviewer are separate roles from the stack author, and the reviewer isn't allowed to edit anything.

**Ask for the rollback before the change.** It's much easier to write while everything still works.

**Restore something from your backup.** We restored a few files and compared them with the live ones by checksum. Until then, all I really knew was that the backup job ran.

## Still on the list

I'd like to run local AI models on a machine with more memory, at one address on my home network that every app can use.

It will start the same way: I'll ask, and then I'll have a page to read.
