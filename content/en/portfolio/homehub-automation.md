---
# Mock content: everything in this file is made up.
title: HomeHub Automation
slug: homehub-automation
description: Self-hosted smart home hub that connects lights, sensors and heating from different brands, and keeps working without internet.
date: 2025-11-14
media: https://media.giphy.com/media/077i6AULCXc0FKTj9s/giphy.gif
tags: [IoT, Go, MQTT, Raspberry Pi, Open Source]
keywords: [iot, smart-home, go, mqtt, raspberry-pi]
projectLinks:
  projectSectionSideMenuHeaderLinksTr:
    projectSectionLinkMainPageLinkTr: https://example.com/homehub
    projectSectionLinkDemoPageLinkTr: https://example.com/homehub/demo
  projectSectionSideMenuHeaderSourceTr:
    githubDownloadLinkTr: https://example.com/homehub/source
draft: true
---

## Overview

HomeHub is a small server for the home that connects smart devices from different brands and lets them work together. It runs on a Raspberry Pi, stores everything locally and needs no cloud account.

It started with a simple annoyance: four apps to turn off the lights, and none of them worked when the internet was down.

## The challenge

Most smart home products depend on the servers of their maker. That causes three problems:

- **Outages:** when the connection drops, so do the light switches
- **Lock-in:** devices from different brands can't react to each other
- **Privacy:** every switch and sensor reports to a server somewhere else

The goal was a hub that solves all three, and that anyone can install in ten minutes.

## Features

### Finds devices by itself {.bi-search}

New devices on the network appear in a list. Pick one, give it a name and a room, and it works.

### Rules across brands {.bi-house-gear}

A sensor from one brand can switch on a light from another. Rules are short text files that are easy to share.

### No internet needed {.bi-wifi-off}

Everything runs at home, so the lights still work when the connection is down.

### Private {.bi-shield-lock}

No account, and no data leaves the house.

### Safe updates {.bi-arrow-repeat}

If an update fails, the hub goes back to the previous version on its own.

### Open source {.bi-people}

Anyone can add support for a new device.

## How it works

Each type of device has an adapter that translates its messages into one shared format. The rule engine listens to those messages and answers with commands:

```go
func (e *Engine) Handle(ev Event) []Command {
	var out []Command
	for _, r := range e.rules {
		if r.Trigger.Matches(ev) && r.Condition(e.state) {
			out = append(out, r.Actions...)
		}
	}
	return out
}
```

A rule is a short text file:

```yaml
name: Evening lights
when: sunset
if:
  anyone_home: true
then:
  - living_room.lights: 40%
  - hallway.lights: on
```

### Supported devices

| Type | Protocol | Status |
|------|----------|--------|
| Lights and plugs | Zigbee | Stable |
| Thermostats | Z-Wave | Stable |
| Door and window sensors | Zigbee | Stable |
| Cameras | RTSP | Beta |
| Blinds | Matter | Planned |

### What I learned

Writing adapters was the easy part. Most of the time went into what happens when something fails: an empty battery, a full memory card, an update interrupted by a power cut.

> The first version asked for an IP address. Nobody in the test group knew theirs, so finding devices automatically became the most important feature.

## Results

- **50 ms** to switch a light, down from 400 ms through the cloud
- **1,200** installations in the first six months
- **35** outside contributors

## Technology

- **Core:** Go, in a single 14 MB program
- **Messages:** Mosquitto MQTT broker
- **Storage:** SQLite
- **Interface:** Svelte app that also works offline
