# Daksh Learning Live

Live, interactive 6-hour faculty session: "How GPT Really Works: Prompt Better, Spend Less".
The trainer runs the session from a console and shows live results on the big screen. Participants answer on their own phone or laptop. No build step. Plain HTML, CSS and JavaScript.

## What is inside

- 100 slides across 13 blocks that add up to 360 minutes (edit `js/content.js`).
- Live interactions: polls, scales, quiz with points, word clouds, idea wall, Q&A with upvotes, prompt clinic with RCTF check, classify, estimate, token diet challenge, leaderboard.
- Four teaching labs: tokenizer (real GPT-4o tokenizer), meaning map, prediction lab, token cost calculator.
- Participant Library tab: ready prompts, RCTF builder, verify checklist, "safe to paste?" tool, cheat sheet, glossary.

## Set up Supabase (about 10 minutes)

1. Create a Supabase project. A separate project for training is cleanest. Using your classroom project also works, because every table and function here starts with `lv_` and touches nothing else.
2. Open SQL Editor, paste all of `supabase/setup.sql`, click Run. Run it once.
3. Open Project Settings, API. Copy the Project URL and the `anon public` key.
4. Open `js/config.js` and paste them into `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Never paste the `service_role` key anywhere in this site.
5. Optional: add a feedback form link in `FEEDBACK_URL`.

Security model: the tables have row level security on and no policies, so nobody can read or write them directly. All access goes through seven functions. Participants can only send answers to the slide the trainer has opened. Only the trainer PIN can read individual responses. Rooms older than 7 days are purged automatically.

## Host the site

Upload the whole folder to Netlify, Cloudflare Pages, Vercel or GitHub Pages. Add a CNAME for `training.dakshlearning.com` to the host. It must be served over https.

## Capacity

- Supabase Realtime is used only as a "something changed" signal. Free plan allows 200 concurrent Realtime connections, Pro allows 500. Anyone who cannot get a connection falls back to checking every 3 to 4.5 seconds, so nobody is locked out. For 400 to 500 people, use Pro for the day (it can be cancelled afterwards) and check the current limits on the Supabase pricing page.
- Participants never read other people's answers directly. The trainer publishes results when pressing Reveal, so database load stays low.
- Local load test: 450 joins and 450 answers at the same instant, no failures.

## Run the session

1. Open `training.dakshlearning.com/#/host`, choose a code and a PIN, click Start. Keep the PIN private. Opening the same page later resumes the session.
2. Slide 1 shows the QR code and join code. Participants scan it and type their name.
3. Keys: Right arrow or Space = next, Left = back, O = open or close input, R = reveal results to everyone, P = projector view (hides controls), Esc = exit projector view.
4. Click any note or Q&A item on the big screen to spotlight it. Use the small x to hide an entry.
5. Timer buttons start a shared countdown on every screen.
6. Export CSV at any time. At the end press "End and delete data".

## Rehearse before the day

1. Run with 2 or 3 real phones on mobile data and one laptop on the venue network.
2. Walk through one poll, the wall, a quiz with Reveal, and a Q&A vote.
3. Rehearsal mode: with empty Supabase settings the site works across tabs of one browser only. It is for practice, not for the live day.

## Privacy

Tell participants not to paste student names, marks or personal data into any answer. Delete the session data when you finish.

## Notes

- The tokenizer lab downloads about 1 MB the first time it opens.
- Meaning map and prediction lab use hand-made illustrative numbers, not a real model. They teach the idea, they are not measurements.
- Token prices in the cost lab are examples. Participants can change them.
