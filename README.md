# 2027 Digital Planner

React + Vite + React Router + Firebase (modular SDK). Auth, Firestore, Storage.

## Before you start
- Install Node.js 22.12 or newer.
- **Photos need the Blaze plan.** Cloud Storage does not work on the free Spark plan. Blaze needs a billing card.
- No-cost Storage usage applies to buckets in us-central1, us-east1 and us-west1.
- Set a budget alert in Google Cloud Billing. An alert warns you. It does not stop charges.
- Everything except photos works without Storage.
- Source: https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024

## Firebase setup
Menu names in the console can change a little.

1. Open https://console.firebase.google.com and create a project.
2. Add a **Web app**. Keep the config values.
3. **Authentication** > Sign-in method. Enable **Google** and **Email/Password**.
4. **Firestore Database** > Create database. Choose production mode.
5. Firestore > **Rules**. Paste `firestore.rules`. Publish.
6. **Storage** > Get started. Upgrade to Blaze when asked.
7. Storage > **Rules**. Paste `storage.rules`. Publish.
8. Copy `.env.example` to `.env`. Fill in the six values from step 2.

## Run
    npm install
    npm run dev

Open the link shown in the terminal. Restart after you change `.env`.

## Deploy (Firebase Hosting)
    npm install -g firebase-tools
    firebase login
    firebase use --add
    npm run build
    firebase deploy

This also deploys both rules files.
`.env` values are built into the site. This is normal for Firebase web keys. The rules protect your data.
If you host on another domain, add it in Authentication > Settings > Authorized domains.

## Install on your phone (PWA)
Open the deployed site in Chrome (Android) or Safari (iPhone), then use "Install app" / "Add to Home Screen".
The index page also shows an **install app** button where the browser allows it.
PWA files only work on the deployed site (or `npm run build && npm run preview`), not on `npm run dev`.

## Latest changes (v4)
- **Habits:** the summary box is gone. Each habit row ends with **done** (days ticked) and **streak** (longest run of days in a row). A full month now shows 100% in the year review.
- Habits carry forward to every following month. Removing a habit in a month removes it from that month onwards, earlier months keep it. The list is stored in `meta/habits`.
- **Finance:** tables keep a fixed size and scroll inside themselves when you add more rows. Bills have the same categories as expenses (transport, food...). Spending and budget limits count bills + expenses. New **debts** table: who you owe (I owe) and who owes you (owed to me), with a to give / to take total. Debts are saved in `meta/debts` and show on every month.
- **Year in review** and **money summary** scroll inside the planner page, not the website.

## Changes in the update before

- **Cover and opening.** Your vision board is the cover (`public/vision-board.jpg`, replace the file to change it). Tap it and it swings open like a book onto the first page. The first page now fills the whole screen.
- **No page scrolling on computers.** Every page is sized to fit the window. Big pages shrink a little, never below half size. Phones (under 900 px wide) still scroll until their own layout is designed.
- **Reflections and brain dump** are now tables. Click a cell and type in that cell. Use "add row" for more. Notes from the old free-text layout stay visible under the table.
- **Daily:** notes are in the middle, the schedule is on the right.
- **Mood page** is just the tracker. The monthly mood summary and "habits ticked on days when you felt..." are in **Year in review**.
- **Night mode** is now a real dark theme with bright accents (the old version inverted the colours).
- **Memories** show all 42 photos on one screen. Tap a photo to see it big, replace it or remove it.
- Developers: `npm run build -- --config vite.mock.config.js` builds a copy with an in-memory Firebase for browser testing.

## What is new in this version
- **Live sync.** A change on your phone shows on your laptop within a second or two. Text you are typing is never overwritten.
- **Saved pill** (bottom right): saving... / saved / offline.
- **Today button**, today ring on every calendar, and **dots** on days that have notes or to-dos.
- **Daily:** add row, carry over unfinished to-dos (offered on today's page, button always there), previous/next day arrows.
- **Habits:** percent, current streak, best streak, monthly summary.
- **Money:** expense categories, budget limits per category (turn red when over), spending chart, year summary page.
- **Mood:** monthly summary and habits ticked on days of each mood.
- **Goals and bucket list:** progress bars, deadlines on goals, late goals marked red.
- **Memories:** one listener instead of 42 reads, remove photo, new photos never show from an old cache.
- **Search** across daily, weekly, study, goals, bucket list, captions, month notes, reflections, brain dump, relationship.
- **Year in review** page and **download backup** (JSON) on the index.
- **PWA**, night mode toggle, faster start (each page loads when opened, Storage code only on photo actions).

## After upgrading from the old version
1. Deploy the rules again: `firebase deploy --only firestore:rules,storage`. The storage rules changed. Without this, **removing a photo is denied**.
2. Days saved before this version have no dot until you open and edit them once. The dot list is a small index (`meta/days`, `meta/study`) written when a day page changes.
3. Nothing else in your data changes. Old documents work as they are.

## Cost and reads
- Calendars and the month page read one `meta` doc, not 365 days.
- Memories read only photos that exist, then only changes.
- Search reads all text docs once, then reuses them until you save something (or 5 minutes pass). A year of daily pages is roughly 400 to 600 reads per search visit, well inside the free daily limit.
- Year in review and money summary read about 12 docs per collection.

## Test after setup
- Type in a daily page. Reload. The text stays.
- Upload one memory photo.
- Log in with a second account. It must not see the first account's data.
- In the Rules playground, try a memory caption longer than 60 characters. It must be denied.
- Open the app on two devices. Type in a day on one. It should appear on the other.
- Remove a memory photo. It must disappear and stay gone after reload.
- Developers: `npm test` renders every page against an in-memory Firebase and checks the new features (no Firebase account needed).

## Known limits
- Lists (to-dos, goals, finance rows) are saved as a whole list. If you edit the same list on two devices in the same second, the last save wins. Live sync keeps this rare. Habit ticks use array union and do not clash.
- Habit streaks are counted inside one month.
- Pages that hold a lot (daily, finance, study) shrink to fit smaller screens. On a 1366x768 laptop text is about 85 to 95 percent of full size on most pages and about 75 percent on the busiest. Full HD screens show everything at full size.
- The backup file is read-only. There is no restore button yet.

## Folders
- `src/pages` - screens
- `src/components` - TopBar, MonthPills, MiniCalendar, TextCanvas, CheckList and more
- `src/hooks` - `useAuth`, `useAutosaveDoc(path)` (live sync), `useMarks` (calendar dots), `useInstall`
- `src/lib` - dates, data helpers, finance maths, habit stats, search index, export, storage (loaded on demand)
- `public` - PWA manifest, service worker, icons
- `test` - smoke tests
- `src/styles` - `global.css` (shared tokens), one file per UI design, `app.css` (inputs and new pages), `extras.css` (new features and night mode)

## Offline
- Pages you opened before work offline. Edits sync later. The saved pill says "offline" until then.
- After the first visit the installed app opens offline too (the service worker keeps the app shell).
- A page never opened on this device may not load offline. This avoids overwriting saved data.
- Photo upload needs internet.
- A copy of your data stays in the browser after logout. Do not use a shared computer.

## Changes from the schema and designs
- Memories has **42 slots** (`slot_01` to `slot_42`), as in your design.
- Study timetable runs 5:00 to 22:00, with columns 10 to 60.
- Firestore rules are changed so the caption limit works.
- Cash flow shows "-" for bills. The design showed "+".

## Assumptions
- The latest Firebase SDK is used (same modular API as v9).
- The user doc is created at first login.
- Added to the top bar: mood chip and log out.
- The index has one button each for reflections, relationship tracker and brain dump. No month grids.
- Cover, login and study calendar are new designs in the same theme.
- Relationship circles do not add list rows. A list row gets today's date. It has no type (schema change).
- Habit changes apply to that month only. Later saved months do not change.
- A new habit month copies from the nearest earlier saved month in 2027.
- Monthly calendar adds two sticker buttons. Faded days show previous and next month numbers.
- A weekly page opened by direct link uses the month of its last day in 2027.
- Phones: memories shows 3 per row. Reflections scrolls sideways so text boxes keep their place.
- Finance numbers use Indian comma style. No currency symbol.
- Photos are saved as JPEG, about 1000 px.
