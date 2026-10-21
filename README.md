# Sour Riot

A personalised news and discussion site for India, built for **sourriot.com**.

Members pick their languages, topics, keywords and muted words and get their own feed. They can switch between three views (Lite, Cards and Stream), vote, comment, flag and post. It also has a Riot Board, Fresh Voices, a topics explorer, a moderation desk and a Vedas reader.

## What's in this folder

| Folder | What it is | Where it runs |
| --- | --- | --- |
| `site/` | The website, as plain HTML, CSS and JavaScript with no build step | Cloudflare Pages |
| `worker/` | The news collector, which pulls RSS feeds every 10 minutes and can run AI moderation | Cloudflare Workers |
| `supabase/` | Database setup: `schema.sql` (tables and security rules) and `seed.sql` (topics and starter sources) | Supabase |

The site runs in **demo mode** with sample data until you add your Supabase keys, so you can preview it first. Open `site/index.html` through any local server, for example `cd site && python3 -m http.server 8000`, then sign in with any email and the code `123456`.

---

## Setup (about 45 minutes)

### 1. Create the database (Supabase, free)

1. Sign up at [supabase.com](https://supabase.com) and create a new project. Pick the **Mumbai (ap-south-1)** region and save the database password somewhere safe.
2. Open **SQL Editor → New query**. Paste all of `supabase/schema.sql` and click **Run**. Then do the same with `supabase/seed.sql`.
3. Go to **Authentication → URL Configuration**:
   - **Site URL:** `https://sourriot.com`
   - **Redirect URLs:** add `https://sourriot.com/**` and `https://*.pages.dev/**`
4. Go to **Authentication → Emails → Magic Link** and add the code to the template so people can type it in. For example:
   ```html
   <h2>Your Sour Riot sign-in code</h2>
   <p>Your code is <b>{{ .Token }}</b></p>
   <p>Or <a href="{{ .ConfirmationURL }}">tap here to sign in</a>.</p>
   ```
5. **Before launch:** Supabase's built-in email only sends a few emails an hour. Under **Authentication → Emails → SMTP Settings**, connect a mail service such as Resend, Brevo or Amazon SES so sign-in emails don't stall.
6. **Google sign-in (optional but recommended):** go to **Authentication → Sign In / Providers → Google** and follow Supabase's guide to create a Google OAuth client. In Google Cloud, use the callback URL that Supabase shows you.
7. Go to **Project Settings → API** and copy three values: the **Project URL**, the **anon public** key and the **service_role** key. Keep the service_role key secret.

### 2. Add your keys to the site

Open `site/config.js` and fill in the following:

```js
supabaseUrl: 'https://YOUR-PROJECT.supabase.co',
supabaseAnonKey: 'your anon public key',
```

Also fill in the grievance officer's name, email and address. Indian law requires this to be shown.

> The anon key is safe in public code because the database's security rules decide what it can do. **Never** put the service_role key in `site/`.

### 3. Put the code on GitHub

1. On GitHub, create a new repository, for example `sourriot`. It can be private.
2. Upload everything in this folder (`site/`, `worker/`, `supabase/`, `README.md`, `.gitignore`). You can use **Add file → Upload files** on github.com, or `git push` if you prefer.

### 4. Publish the website (Cloudflare Pages)

1. In Cloudflare, go to **Workers & Pages → Create → Pages → Connect to Git** and pick your `sourriot` repo.
2. Use these build settings:
   - **Framework preset:** None
   - **Build command:** leave empty
   - **Build output directory:** `site`
3. Click **Save and Deploy**. You get a `*.pages.dev` link. Open it and sign in to test.
4. **Point sourriot.com at it:** first open your *old* pickle site's Pages project and remove `sourriot.com` under **Custom domains**. Then, in the new project, go to **Custom domains → Set up a domain** and enter `sourriot.com` (add `www.sourriot.com` too if you use it). Your domain's DNS already lives in Cloudflare, so this takes a few minutes.

From now on, every change you push to GitHub goes live automatically.

### 5. Start the news collector (Cloudflare Worker)

1. Go to **Workers & Pages → Create → Workers → Import a repository** and pick the same repo.
2. Set **Root directory** (under advanced/build settings) to `worker`. The deploy command is `npx wrangler deploy`. Deploy it.
3. Open the Worker, then **Settings → Variables and Secrets**, and add these as **Secrets**:
   | Name | Value |
   | --- | --- |
   | `SUPABASE_URL` | your Project URL |
   | `SUPABASE_SERVICE_KEY` | your service_role key |
   | `RUN_SECRET` | any long random word, so you can trigger a run by hand |
   | `ANTHROPIC_API_KEY` | *(optional)* a Claude API key from console.anthropic.com, which turns on AI moderation |
4. Trigger the first run by opening `https://sourriot-collector.<your-subdomain>.workers.dev/run?key=YOUR_RUN_SECRET`. You'll see one line per source. After that it runs by itself every 10 minutes and works through 5 sources per run, so every feed refreshes about once an hour.

### 6. Make yourself the admin

1. Sign up on your site and pick a handle.
2. In Supabase **SQL Editor**, run:
   ```sql
   update public.profiles set role = 'admin', is_verified = true where handle = 'your_handle';
   ```
3. Reload the site. A **Moderation** tab appears, with the review queue, flags, sources, members, topic ideas and grievances.

---

## How it works

- **Labels everywhere:** every item shows its source type (Outlet, Blog, Reddit, Fact-check or Member post), Verified or Unverified, the post's label and its language.
- **Ranking:** a mix of votes, freshness and comments. My Feed boosts your topics (×3) and keywords (×4). Verified sources and members get a small 15% lift, and stories asking for a source drop a little.
- **Fair votes:** one vote per account. Accounts younger than a week count half, and anyone casting more than 120 votes an hour is stopped.
- **Posting gate:** a member's first 3 posts wait in the review queue. After that they publish straight away, and the AI check (if switched on) hides clear violations. Five open flags hide a member post until a moderator looks. News posts need a link, photo or video.
- **Video:** unlocks after 3 approved posts and a week on the site, or for verified members. Videos are capped at 90 seconds and 50 MB.
- **Comments:** one level of replies.
- **Old stories:** news items older than 30 days with no votes or comments are deleted automatically so the free database stays small.

## Adding content

- **News sources:** use **Moderation → Sources → Add a source** with any RSS feed. Feeds that fail 10 times in a row switch off, and you can switch them back on in the same table. The starter list in `seed.sql` is a best guess, so check the **Health** column after the first day.
- **Vedas:** edit `site/assets/vedas.js`. Copy an entry in `HYMNS` to add a hymn, and add commentary in `COMMENTARY`. Push to GitHub and it's live. The seed texts use Griffith's public-domain translations. **Check every verse against your chosen edition before launch.**
- **Topics:** members suggest them from the Topics page, and you approve them under **Moderation → Topic ideas**.

## Before you launch: checklist

- [ ] Fill in the `[PLACEHOLDERS]` in the Terms and Privacy pages (in `site/assets/app.js`, search for `LEGAL`) and have a lawyer review them.
- [ ] Fill in the grievance officer details in `config.js`. Check the Grievances tab daily, because India's IT Rules set short deadlines (reported as 3 hours for court or government orders and 2 hours for impersonation and nudity complaints since the 2026 amendment). Confirm the current timelines with your lawyer.
- [ ] Set up custom SMTP for sign-in emails.
- [ ] Check the Vedas texts.
- [ ] Check the source list's Health column after 24 hours.

## Free tier limits to know

- **Cloudflare Workers (free):** each run gets 10 ms of CPU time. If the Worker's logs show "exceeded CPU" errors, lower `BATCH` in `worker/wrangler.toml` to `3`, or move to the $5/month Workers plan.
- **Supabase (free):** 500 MB database and 1 GB file storage. Free projects pause after a week with no activity, but the collector touches it every 10 minutes, so it stays awake. Video uploads fill storage fastest, so watch it once members start posting.
- **AI moderation:** Claude Haiku 5.5 costs about $0.10 per million input tokens and $0.50 per million output tokens, so checking a post costs a tiny fraction of a rupee.

## Not built yet

These features appear on the Premium page as "coming soon": payments, alerts, digests, cross-language coverage comparison, study lists and earning Riot Credits. The `credits` column already exists for when you're ready.
