# ⏰ Pareshaan

**A beautiful, installable PWA for daily tasks, alarms & reminders.**

Offline-ready · Dark/Light mode · Push notifications · Vibration & audio alerts · Works on mobile and desktop.

![Version](https://img.shields.io/badge/version-9.0.0-7c3aed?style=flat-square)
![License](https://img.shields.io/badge/license-Boost%201.0-blue?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-installable-success?style=flat-square)

---

## ✨ Features

**Tasks**
- ✅ Priorities, categories, due dates, tags, and a link/note field per task
- ☑️ Subtasks / checklists inside any task
- 🔁 Recurring tasks (daily, weekly, weekdays) — the next occurrence is created automatically when you complete one
- ↕️ Drag & drop to manually reorder tasks
- ☑️ Bulk select — complete or delete multiple tasks at once
- 🔍 Search (title, description, tags) and multiple sort modes
- ↩️ Undo delete from the toast

**Calendar & Insights**
- 📅 Month and week calendar views with dots for tasks / alarms / reminders
- 🗓️ Day agenda showing everything scheduled, sorted by time
- 🔥 Completion streaks, a 7-day activity chart, and a category breakdown

**Alarms & Reminders**
- ⏰ Repeatable alarms with custom labels, days, and vibration
- 🏷️ Group alarms (e.g. "Work days", "Weekend") and toggle a whole group at once
- 🎵 Upload your own custom alarm sound (under 400 KB)
- 😴 Configurable snooze duration
- 🔔 One-off, daily, weekly, or weekday reminders
- 📍 Optional location-based reminders — **foreground-only**: they check while
  Pareshaan is open in your browser. Browsers don't yet support true background
  geofencing for web apps, so this isn't a substitute for a native app if you need
  alerts while Pareshaan is fully closed.

**App-level**
- 🌐 English / Hindi language toggle
- 🎨 Five accent color themes, plus dark/light mode
- 🔒 Optional 4-digit PIN lock on app open
- 📱 Installable PWA, works offline
- 💾 All data stays local in your browser — no account, no server
- 📤 Export / import a JSON backup any time (also nudged weekly)
- ⬆️ In-app update notification when a new version is deployed, with a one-tap reload
- ⌨️ Keyboard shortcuts: `N` new task, `A` new alarm, `R` new reminder, `/` search, `Esc` close

## 🚫 Not included (and why)

- **Cloud sync / login** — would require a backend and account system, which breaks
  the fully-offline, no-signup design. Use Export/Import Backup to move data between
  devices instead.
- **Home-screen widgets** — not supported by installable web apps (PWAs) on Android
  or iOS today.
- **True background location reminders** — browsers restrict geofencing to when the
  page is open; see the note above.
- **Browser extension / Siri & Google Assistant shortcuts** — a browser extension is a
  separate project (its own manifest, codebase, and store listing) and isn't bundled
  here. True Siri/Assistant integration needs a native app; the closest PWA equivalent
  (home-screen long-press quick actions) already works via `manifest.json` shortcuts.

## 🚀 Live Demo

Once deployed to GitHub Pages, your app will be live at:

```
https://<your-username>.github.io/<repo-name>/
```

## 🛠️ Getting Started

Pareshaan is a static, dependency-free PWA — no build step required.

### Run locally

```bash
git clone https://github.com/<your-username>/Pareshaan.git
cd Pareshaan
npx serve .
# or
python3 -m http.server 8080
```

Then open `http://localhost:8080` (or the port your server prints) in your browser.

> Opening `index.html` directly via `file://` will work for the UI, but service worker
> features (offline mode, notifications) require serving over `http://` or `https://`.

### Deploy to GitHub Pages

This repo ships with a ready-to-use GitHub Actions workflow at
`.github/workflows/deploy.yml`. To go live:

1. Push this repository to GitHub.
2. In your repo, go to **Settings → Pages → Build and deployment → Source**, and select **GitHub Actions**.
3. Push to `main` (or run the workflow manually from the **Actions** tab).
4. Your site will be published automatically at `https://<your-username>.github.io/<repo-name>/`.

No extra configuration needed — the workflow uploads the repository root as-is.

## 📂 Project Structure

```
Pareshaan/
├── index.html          # App markup (7 tabs: Tasks, Alarms, Reminders, Calendar, Insights, Settings, About)
├── style.css            # Theming & layout
├── app.js                # App logic (state, UI, alarms, notifications, calendar, insights, settings)
├── sw.js                  # Service worker (offline cache, push, updates)
├── manifest.json           # PWA manifest
├── icons/                    # App icons (various sizes)
└── .github/workflows/deploy.yml  # GitHub Pages deployment
```

## 🔒 Data & Privacy

Pareshaan stores everything locally in your browser (`localStorage`) — nothing is sent
to a server, including custom alarm sounds and location coordinates for location
reminders. Use **Export Backup** on the About tab to save a JSON copy of your data,
and **Import Backup** to restore it on another device or browser. If you enable the
PIN lock, note it's a local deterrent (stored on-device), not encryption.

## 🧩 Tech Stack

Plain HTML, CSS, and vanilla JavaScript — no frameworks, no build tools, no dependencies.
Uses native Web APIs: Service Worker, Notifications, Vibration, Web Audio, Geolocation,
IndexedDB (file attachments), Web Speech API (voice input), and DeviceMotion (shake-to-dismiss).
The optional "Export Insights as Image" feature loads html2canvas from a CDN, and the daily
motivational quote tries a public quotes API — both need an internet connection to fetch
fresh content and fall back gracefully (a bundled quote list) when offline; everything else
works fully offline.

## 🗺️ What's New in v9.0.0

- Fixed the background-music feature: the YouTube ID parser now handles real-world
  share links reliably (mobile share links, `youtu.be`, `/shorts/`, extra tracking
  params), and failures (blocked network, embedding disabled, offline) now show a
  clear message instead of silently doing nothing.
- The music player is now a proper mini player: thumbnail, a playlist queue (add
  several links, click any to jump to it), previous/next, a seekable progress bar,
  and a volume slider — expandable/collapsible, and keeps playing while you use the
  rest of the app.
- Notes can now be edited (not just deleted and retyped), pinned to the top,
  searched, and sorted, with a live word/character counter.
- Fixed a small visual glitch where the note action buttons could overlap the first
  line of note text.

## 🗺️ What's New in v8.0.0

- **Local Signup & Login**: a multi-step signup collects your name, username, email,
  mobile, DOB, address, a password (with a security question for recovery), and your
  4-digit app-lock PIN — all in one flow, ending with a human-verification step.
  Everything is stored only on this device (hashed with SHA-256 via the Web Crypto
  API); there is no real server, so "forgot password" works through your security
  question, not email. A "Log Out" option in Settings brings back the full login
  screen next time.
- Hardened the website-vs-installed-app detection so in-app browsers/webviews
  (WhatsApp, Instagram, Android System WebView, etc.) reliably see the landing page.
- Animated, blurred floating shapes on the signup/login/landing pages and a subtle
  version in the app header — works in both dark and light themes.
- More sound feedback: a light click on buttons/tabs and a distinct tone for toggles.
- Notes got a lot richer: a formatting toolbar (bold, italic, strikethrough, code,
  headings, quotes, lists, checklists), voice input, and an optional YouTube link
  that plays as background music in a small persistent player while you keep using
  the app.

## 🗺️ What's New in v7.0.0

- **Website vs. installed app**: opening the URL in a regular browser tab now shows a
  proper landing page (hero, features, install button) instead of the task-manager UI.
  The full app only appears once it's installed to your home screen/desktop — or if you
  tap "Continue in browser" on the landing page.
- Fixed a desktop layout bug where the clock and quote cards were squeezed into the
  sidebar's width and overflowing. The dashboard (clock, quote, stats) now sits in its
  own full-width row above the sidebar, sized correctly at every breakpoint.
- Added a genuine tablet layout (640–1023px) distinct from both the phone and desktop
  designs, plus a roomier cap for very large/4K displays.

## 🗺️ What's New in v6.0.0

- Fixed a desktop bug where dragging text/cards with a mouse caused native browser
  drag-ghosting and text selection to fire unintentionally — reorder now only
  activates from the small drag-handle, and the app disables stray text selection
  and drag behavior everywhere else (inputs, notes, and quotes remain selectable)
- Real desktop layout: sidebar navigation, a cinematic blurred background, and a
  multi-column view for tasks/badges/notes on larger screens — no longer just a
  stretched mobile view
- First-time PIN setup now includes a one-time human-verification step (a random
  math problem, regenerated on request) followed by a short one-time guidelines
  checklist, before you enter and confirm your PIN

## 🗺️ What's New in v5.0.0

- Custom app icon/logo (clock + checkmark) generated for every required size, replacing the emoji placeholder
- First-launch name setup, PIN confirmation step, and an animated "Hello, {name}" greeting every time the app opens
- Daily motivational quote card (fetched from a free quotes API with an offline-safe local fallback list, capped to a short length)
- Quick Notes — a lightweight sticky-notes panel for jotting things down outside the task list
- More Settings: editable name, master sound on/off, replay tutorial, storage usage info
- Compact developer credit badge on the About tab
- Better responsive layout — centers nicely on tablets/desktops instead of stretching edge-to-edge

## 🗺️ What's New in v4.0.0

- Swipe right to complete, swipe left to delete (mobile)
- Task templates, dependencies, and a per-task Pomodoro/time tracker
- Real file attachments (photos, PDFs) stored locally via IndexedDB
- Recurring tasks can now end after a date or a number of occurrences
- Alarm dismiss challenges (math problem or shake-to-dismiss) and a snooze limit
- Gradual alarm volume increase
- Activity heatmap, week-over-week comparison, and an Insights image export
- Achievements/badges and daily & weekly goals
- Google Calendar (.ics) import/export
- Font size control and a high-contrast accessibility mode
- First-run onboarding walkthrough
- Notification history log
- Voice input for adding tasks (where supported by the browser)

## 🗺️ What's New in v3.0.0

- Subtasks/checklists, tags, links, and recurring tasks
- Drag-and-drop manual task reordering
- Bulk select with complete/delete actions
- Calendar tab with month/week views and a day agenda
- Insights tab: streaks, weekly activity chart, category breakdown
- Alarm groups and custom uploaded alarm sounds
- Configurable snooze duration
- Foreground location-based reminders
- English/Hindi language toggle
- Five accent color themes
- Optional PIN app lock
- Weekly backup reminder nudge
- Keyboard shortcuts

## 🤝 Contributing

Issues and pull requests are welcome! If you spot a bug or have an idea for a feature,
feel free to open an issue.

## 📄 License

Licensed under the [Boost Software License 1.0](LICENSE).

## ❤️ Credits

Made with love by **[Manish Rajdoot](https://github.com/manishrajdoot)**.
