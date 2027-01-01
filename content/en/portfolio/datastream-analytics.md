---
# Mock: the date, the links, "The challenge" and "How it works" are made up.
title: DataStream Analytics
slug: datastream-analytics
description: Real-time data analytics platform for processing and visualizing streaming data at scale.
media: https://media.giphy.com/media/3oKIPEqDGUULpEU0aQ/giphy.gif
keywords: [analytics, big-data, visualization, streaming, dashboard]
date: 2026-05-22
tags: [Analytics, Streaming, Go, React]
projectLinks:
  projectSectionSideMenuHeaderLinksTr:
    projectSectionLinkMainPageLinkTr: https://example.com/datastream
  projectSectionSideMenuHeaderSourceTr:
    githubDownloadLinkTr: https://example.com/datastream/source
draft: true
---

## Overview

DataStream Analytics processes, analyses and displays streaming data from many sources as it arrives. It is built for companies that can't wait for a nightly report.

## The challenge

Reports were built from a copy of the data made every night. By the time someone noticed a problem, it was already a day old.

Running the same queries more often wasn't an option, because they slowed down the systems that customers were using.

## Features

### Stream processing {.bi-lightning-charge}

Handles millions of events per second from Apache Kafka, AWS Kinesis and custom sources, and cleans them on the way.

### Interactive dashboards {.bi-bar-chart-line}

Build a dashboard by dragging from over 50 chart types. Charts update without reloading the page.

### Data connectors {.bi-plug}

Connects to PostgreSQL, MongoDB and Elasticsearch, and recognises the structure of the data by itself.

### Alerts {.bi-bell}

Set a limit on any chart and get a message when it is crossed.

## How it works

Every event goes through the same four steps:

| Step | What happens | Runs on |
|------|--------------|---------|
| Collect | Events arrive and are stored in order | Kafka |
| Clean | Fields are checked, renamed and completed | Flink |
| Combine | Totals are updated for each time window | Flink |
| Show | New totals are sent to open dashboards | Go, WebSocket |

Dashboards read the finished totals and never touch the source systems. That keeps them fast, however many people are looking.

## Results

- **10 billion** events processed every day
- **99.99%** uptime, with no data lost
- **< 1 ms** to process an event

## Technology

- **Backend:** Go microservices that communicate over gRPC
- **Stream processing:** Apache Flink
- **Storage:** TimescaleDB for time series, Redis for caching
- **Frontend:** React with D3.js
- **Infrastructure:** Kubernetes on AWS, scaling automatically
