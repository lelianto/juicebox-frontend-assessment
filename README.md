# Juicebox Technology Reality Check

A mobile-first implementation of the Juicebox frontend developer assessment. The experience introduces a technology reality check, explains it in three walkthrough slides, and collects a first name and email address before showing a personalized result.

## User flow

1. Select **Get a reality check** on the animated opening screen.
2. Swipe through the walkthrough, select a slide indicator, or use **Continue**. The last slide offers **Get started**.
3. Enter a first name and an email address. Both fields are required, and each step shows its own validation feedback.
4. The result greets the visitor by first name. **Continue** reveals a summary of both answers, and **Start over** clears the session.

**Back** preserves the form values while moving between steps. **Restart** or a page reload clears them. Answers live in browser memory for the current session.

## Run locally

Install Node.js **22.18.0 or newer** and npm. From the repository root, run:

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The default setup requires zero environment variables.

To check the production build locally, stop the development server or choose a different port for the preview:

```sh
npm run build
npm start
```

The app builds as a static Next.js route. A Next.js-compatible host can build it with `npm run build` using the checked-in lockfile.

## Validation and testing

| Command | What it checks |
| --- | --- |
| `npm test` | State transitions, validation, input normalization, retained drafts, and reset |
| `npm run lint` | ESLint and Next.js code quality rules |
| `npm run typecheck` | TypeScript without emitting files |
| `npm run test:e2e` | The experience in desktop Chromium and an iPhone-sized Chromium emulation |
| `npm run build` | Compilation and production prerendering |

Install Chromium for Playwright on first use:

```sh
npx playwright install chromium
npm run test:e2e
```

Playwright starts its own development server on port 3100 by default. If `npm run dev` is already running in this checkout, point Playwright at it:

```sh
JUICEBOX_TEST_URL=http://127.0.0.1:3000 npm run test:e2e
```

Development followed a red–green–refactor workflow. Reducer tests drove the screen transitions and form validation. Playwright covers navigation, swipe gestures, focus and error feedback, desktop and mobile layouts, Lottie asset reuse, reduced motion, and axe accessibility checks. Mobile browser tests use emulation.

## Architecture

| Path | Responsibility |
| --- | --- |
| [`app/layout.tsx`](app/layout.tsx) | Root document, metadata, viewport, and local font loading |
| [`app/page.tsx`](app/page.tsx) | Entry point for the prerendered application |
| [`app/flow.ts`](app/flow.ts) | Typed reducer, walkthrough copy, and validation |
| [`app/components/assessment.tsx`](app/components/assessment.tsx) | Screen rendering, navigation, and focus |
| [`app/components/tutorial.tsx`](app/components/tutorial.tsx) | Swiper carousel and accessible slide controls |
| [`app/components/field.tsx`](app/components/field.tsx) | Reusable field, inline errors, and submit control |
| [`app/components/motion.tsx`](app/components/motion.tsx) | Artwork, motion preferences, and animation loading |
| [`app/globals.css`](app/globals.css) | Design tokens, responsive layout, and shared styles |
| [`tests/`](tests) | Unit and browser test coverage |

The opening screen is prerendered with Next.js App Router. A client component owns the interactive session, and the pure reducer keeps transition and validation logic testable independently of the browser.

## Design and accessibility

- The mobile layout follows the provided Figma frames. Wider screens use a centered column. The device and browser supply the system bars and keyboard.
- The gradient illustration is recreated in CSS, with the supplied Lottie animation layered over it on the opening and result screens.
- The walkthrough has button and keyboard controls alongside touch gestures. Inputs have accessible labels, autocomplete hints, and inline errors linked to their fields. Focus follows screen changes.
- The experience respects `prefers-reduced-motion` by using static artwork and immediate transitions.

## Performance

- The walkthrough and Swiper are split from the opening bundle. Hovering over or focusing the opening button preloads the walkthrough.
- The supplied Söhne font is self-hosted as WOFF2 and preloaded through `next/font/local`.
- GSAP loads for the opening artwork. Lenis is used on scrollable pages with a fine pointer.
- Lottie uses the light canvas player. Opening and result animations share one download, and the decorative canvas uses a maximum device pixel ratio of 2.

In a local cold-load comparison of production builds in mobile Chromium emulation, compressed JavaScript referenced by the initial HTML fell from approximately **202 KB to 148 KB**. The resources loaded on the animated opening screen fell from approximately **352 KB to 319 KB**. These figures describe the tested local build.

## Assets

The Juicebox wordmark, Söhne font, and Lottie animation come from the assessment materials.
