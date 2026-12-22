# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Speech therapy landing page (English language) built with React, TypeScript, and Vite. Single-page application with smooth scroll navigation between sections.

## Development Commands

```bash
npm run dev      # Start dev server (port 8080)
npm run build    # Production build
npm run lint     # ESLint checks
npm run preview  # Preview production build
```

## Tech Stack

- **Framework:** React 18 + TypeScript + Vite (SWC)
- **Styling:** Tailwind CSS with CSS variables for design system
- **UI Components:** shadcn-ui (Radix UI) with CVA variants
- **Forms:** React Hook Form + Zod validation
- **State:** React Query for async state, useState for local
- **Routing:** React Router DOM (mainly for 404 handling)

## Architecture

```
src/
├── components/          # React components
│   ├── ui/             # shadcn-ui components (reusable primitives)
│   ├── Header.tsx      # Fixed nav with scroll effect
│   ├── Hero.tsx        # Hero section
│   ├── ProgramsSection.tsx
│   ├── ProgramCard.tsx # Reusable card component
│   ├── AboutProgram.tsx
│   ├── Results.tsx
│   ├── Testimonials.tsx
│   ├── Consultation.tsx # Modal form
│   └── Footer.tsx
├── pages/
│   ├── Index.tsx       # Main page (aggregates sections)
│   └── NotFound.tsx
├── hooks/              # Custom hooks (use-mobile, use-toast)
├── lib/utils.ts        # cn() utility for class merging
├── assets/             # Images (imported as modules)
└── index.css           # Design system (CSS variables)
```

## Key Patterns

- **Navigation:** Smooth scroll via section IDs (e.g., `id="programs"`)
- **Design System:** Colors and gradients defined as CSS variables in `index.css`
- **Path Alias:** `@/` maps to `src/`
- **Component Variants:** CVA (Class Variance Authority) for shadcn-ui components

## Configuration

- **tailwind.config.ts:** Custom colors (HSL), gradients, shadows, dark mode (class-based)
- **components.json:** shadcn-ui settings, base color: slate
- **TypeScript:** Loose checking enabled (noImplicitAny: false)

## Notes

- Lovable-generated project with IDE sync
- No test framework configured
- Form submission logs to console (no backend)
