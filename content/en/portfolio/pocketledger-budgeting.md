---
# Mock content: everything in this file is made up.
title: PocketLedger
slug: pocketledger-budgeting
description: Private budgeting app for Android that keeps all data on the phone.
date: 2025-02-08
media: https://media.giphy.com/media/3o7btPCcdNniyf0ArS/giphy.gif
tags: [Android, Kotlin, Finance]
keywords: [android, kotlin, finance, privacy]
projectLinks:
  projectSectionSideMenuHeaderDownloadsTr:
    googlePlayStoreDownloadLinkTr: https://example.com/pocketledger/play
    fDroidDownloadLinkTr: https://example.com/pocketledger/fdroid
  projectSectionSideMenuHeaderSourceTr:
    githubDownloadLinkTr: https://example.com/pocketledger/source
draft: true
---

## Overview

PocketLedger is a budgeting app that does one thing: show how much money is left this month.

## The challenge

Most budgeting apps want access to your bank account, and many people aren't comfortable with that. PocketLedger had to be useful without it, and quick enough that people keep using it.

## Features

### Two taps {.bi-plus-circle}

Enter an amount, pick a category, done.

### Monthly budgets {.bi-pie-chart}

Set a limit for each category and see what is left.

### Private {.bi-shield-lock}

No account, no bank connection, no advertising. Backups are encrypted.

### Widget {.bi-phone}

The amount left, on the home screen.

## How it works

Everything happens on the phone. Expenses are stored in an encrypted database, and the key is kept in the secure storage of Android.

The amount left is calculated again after every change, so the app and the widget always show the same number.

## Results

- **8,000** downloads without any marketing
- **4.6** stars from 410 reviews
- **2 taps** to add an expense

## Technology

- **App:** Kotlin with Jetpack Compose
- **Storage:** Room, encrypted with SQLCipher
