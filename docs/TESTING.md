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
- Settings → **Sync with phone calendar**: your Apple Calendar events appear in AllTrack, and events you add in AllTrack go to Apple Calendar.
- In the Calendar tab, **pinch** to zoom between year, month, week and day.

## Known limits of this test version
- Apple Health / watch data needs the paid Apple developer account. It's planned for the next version.
- The food tracker is basic: meals, calories and water. The barcode scanner comes later.
- Reminders arrive as normal iPhone notifications. Allow notifications when asked.

## If something goes wrong
- "Something went wrong" in Expo Go: shake the phone and choose **Reload**.
- QR code doesn't work: make sure the Command Prompt is still running and shows no red errors.
- Send a screenshot of any error. That's the fastest way for it to get fixed.
