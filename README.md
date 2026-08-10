# CESWE Mastery

AI reviewer and diagnostic application for the Career Executive Service Written Examination (CESWE).

Developer-Curator: **Leandro C. Lucero**

## Stack

- Next.js 14 (App Router), TypeScript, Tailwind CSS
- Supabase (authentication, Postgres, row level security)
- Vercel AI SDK (`ai` + `@ai-sdk/openai`) for essay and case-analysis grading
- TipTap rich text editor, Recharts, Framer Motion, Lucide, Zustand, `@react-pdf/renderer`

## What is implemented

- Five global gradient themes with navbar switcher and persisted selection
- Google OAuth and email/password sign-in, with role-based routing (`leandroclucero@gmail.com` is provisioned as admin by the database trigger)
- Practice and mock exam engine with a Web Worker exam timer and per-option rationales
- Psychometric report: pass/fail against a configurable benchmark, sub-domain chart, cognitive efficiency, decision-making profile, targeted study plan, printable PDF
- Essay and case-analysis studio graded against the weighted five-criterion rubric
- Admin console: user time allocation, question CRUD, CSV/JSON bulk upload, analytics, AI rubric tuner, essay prompts, system logs

The question bank ships empty on purpose. All items, rationales and legal citations must be supplied by the
administrator through the question manager or bulk upload; the application never generates examination content.

## Setup

```bash
nvm use            # Node 22 (see .nvmrc)
npm install
cp .env.example .env.local   # fill in the values below
npm run dev
```

Required environment variables:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only service role key |
| `OPENAI_API_KEY` | Server-only key used for AI essay grading |
| `NEXT_PUBLIC_SITE_URL` | Base URL used for OAuth redirects |

Without Supabase variables the app renders a configuration notice instead of any placeholder content.
Without `OPENAI_API_KEY` the essay grading endpoint returns an explicit 503 rather than a fabricated score.

## Database

Apply the migrations in `supabase/migrations` in order, via the Supabase SQL editor or the Supabase CLI:

1. `0001_init.sql` — tables, RLS policies, admin helper, new-user trigger, rubric defaults
2. `0002_domains.sql` — CESWE sub-domain taxonomy

In the Supabase dashboard, enable the Google provider and add `<site-url>/auth/callback` as a redirect URL.

## Bulk question upload format

CSV header:

```
domainCode,stem,difficulty,legalCitations,tags,referenceModule,correctRationale,correctLabel,optionA,rationaleA,optionB,rationaleB,optionC,rationaleC,optionD,rationaleD
```

`legalCitations` and `tags` are semicolon separated. JSON uploads take an array of objects with the same
field names plus an `options` array of `{ label, content, isCorrect, rationale }`.

## Checks

```bash
npm run lint
npm run typecheck
npm run build
```
