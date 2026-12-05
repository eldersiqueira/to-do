---
name: "Elder To-Do — Design System"
description: "Minimalist, high-contrast personal productivity design system built on Golden, Ultramarine Blue, Bright Gray, and Chinese Black."
---

## Overview

Elder To-Do is a personal, browser-based task management application designed to feel calm, focused, and effortlessly organized. The aesthetic is **Minimalist & Modern**: generous breathing room, crisp typographic hierarchy, subtle elevation, and restrained use of color so daily tasks remain the undisputed focal point.

- **Audience:** Individual users seeking a distraction-free, zero-friction daily task organizer.
- **Personality:** Crisp, reliable, focused, and encouraging—never cluttered or loud.

## Colors

The visual identity supports two distinct themes:

- **Light Mode (Default):** Centers on four signature colors—**Golden (`#F9D601`)** for primary CTAs and highlights, **Ultramarine Blue (`#3670FF`)** for brand accents and interactive focus, **Bright Gray (`#EFEFEF`)** for the page canvas, and **Chinese Black (`#171717`)** for crisp typography.
- **Dark Mode:** Shifts to deep neutral surfaces (`#141414` canvas, `#1C1B1B` cards) paired with warm **Orange (`#FF6B1A` / `#FF8C58`)** tones for primary CTAs, interactive icons, and status accents.

```yaml
colors:
  golden: "#F9D601"
  on-golden: "#171717"
  golden-hover: "#E5C500"
  golden-tint: "#FFF1BD"
  ultramarine-blue: "#3670FF"
  ultramarine-tint: "#EFF0FF"
  ultramarine-text: "#003DAA"
  bright-gray: "#EFEFEF"
  on-bright-gray: "#171717"
  chinese-black: "#171717"
  on-chinese-black: "#FFFFFF"
  surface: "#FFFFFF"
  on-surface: "#171717"
  surface-subtle: "#FCFCFC"
  on-surface-muted: "#454747"
  outline: "#C6C6C7"
  outline-subtle: "#E2E2E2"
  active-green: "#16A34A"
  active-green-tint: "#DCFCE7"
  on-active-green-tint: "#003914"
  danger: "#BA1A1A"
  danger-tint: "#FFEDEA"
  dark:
    canvas: "#141414"
    surface: "#1C1B1B"
    surface-subtle: "#262525"
    on-surface: "#F3F0EF"
    on-surface-muted: "#ADABAA"
    outline: "#474746"
    outline-subtle: "#313030"
    orange: "#FF6B1A"
    on-orange: "#171717"
    orange-hover: "#F4630F"
    orange-accent: "#FF8C58"
    orange-tint: "#360F00"
    on-orange-tint: "#FFDBCD"
    danger: "#FF897D"
    danger-tint: "#410002"
```

## Typography

A clean geometric-sans and neo-grotesque pairing balances expressive clarity in headings with effortless scanability in task lists. **Wix Madefor Display** anchors the Hero title and section headers, **Instrument Sans** handles all task items, inputs, and metadata, and **Spline Sans Mono** formats task counters and timestamps.

```yaml
typography:
  display-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Wix Madefor Display"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.25px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a centered single-column productivity layout (`max-w-3xl` / `768px`) over the Bright Gray (`#EFEFEF`) canvas, keeping focus tight and line lengths comfortable. A strict `4px`/`8px` spatial rhythm governs all internal padding and vertical stacking:

- **Header:** Compact full-width or container-aligned top bar with generous horizontal padding and clear separation from the Hero.
- **Hero & Composer:** Generous vertical breathing room above and below the task creation card.
- **Task List:** Uniform `12px`–`16px` gaps between task cards; `16px`–`20px` internal card padding.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
```

## Elevation & Depth

Hierarchy relies on tonal contrast between the Bright Gray (`#EFEFEF`) page background and crisp white (`#FFFFFF`) surface cards, reinforced by hairline `1px` borders (`#E2E2E2`) and whisper-soft ambient shadows (`0 2px 8px rgba(23, 23, 23, 0.04)`). Avoid heavy drop shadows, neon glows, or multi-level nested containers.

## Shapes

Corners are gently rounded to feel approachable yet structured. Interactive controls (buttons, inputs, task cards) share a cohesive `12px` (`md`) radius, while pills and status indicators use `full` (`9999px`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and immediate. Interactive controls respond within `120ms` on hover and focus. Task completion toggles and list item transitions use smooth opacity and subtle transform easing without layout-thrashing animations. Honor `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  item-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Language:** Brazilian Portuguese (`pt-BR`), warm, direct, and encouraging.
- **Tone:** Personal productivity companion—concise, clear, and action-oriented.
- **Capitalisation:** Sentence case for UI labels, placeholders, and task items.
- **Empty State:** Friendly, motivating message inviting the user to add their first task without clutter.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
