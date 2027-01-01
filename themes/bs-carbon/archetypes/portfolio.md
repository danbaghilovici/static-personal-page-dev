---
title: "{{ replace .Name "-" " " | title }}"
slug: {{ .Name }}
description: One sentence that says what it is and who it is for.
date: {{ .Date }}
media: # address of the cover image, at least 1300px wide
tags: [] # the first one is shown above the title in the list
projectLinks:
  projectSectionSideMenuHeaderLinksTr:
    projectSectionLinkMainPageLinkTr: https://
    projectSectionLinkDemoPageLinkTr: https://
  projectSectionSideMenuHeaderSourceTr:
    githubDownloadLinkTr: https://
draft: true
---

<!-- Keep these six headings and their order; the contents list is made from them. -->

## Overview

What it is, in two or three sentences.

## The challenge

Which problem it solves, and for whom.

## Features

<!-- An even number looks best. The name in {.bi-…} is the icon: https://icons.getbootstrap.com -->

### First feature {.bi-lightning-charge}

What it does, in one or two sentences.

### Second feature {.bi-shield-lock}

What it does, in one or two sentences.

## How it works

Free text, with code, tables and ### headings where needed.

## Results

<!-- Three short numbers in bold, each followed by what it means. -->

- **50%** less of something
- **1,000** of something else
- **2x** faster

## Technology

- **Backend:** language and framework
- **Frontend:** language and framework
