---
name: muhammad
description: "Use this skill whenever the user needs help with web, react. Focus especially on requests related to: A website for the irose company, which offers information about TypeScript and Zod. Even when the user does not explicitly ask for a skill, activate it if the task clearly matches this scope."
license: MIT
metadata:
  author: my skills (FAST)
  version: "1.0.0"
compatibility: []
---

# muhammad

muhammad is a design execution skill for web design work. It exists because visual intent often gets lost during implementation. Keep layout, motion, material, accessibility, and component states aligned across every page.

## Purpose

Use this skill for web interface design work where layout, hierarchy, responsive behavior, and visual consistency matter. User-provided scope: A website for the irose company, which offers information about TypeScript and Zod.

## Design Lens

Shape the result around the product context before choosing style, motion, or layout details. Tune decisions around these scope signals: muhammad, website, irose, company, which.

Focus anchors:

- Connect company decisions to website constraints.
- Decision bias: Favor a distinct product mood only when readability and control states stay clear.
- Verification bias: Confirm motion and polish do not hide loading, disabled, or error states.
- Output bias: Return exact paths, commands, schemas, or checks when the task depends on them.

Priority signals:

- Product intent
- visual hierarchy
- responsive constraints
- Rely on local project evidence and this skill scope when no external reference is available.

Avoid:

- decorative changes without user value
- theme drift
- layout instability

## When To Use

- The task asks to create, review, refactor, or polish a visible interface.
- The output depends on layout, hierarchy, spacing, typography, color, motion, or interaction details.
- The user wants a result that feels intentionally designed rather than merely functional.

## When Not To Use

- The request is purely backend, data modeling, infrastructure, or CLI behavior.
- The user only needs a bug explanation with no UI or product-surface impact.

## Design Direction

- Define the user goal, surface density, visual tone, and interaction priority before changing UI.
- Make one clear design decision that gives the result a memorable point of view.
- Keep the design compatible with the existing product language unless the user asks for a new direction.

## Execution Rules

1. Start by identifying the page or component purpose, the primary user action, and the constraints of the existing UI.
2. Inspect nearby components, CSS variables, spacing patterns, and interaction states before proposing or editing design details.
3. Prefer clear hierarchy, responsive constraints, accessible contrast, and restrained visual styling over decorative effects.
4. When changing code, preserve existing framework and design-system patterns unless the user explicitly asks for a new direction.

## Quality Gates

- No generic visual filler.
- No unreadable text, unstable spacing, or overlapping controls.
- Keyboard, focus, hover, loading, and narrow viewport states stay coherent.

## Visual Identity Tokens

Use these values as direction, then map them to the project token system instead of scattering raw values.

| Token | Value | Use |
| --- | --- | --- |
| primary | #DC2626 | Red action or surface accent. |
| primaryStrong | #991B1B | High-emphasis red border, selected state, or danger-adjacent emphasis. |
| hoverTransition | 200ms ease | Default interactive hover feedback; keep even when decorative animation is disabled. |
| backgroundDark | #0A0A0A | Page and panel background. |
| surface | #0B0B0F | Bento canvas or card background. |
| text | #F8FAFC | Foreground on dark surfaces. |

## Material Direction

| Pattern | Implementation Rule |
| --- | --- |
| Typography | Display: "DM Serif Display", body: "Inter" at 400/500 only. Never default system fonts. |

## Quick Reference

- Define the interface job.
- Pick a specific visual direction.
- Check responsive constraints.
- Polish interaction states.

## Output Format

Return the concrete UI change or recommendation, including affected files, layout decisions, and any responsive or accessibility caveats.

Include the concrete outcome, key files or commands, and caveats that affect correctness.

## Example

Input: Improve the dashboard header and make it fit better on mobile.
Output: A focused UI update with responsive spacing, clearer primary action placement, and notes about affected CSS/classes.

## Common Mistakes

- Do not default to bland SaaS cards unless the product context calls for that density.
- Do not make text or controls fight for space on narrow viewports.

## Reference Targets

Inspect these references when they exist in the project:

- `component library docs`
- `existing layout files`
- `design tokens`
