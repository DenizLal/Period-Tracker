# AllTrack (working name)

A cycle-aware calendar, reminders, workout and food app for iPhone and Android, backed by research.

- [Product spec](docs/SPEC.md)
- [Research review](docs/RESEARCH.md)
- [How to test on your iPhone](docs/TESTING.md)

## Project layout
- `src/app/`: screens (Expo Router). `(tabs)/` holds the bottom-bar tabs: Today, Calendar, Cycle, Workout, Food.
- `src/lib/cycle.ts`: the cycle engine (predictions, phases, FIGO regularity, back-to-regular, alerts). Thresholds come from `docs/RESEARCH.md`.
- `src/lib/tips.ts`: research-backed tips with evidence levels and sources, plus workout suggestions.
- `src/state/`: on-device data store and derived cycle state.
- `src/ui/`: theme (light/dark) and shared components.

## Commands
```
npm install
npx expo start      # run in Expo Go
npm test            # unit tests for the cycle engine and tips
npm run typecheck
```
