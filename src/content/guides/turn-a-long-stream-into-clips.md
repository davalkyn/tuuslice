---
title: "Turn a long stream into clips people finish"
description: "A simple routine for finding the good moments in a long recording, cutting them for vertical, and posting without burning a whole day."
pubDate: 2026-12-24
featured: true
tags: ["clips", "tiktok", "shorts", "editing"]
---

Most people who find a small streamer find them through a clip, not through the live page. So the hour after a stream matters as much as the stream. Here's a routine you can repeat.

## Mark moments while you're live

The slowest part of editing is searching. Cut that down before you start:

- Set a **hotkey in OBS** for the replay buffer. When something happens, press it and the last 30 seconds are saved.
- No hotkey? Say a word out loud, like "clip". It makes a visible spike in the audio you can jump to later.
- Watch chat. A sudden burst of messages is a timestamp someone else made for you.

## Pick by reaction, not by skill

A clean win with a silent player is a worse clip than a silly death with a real reaction. When you choose between two moments, keep the one where **something changes**: calm to panic, winning to losing, confident to very wrong.

## Start late

Cut the clip so it begins on the first interesting sentence. No "wait, watch this", no walking to the place. If the first second would make sense as a thumbnail, you started in the right spot.

## Crop on purpose

A 16:9 recording turned to 9:16 keeps about a third of the picture. Decide which third. The [clip crop tool](/tools/clip-crop/) gives you exact numbers for OBS, your editor or ffmpeg.

Keep faces and captions away from the bottom and right edges, because the apps put their own buttons there.

## Caption everything

Plenty of people watch with the sound off. Burn in captions, keep them to a few words at a time, and fix the names the software gets wrong.

## Post one, then learn

Post your best clip first and leave a gap before the next. After a week, look at how long people watched, not only how many. Average watch time tells you what to make more of.

## Or let software do the boring half

This whole routine is why I built [AuraClip](/auraclip/). It listens for speech, laughter and audio spikes, ranks the moments, crops, captions, and waits for your yes before posting. It's my own product, so I'm biased. The routine above works without it.
