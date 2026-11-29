# AllTrack: Product Spec (draft v1)

*Working name. Check the trademark before publishing (VW sells a "Golf Alltrack").*

## Vision
One app that replaces your calendar, reminders, workout log and food tracker, built around your cycle.
- Research-backed: every tip shows its evidence. See [RESEARCH.md](RESEARCH.md).
- Private by design.
- Under 5 minutes a day.

## Design principles
1. **Tap, don't type.** Logging uses suggestion chips, sliders and smart defaults. The app suggests what you probably want to log today, e.g., "cramps again?" on day 1.
2. **Only what you use.** Every module can be switched on or off: pill, fertility, conditions, workouts, food, sharing, supplements. Switched-off modules disappear completely.
3. **Clean, minimal, warm.** Soft colors, rounded shapes, Apple-Calendar-like layout, dark mode.
4. **Honest science.** Evidence badges. No "forbidden" workouts. Predictions shown as ranges. Never "safe days".
5. **Private.** Data stays on the phone, with end-to-end encrypted cloud backup on EU servers. No ads, no data selling. GDPR explicit consent for health data.

## Users
- **Primary:** people with natural cycles, including those just off hormonal birth control. Tested first by the founder and her sister.
- **Modes:** Natural cycle · Coming off birth control · On hormonal birth control (pill reminders; phase tips hidden because there's no natural cycle) · Trying to conceive · Perimenopause · Conditions such as PCOS, endometriosis and PMDD (optional).

## Features

### Calendar (home screen)
- Month view with pinch to zoom out to year view and in to week and day views, like Apple Calendar.
- Cycle phases shown as soft color bands. Predicted period and fertile window shown as faded ranges.
- Your own events and plans, which sync two ways with Apple Calendar (iCloud). Google and Outlook come later.
- Warnings when a future plan falls on a likely heavy or cramping day, e.g., "Flight on Dec 14, a likely period day 1 for you. Pack supplies?"
- Each calendar can be shared or kept hidden. Cycle data is never shared unless you choose to share it.

### Daily check-in (target < 60 seconds)
- One screen of chips: flow, pain, mood, energy, sleep, skin, headache, cravings, digestion, discharge, libido, sex, weight, temperature, LH test.
- Only the categories you enabled are shown. The most likely ones come first.
- Can be completed from a notification or home-screen widget.

### Predictions and cycle health
- Next period shown as a range with a confidence level. The range narrows as more cycles are logged.
- Fertile window shown as an estimate, upgraded to "confirmed" with LH tests or temperature.
- **"Back to regular" tracker** for people who just stopped the pill (rules in RESEARCH.md §2).
- Cycle-health alerts based on FIGO thresholds: no period for 90 days, cycles outside 24–38 days, high variability, repeated heavy flow.
- Late-period prompt with a pregnancy-test reminder.

### Reminders
- Pill, supplements, period coming, pack supplies, workout day, high-fertility notice, daily check-in, plus general to-dos and checklists.
- Can sync with Apple Reminders.
- Snooze and mark done directly from the notification.

### Workouts
- Log cardio, yoga, stretching, strength (exercises, sets, reps, weight) and swimming.
- Import workouts from watches: Apple Health in stage 2, Fitbit in stage 3.
- Suggestions based on symptoms, phase-adjusted readiness and your goal: lose fat, build muscle, endurance or general fitness.
- Simple programs with progression. Workouts can be planned on the calendar.

### Food (optional module)
- A Yazio-style tracker: barcode scanning, food search, meals, calories and macros.
- Diet settings and allergies.
- Phase-aware tips: iron on heavy days, optional luteal calorie flex.
- Recipes and grocery lists.

### Insights
- Personal patterns, e.g., "headaches usually on day 26", "best workouts days 8–13".
- A PDF report for your gynecologist.

### Account and security
- Face ID or PIN lock.
- End-to-end encrypted cloud backup (EU region).
- Export or delete all your data at any time (GDPR).

## Build stages

| Stage | Contents | Target | Test method |
|---|---|---|---|
| **1** | Calendar (month/year/week/day), own events + Apple Calendar sync, cycle logging & check-in, range predictions, back-to-regular tracker, cycle-health alerts, reminders (pill/supplements/period), evidence-backed tips, onboarding with module toggles, Face ID, English | **End of Dec 2026** | Expo Go (free) |
| 2 | Apple Health (Apple Watch, Garmin, iPhone steps/sleep), readiness score, workout log + suggestions, encrypted cloud backup, widgets | Jan 2027 | TestFlight ($99 Apple account needed) |
| 3 | Fitbit via Google Health API (needs Google security review), Android + Health Connect, Google/Outlook calendars, calendar sharing, German | Feb–Mar 2027 | TestFlight + Android test |
| 4 | Food tracker (barcode, database, recipes, grocery lists), insights, doctor PDF, subscription (free trial → paid, no ads), store release | Spring 2027 | Public |

## Tech choices
- **App:** React Native + Expo (TypeScript). One codebase for iPhone and Android, and cloud builds, so no Mac is needed.
- **Data:** local-first SQLite on the phone. End-to-end encrypted cloud backup on an EU-hosted backend.
- **Calendar and reminders:** Expo Calendar (Apple EventKit). Google and Microsoft calendar APIs later.
- **Health data:** HealthKit (iOS), Health Connect (Android), Google Health API (Fitbit).
- **Food database:** Open Food Facts (free, open) + barcode scanning.
- **Subscriptions:** RevenueCat (App Store + Google Play).
- **Languages:** i18n from day one. English first, German next.

## Legal and compliance notes
- **Not a medical device and not contraception.** Wording must avoid diagnosis or contraceptive claims; otherwise the app would need EU MDR certification.
- **GDPR (Art. 9 health data):** explicit consent, data minimisation, EU hosting, a data processing agreement with the backend provider, and a privacy policy.
- **German requirements for the public release:** an Impressum (legal notice) and terms of service.
- A medical content review is recommended before launch.

## Open decisions
- Final app name.
- Visual style details: colors and fonts. We'll do mockups in stage 1.
- Subscription price.
