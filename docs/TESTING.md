# Testing AllTrack on your iPhone (free, no Mac needed)

You'll run the app through **Expo Go**, a free app that opens apps still in development. Your Windows PC serves the app, and your iPhone opens it.

## One-time setup (about 15 minutes)

1. **On your iPhone:** install **Expo Go** from the App Store.
2. **On your Windows PC:**
   1. Install **Node.js** (the "LTS" version) from https://nodejs.org. Click through the installer with the default options.
   2. Get the AllTrack code from GitHub: open the repository page, click the green **Code** button, choose **Download ZIP**, and unzip it, e.g. to `Documents\AllTrack`.
   3. Open the unzipped folder in File Explorer. Click the address bar, type `cmd` and press Enter. A black Command Prompt window opens in that folder.
   4. Type this and press Enter (it downloads the app's building blocks, which takes a few minutes):
      ```
      npm install
      ```

## Every time you want to test

1. In the Command Prompt in the AllTrack folder, run:
   ```
   npx expo start --tunnel
   ```
   The first time, it may ask to install `@expo/ngrok`. Type `y` and press Enter.
2. A **QR code** appears. Open your iPhone's **Camera**, point it at the QR code, and tap the banner. AllTrack opens in Expo Go.
3. Keep the Command Prompt window open while you test. Your data stays on your phone even when the PC is off; the PC is only needed to *open* the app.

**Your sister** can scan the same QR code with her iPhone while your PC is running. If Expo Go asks either of you to sign in, create a free account at expo.dev and use it.

## What to try
- On first launch, **"Show me how it works"** starts a short guided tour with practice data. The tour shows you each part of the app and asks you to try things. At the end, the practice data is deleted and you set up the app with your own data. You can replay the guide in Settings.
- Version 0.2 starts with empty data. Anything entered in an older test version is not carried over.
- Settings (gear icon on *Today*) → **Bottom bar**: switch sections on and off.
- Settings → **Apple Calendar sync** → *Connect Apple Calendar*: your Apple Calendar events appear in AllTrack, and plans you add in AllTrack go to Apple Calendar. Edits on either side are synced. You can choose which calendars to show, which one AllTrack saves to, and whether workouts are saved too.
- **Today**: swipe left or right to see other days (calories, check-in and plans of that day). Tap *Today* in the bottom bar to jump back.
- **Next 7 days** card: tap a date to see just that day's plans.
- **Calendar**: swipe sideways to change month or week. In week view, use + / − or pinch to zoom the hours. The arrows at the top or bottom of the grid show plans that are out of view. *Cycle on/off* hides your cycle colors. Tap *Calendar* in the bottom bar to get back to the month view.
- **Reminders** tab: pills, supplements and anything else, every day or only on chosen days, at one or more times. Tick them off when done. They only show in the Calendar if you switch on *Show reminders in Calendar*.
- **Cycle** tab: a calendar with only your cycle on it.
- **Reminders** tab also has a **To-do** list, and **Food** has a **Shopping list**: type, press Enter, tick off.
- **Language**: English, Deutsch, Українська or Türkçe. The app starts in the phone's language (if it's one of these) and can be changed on the first setup screen or in Settings → Language.
- Forgot what something means? Settings → **How AllTrack works** explains every page, color and symbol. The color styles are under Settings → **Appearance**.

## Known limits of this test version
- Apple Health / watch data needs the paid Apple developer account. It's planned for the next version.
- The food tracker is basic: meals, calories and water. The barcode scanner comes later.
- Reminders arrive as normal iPhone notifications. Allow notifications when asked.

## If something goes wrong
- "Something went wrong" in Expo Go: shake the phone and choose **Reload**.
- QR code doesn't work: make sure the Command Prompt is still running and shows no red errors.
- Send a screenshot of any error. That's the fastest way for it to get fixed.

## Sleep and Insights

Use the feature branch with an SDK 58 compatible Expo Go. Install with
`npm ci`, start with `npx expo start`, and scan the QR code on the same Wi-Fi.
Enable Sleep and Insights in Settings. Log an overnight session against the
wake-up date. Choose each clock time and its date. Separate awakening durations with
commas. During a repeated clock hour enable UTC offsets and enter a dated
time as YYYY-MM-DD HH:MM with an offset such as
+02:00 or +01:00. Check the duration, edit the entry, and reopen the app.
Try a nap on the same date and check the Calendar day detail.

In Insights choose a range and two measures. Select a lag to align the first
measure with the outcome one or two calendar days later. The graph shows
paired observations. Tap a point to inspect it. Export shares the comparison
on iOS and downloads a text report on web. Reports can include sensitive data.
Rank correlations use tied ranks. A sign test across informative calendar
weeks checks directional consistency, with Bonferroni correction across
variable pairs and lags. Adjacent weeks may still be dependent. Changing
ranges is exploratory. Nutrition totals describe recorded meals. Morning
energy is self-rated. Device imports and sleep stages are outside this release.

## Guide, goals, calendar and sleep regression checks

Use a fresh test profile with fictional data. Keep existing testers' diaries intact.

- Start the full tour on a narrow phone. Check the highlighted control on all 17 steps, including the Insights tab and the gear icon on Today.
- In the tour, tap Event and save a plan for today. Tap Log workout and save a workout for today. Each step should show “Nice, done!” Repeat using the guide shortcuts. Practice entries should disappear after setup.
- Choose Male on first launch. The tour should have 14 steps and skip the cycle ring, phase colors and cycle detail. Setup should go straight to appearance and tabs.
- Choose Lose weight → Custom. Try 0,37 and 0.37 kg per week. Reopen the plan and verify the value. Zero and values above 1 should block saving.
- With two period starts 28 days apart and no later entry, check the original expected date after it passes. Select the dashed prediction and check for “Predicted period · unconfirmed”. A real flow entry should replace the prediction.
- In Sleep, tap Going to bed now. Reopen Today the next morning after 04:00 local time. Complete sleep should reopen the bedtime. Enter sleep onset, wake time and quality, then save. Check that the prompt disappears and only one night appears in History.
