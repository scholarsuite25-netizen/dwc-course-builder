# DWC Course Builder

An internal tool for the Digital Wealth Creators team. It turns a course idea into a complete, teachable text course, following the workflow in the *DWC Course Builder* brief:

1. **Concepts**: enter an idea and get exactly three distinct course concepts. Pick one or ask for a revision. Nothing else is written until a concept is chosen.
2. **Brief**: the chosen concept becomes an editable brief (title, audience, measurable outcomes, prerequisites, format mix, capstone, assessment). The AI lists only the questions that matter.
3. **Blueprint**: sections and lessons, each with an outcome or objective, a format and a time estimate. Reorder, edit or remove lessons, or ask for changes. Lessons are written only after the blueprint is approved.
4. **Writing**: every lesson is written in full, one at a time, followed by section quizzes and assignments with rubrics and the capstone. Progress is saved after every item, so **Continue** resumes where it stopped.
5. **Done**: read and edit each lesson, mark it verified, and download the whole course as Word or Markdown.

The honesty rules from the brief are built in. Every lesson shows what it is (text lesson, or a video lesson whose video doesn't exist yet) and its status (draft, needs confirmation, verified by the team). Facts the AI couldn't verify are listed on the lesson under "Confirm before publishing".

Phase 2 (rendered video) and Phase 3 (publishing to digitalwealthcreators.org.ng) are described in the build plan and aren't part of this version.

## Stack

- Next.js 16 (App Router, server actions) and Tailwind CSS
- PostgreSQL with Prisma. Supabase, Neon or any Postgres works.
- Claude via the Anthropic TypeScript SDK (`claude-opus-5-5` by default), with structured outputs validated by Zod
- Email and password sign-in for team members (signed, HTTP-only session cookie)

## Run it locally

```bash
cp .env.example .env      # fill in DATABASE_URL, DIRECT_URL, SESSION_SECRET, ANTHROPIC_API_KEY
npm install
npm run db:migrate        # create the tables
npm run dev               # http://localhost:3000, then open /setup to create the first admin
```

Set `AI_MOCK=1` to try the whole flow with sample text and no API calls.

Admins add team members on the **Team** page.

## Deploy (Vercel + Supabase)

1. Create a Supabase project. Under **Connect**, copy the **Transaction pooler** string into `DATABASE_URL` and add `?pgbouncer=true&connection_limit=1` to it. Copy the **Session pooler** or direct string into `DIRECT_URL`.
2. Create the tables: run `npm run db:migrate` with those values, or run the SQL files in `prisma/migrations/` in order in Supabase's SQL editor. The second file turns on row level security, so Supabase's public Data API can't read the tables.
3. Import the repo into Vercel and set `DATABASE_URL`, `DIRECT_URL`, `SESSION_SECRET` (`openssl rand -hex 32`), `ANTHROPIC_API_KEY` and `AI_MOCK=0`.
4. Open the site and go to `/setup` to create the first admin account. That page closes once an account exists.

Writing a lesson can take one to two minutes, so the course page allows up to 300 seconds per request (`maxDuration`).

## Project layout

| Path | What it holds |
| --- | --- |
| `prisma/schema.prisma` | Data model: Course, Concept, Brief, Section, Lesson, Generation (an audit log of every AI call) |
| `src/lib/ai/prompts.ts` | Prompts adapted from the brief, one per step |
| `src/lib/ai/schemas.ts` | Zod schemas for each AI step's output |
| `src/lib/ai/client.ts` | The single function that calls Claude |
| `src/lib/course.ts` | Workflow logic: concepts, brief, blueprint, writing one item at a time |
| `src/app/actions.ts` | Server actions. Each one checks the user is signed in and the course is at the right stage. |
| `src/lib/export.ts` | Word and Markdown export |
