# Goals 2027

An offline goal tracker for iPhone and Android, built with Expo (SDK 58) and React Native. No account, no server: goals, check-ins and reminders stay on the phone.

## Run it on your phone

You need [Node.js](https://nodejs.org) 22 or newer on a computer, and the **Expo Go** app on your phone.

```bash
npm install
npx expo start
```

Scan the QR code with the iPhone Camera app, or from inside Expo Go on Android. The phone and the computer must be on the same Wi-Fi. If they cannot see each other, use `npx expo start --tunnel`.

Goals made in Expo Go live inside Expo Go. They do not move to a standalone build of the app.

## How it works

- **Goals:** pick a template or write your own, then choose the days (weekly or monthly), a due date and how many check-ins finish it. One check-in per goal per day. Tap **Checked in** to undo today's.
- **Streak:** days in a row with a check-in. Days with nothing planned are skipped, and today only counts against you once it is over.
- **Calendar:** a day is done with any check-in, and missed if something was planned and nothing was checked in.
- **Weekly review:** the last seven days, including today, plus one suggestion worked out on the phone.
- **Reminders:** scheduled on the phone, and silent on days you have already checked in. iOS allows 64 waiting notifications per app, so the next 60 are scheduled and topped up each time the app opens. With one reminder time that covers about two months without opening the app.

## Code

| Path | What is there |
| --- | --- |
| `src/app` | Screens (Expo Router) |
| `src/components` | Shared UI, colours and fonts |
| `src/lib` | Dates, goal rules, statistics, reminder planning, storage |
| `src/state` | App state, saving, reminder sync |

```bash
npm test            # logic and full-app tests, for iOS and Android
npm run typecheck
npm run lint
```

## Build a standalone app

Set your own `bundleIdentifier` and `package` in `app.json`, then use Expo's cloud build: `npx eas-cli@latest build`. It needs a free Expo account, and an Apple Developer account for iPhone.
