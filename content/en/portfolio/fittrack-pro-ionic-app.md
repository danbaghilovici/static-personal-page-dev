---
# Mock: the date, the links, "The challenge" and "How it works" are made up.
title: FitTrack Pro
slug: fittrack-pro-ionic-app
description: Cross-platform fitness tracking mobile app built with Ionic and Angular for iOS and Android.
media: https://media.giphy.com/media/l0HlNQ03J5JxX6lva/giphy.gif
keywords: [ionic, mobile, angular, fitness, cross-platform]
date: 2026-01-16
tags: [Mobile, Ionic, Angular, Fitness]
projectLinks:
  projectSectionSideMenuHeaderDownloadsTr:
    googlePlayStoreDownloadLinkTr: https://example.com/fittrack/play
  projectSectionSideMenuHeaderLinksTr:
    projectSectionLinkMainPageLinkTr: https://example.com/fittrack
draft: true
---

## Overview

FitTrack Pro is a fitness app for iOS and Android with workout tracking, progress charts and challenges with friends. Both versions come from a single codebase.

## The challenge

Gyms are often in basements, and basements have no signal. Most fitness apps need a connection to save a set, so people went back to writing in notebooks.

The app had to work fully offline, and a small team had to be able to maintain it for two platforms.

## Features

### Workout tracking {.bi-activity}

Over 200 exercises with videos, a builder for your own workouts, and GPS for running and cycling.

### Progress {.bi-graph-up}

Charts for weight, strength and cardio, weekly summaries and personal records.

### Friends and challenges {.bi-people}

Weekly competitions, shared workouts and group challenges with leaderboards.

### Works offline {.bi-wifi-off}

Everything is saved on the phone first and synchronised when there is a connection.

## How it works

Every change is saved on the phone first, so the app never waits for a connection. A queue keeps the changes that still have to be sent:

1. The set is saved in a local SQLite database
2. The change is added to the queue
3. When there is a connection, the queue is sent to the server
4. If the same workout was edited on two devices, the newest version of each set is kept

## Results

- **50,000+** downloads on the App Store and Google Play
- **4.7** stars on average
- **85%** of users still active after 30 days

## Technology

- **App:** Ionic 7 with Angular 17
- **State:** NgRx
- **Backend:** Node.js with Express and PostgreSQL
- **Sign-in:** Firebase Auth with social login
- **Notifications:** Firebase Cloud Messaging
- **Analytics:** Mixpanel
