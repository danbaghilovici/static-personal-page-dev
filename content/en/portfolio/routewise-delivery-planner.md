---
# Mock content: everything in this file is made up.
title: RouteWise Delivery Planner
slug: routewise-delivery-planner
description: Route planning for small delivery companies that turns a list of addresses into efficient routes for every driver.
date: 2025-06-20
media: https://media.giphy.com/media/6AFldi5xJQYIo/giphy.gif
tags: [Logistics, Python, Vue, PostGIS]
keywords: [logistics, python, vue, postgis, optimization]
projectLinks:
  projectSectionSideMenuHeaderLinksTr:
    projectSectionLinkMainPageLinkTr: https://example.com/routewise
draft: true
---

## Overview

RouteWise plans the day for delivery companies with 5 to 50 vehicles. A dispatcher uploads the orders in the morning, and every driver gets a route that respects opening hours, vehicle size and working time.

## The challenge

Companies of this size often plan on paper. It takes an experienced person an hour or more every morning, and one cancelled order can undo the whole plan.

Large planning systems exist, but they take months to set up and cost more than they save.

## Features

### Import orders {.bi-upload}

From a spreadsheet or directly from an online shop.

### Plan on a map {.bi-map}

300 stops in under 20 seconds. Drag a stop to give it to another driver.

### New routes during the day {.bi-signpost-split}

When a driver is late or an order is cancelled, the remaining stops are planned again.

### Arrival times {.bi-clock-history}

Customers get a text message with the time of their delivery.

## How it works

Finding the perfect route would take far too long. RouteWise starts with a good plan and improves it until the time is up:

```python
def improve(plan: Plan, seconds: float) -> Plan:
    best = plan
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        candidate = repair(remove_stops(best, share=0.15))
        if candidate.cost < best.cost:
            best = candidate
    return best
```

| Stops | Planned by hand | RouteWise | Distance saved |
|------:|----------------:|----------:|---------------:|
| 50 | 25 min | 3 s | 9% |
| 150 | 70 min | 9 s | 14% |
| 300 | 2.5 h | 18 s | 19% |

## Results

- **17%** fewer kilometres on average
- **5 min** of planning a day, down from one hour
- **1/3** fewer late deliveries

## Technology

- **Backend:** Python with FastAPI, and OR-Tools for the first plan
- **Database:** PostgreSQL with PostGIS
- **Maps:** OpenStreetMap with a self-hosted routing server
- **Frontend:** Vue with MapLibre
