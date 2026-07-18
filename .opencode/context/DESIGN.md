<!-- SEED: re-run /impeccable document once there's code to capture the actual tokens and components. -->
---
name: Reinoldesjr Portfolio
description: Professional portfolio — 5-page developer-crafted site for small business clients
---

# Design System: Reinoldesjr Portfolio

## 1. Overview

**Creative North Star: "The Midnight Workshop"**

A dark-drenched developer portfolio that feels like stepping into a craft studio after hours — quiet, focused, and lit by the work itself. The surface is near-black, letting typography and interaction carry the weight. Color appears sparingly: a muted moss green as the brand signature, a warm amber accent for moments of energy. Motion is choreographed but restrained — scroll-triggered reveals that feel intentional, not theatrical. Every pixel says "this was built by someone who cares about the details."

This system explicitly rejects the noisy startup cliché: no crowded layouts, no excessive gradients, no visual shouting. It draws from the Vercel/Raycast school of dark, technical minimalism — but with its own botanical-warmth signature.

**Key Characteristics:**
- Dark-by-default, surface-is-the-color philosophy
- Single sans-serif family, clean and technical
- Choreographed motion with exponential ease-out curves
- Moss green + amber accent on an otherwise monochrome stage
- Spacious, generous rhythm — nothing crowded

## 2. Colors

A restrained three-color palette on a dark stage. The surface is near-black, the brand lives in the primary and accent.

### Primary

- **Moss** (`oklch(0.50 0.12 140)`): The brand signature. Used sparingly for selected headings, borders, decorative elements. Never more than 10% of any given screen. White text on Moss fills.

### Accent

- **Ember** (`oklch(0.60 0.14 75)`): A warm amber tone for CTAs, interactive highlights, badge fills, and moments that need energy. Complements Moss by bringing warmth to the cool-dark stage. White text on Ember fills.

### Neutral

- **Midnight** (`oklch(0.08 0 0)`): Body background. The canvas.
- **Shadow** (`oklch(0.13 0 0)`): Surface background for cards, panels, and section dividers.
- **Paper** (`oklch(0.93 0 0)`): Primary text color. Near-white for maximum readability.
- **Ash** (`oklch(0.55 0 0)`): Muted secondary text. Sufficient contrast for captions and metadata.
- **Smoke** (`oklch(0.22 0 0)`): Subtle borders and dividers. Visible but recessive.

### Named Rules

**The Dark Stage Rule.** The background is pure near-black. No tint, no gradient, no texture. The brand lives in the primary and accent, not the surface. Adding hidden warmth, a subtle gradient, or a tinted black is prohibited — it contradicts the clean technical ethos.

**The 10% Rule.** Moss (primary) is used on at most 10% of any given screen. Its rarity is the point. Deadmau5 green geometry is not the goal.

**The White Text on Color Fill Rule.** Any saturated element (Moss or Ember fill) gets white text. The Helmholtz-Kohlrausch effect makes these colors appear brighter than their luminance — dark text on them reads muddy. White text is non-negotiable.

## 3. Typography

**Body Font:** Inter (with system-ui, -apple-system, sans-serif fallback)

**Character:** Clean, technical, unapologetically sans-serif. Inter brings the neutrality of a UI workhorse with enough character for display use. No contrast pairings — one family across all roles, differentiated by weight and size.

### Hierarchy

- **Display** (Inter Bold 700, `clamp(2.5rem, 6vw, 5rem)`, line-height 1.05): Hero headings only. letter-spacing: -0.03em. text-wrap: balance.
- **Headline** (Inter SemiBold 600, `clamp(1.75rem, 4vw, 3rem)`, line-height 1.15): Section titles. letter-spacing: -0.02em. text-wrap: balance.
- **Title** (Inter Medium 500, `clamp(1.125rem, 2.5vw, 1.5rem)`, line-height 1.3): Card headings, subheadings.
- **Body** (Inter Regular 400, `clamp(0.9375rem, 1.5vw, 1.0625rem)`, line-height 1.6): Running text. Max line length 70ch.
- **Label** (Inter Medium 500, `0.8125rem`, line-height 1.4, letter-spacing 0.04em): Small text, captions, metadata, uppercase not required.

### Named Rules

**The One Family Rule.** Inter everywhere. No serif pairing, no mono voices, no decorative display font. Hierarchy comes from weight and size alone. This is a technical portfolio, not a magazine.

## 4. Elevation

Layered by tonal contrast, not shadows. Surfaces sit on Shadow (`oklch(0.13 0 0)`) against the Midnight (`oklch(0.08 0 0)`) canvas, creating depth through lightness difference rather than box-shadows. This keeps the interface clean, flat-by-intent, and true to the Vercel school of dark minimalism.

No drop shadows. No blurring. No glass.

A subtle glow (`box-shadow: 0 0 24px rgba(255, 255, 255, 0.03)`) may appear on interactive hover states — always imperceptible unless compared side-by-side.

### Named Rules

**The No-Shadow Rule.** Depth is achieved through tonal layering, not box-shadows. If an element needs to lift, it gets a lighter surface value — not a shadow.

## 5. Components

No components exist yet. They will be documented on the first scan-mode run after implementation.

## 6. Do's and Don'ts

### Do:

- **Do** use pure near-black (`oklch(0.08 0 0)`) as the body background. No tint, no warmth.
- **Do** use Moss sparingly — select headings, decorative borders, brand marks. ≤10% of any screen.
- **Do** use Ember for interactive elements and CTAs. It signals "you can act here."
- **Do** keep body line length to a max of 70ch.
- **Do** use `text-wrap: balance` on headings, `text-wrap: pretty` on body paragraphs.
- **Do** choreograph entrances — scroll-triggered reveals with exponential ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`).
- **Do** respect reduced motion: all animations degrade to crossfade or instant when `prefers-reduced-motion: reduce` is set.
- **Do** ensure body text hits ≥4.5:1 contrast, large text ≥3:1.
- **Do** use white text on any saturated Moss or Ember fill.

### Don't:

- **Don't** add gradient text, background-clip text, or glassmorphism — forbidden.
- **Don't** use side-stripe borders (border-left > 1px as a decorative accent).
- **Don't** apply numbered section markers (01, 02, 03) above headings.
- **Don't** use tiny uppercase "eyebrow" kickers above every section.
- **Don't** create identical card grids with icon + heading + text repeated endlessly.
- **Don't** crowd the layout — generous spacing is part of the premium feel.
- **Don't** include text that overflows its container on smaller viewports.
- **Don't** use bounce or elastic easings on any animation.
- **Don't** gate content visibility on class-triggered transitions — content must be visible by default and enhanced, not gated.
