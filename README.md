# Call Log

Private coaching app for finished sales calls.

## First sign-in

1. Open the published app and sign in with Grok Bot.
2. The coach seat opens only for the Grok account that published the app. If it is already claimed, that claim stays.
3. Add salespeople from **People**, including the email they use to sign in. Give them access to the app only when you are ready.
4. A salesperson who signs in with that email lands on their coaching home: the pinned list, an Upload a call button, released SPIN scores, and released improvements. Anyone else sees only **Ask your coach to add you.**

## Local development

```bash
npm install
npm run dev
```

The local database lives in `.pglite/`. The published app uses Postgres.

## Assistant API

The bearer token lives only in the server environment variable `CALL_LOG_PERSONAL_TOKEN`. While that name is unset, the app still reads `CALL_LOG_BOT_TOKEN` and then `CALL_LOG_API_TOKEN`. If none is set, the assistant API refuses every request. The token is not stored in this repository. After sign-in, the coach can read it on Settings.

Use `Authorization: Bearer <token>`.

- `GET /api/v1/uploads?since=TIMESTAMP`
- `GET /api/v1/uploads/:id`

Each upload includes `nextStep` when the outcome is Next step, and `neitherReason` plus `neitherDetail` when the outcome is Neither.
- `GET /api/v1/uploads/:id/file`
- `POST /api/v1/uploads/:id/score`

The score route still accepts `{score, feedback}`. It also accepts structured SPIN scores on a 1-10 scale and an optional `summary`:

```json
{
  "scores": {
    "situation": 7,
    "problem": 6,
    "implication": 5,
    "need_payoff": 8,
    "listen": 7,
    "adapt": 6,
    "overall": 7
  },
  "feedback": "Ask one more implication question before the demo.",
  "improvements": ["On this call you said X; instead say Y"],
  "summary": "The prospect named the current process and the cost of waiting. The rep asked one implication question before the demo."
}
```

A salesperson can also tap **Talk it through** and record a voice note. Those uploads are stored like an audio file and marked `voice note`.

The coach can open each salesperson at `/coach/people/:id`. A salesperson opens `/me` for the pinned list, released scores, and released improvements. `/me/coaching` redirects there. Add to Home Screen uses the Call Log icon and opens that same home page.

Feedback stays hidden from a salesperson until the coach clicks **Approve & release**.
