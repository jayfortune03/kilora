<p align="center"><img src="assets/branding/icon.png" width="96" alt="Kilora logo"></p>

<h1 align="center">Kilora</h1>

<p align="center">Know what your motorcycle or car needs before you ride.</p>

<p align="center">
  <img src="docs/media/demo.gif" width="300" alt="An oil change is due in 280 km. Logging it resets the gauge to 2,000 km and marks every schedule as safe.">
</p>

Kilora keeps the service schedule of your motorcycles and cars. It tells you what is due by distance or by time, records your rides with GPS, and adds the distance to the odometer. Everything works without an account.

The screens use made-up data and were taken from the web version, so the route appears as a sketch. The phone app shows it on a map.

## What it does

| Home | Garage | Maintenance | Ride |
| :---: | :---: | :---: | :---: |
| <img src="docs/media/home.png" width="200" alt="Home screen with odometer and oil gauge"> | <img src="docs/media/garage.png" width="200" alt="Garage with a motorcycle and a car"> | <img src="docs/media/maintenance.png" width="200" alt="Maintenance schedules with progress by distance and time"> | <img src="docs/media/ride.png" width="200" alt="A recorded ride with route, distance and speed"> |

- **Shows what is due.** Each schedule counts down in kilometres, in days, or both, and moves from *Aman* (fine) to *Segera* (soon), *Sudah waktunya* (due) and *Terlambat* (overdue).
- **Starts with a sensible schedule.** New vehicles get a template for their type, which you can edit or extend. Suggestions are labelled as general advice, not as the manufacturer's.
- **Records rides.** Route, distance, duration and speed, with the option to add the distance to the odometer. Trips can also be detected automatically if you turn that on.
- **Reminds you.** Local notifications and events in the phone's calendar, once or repeating.
- **Lets people share a vehicle.** Invite someone by email to see and report the condition of a shared motorcycle.
- **Keeps a private copy, if you want one.** Sign in to save vehicles, schedules, service history and ride summaries to your account. Photos, reminders and GPS routes stay on the phone.

| Ride history | Dark |
| :---: | :---: |
| <img src="docs/media/rides.png" width="200" alt="Choosing a vehicle and the ride history for the month"> | <img src="docs/media/home-dark.png" width="200" alt="Home screen in dark mode"> |

The interface is in Indonesian.

## Run it

You need [Bun](https://bun.sh), JDK 17 and the Android SDK. Kilora uses native modules, so Expo Go is not enough.

```bash
bun install
bun run android
```

For a quick look in the browser, without GPS, maps or notifications:

```bash
bun run web
```

Accounts and shared vehicles need the separate Kilora API and its address in `EXPO_PUBLIC_API_BASE_URL`. The rest works without it.

Before sending a change:

```bash
bun run typecheck && bun run test
```

## Built with

Expo SDK 54, React Native, Expo Router, React Native Paper, Reanimated, Zustand with MMKV, and MapLibre with OpenFreeMap tiles.

| Folder | Contents |
| --- | --- |
| `app` | Screens and navigation |
| `src/domain` | Schedule, ride and odometer rules |
| `src/services` | GPS, notifications, calendar, account sync |
| `src/auth` | Account session and API client |
| `src/data` | Maintenance templates and vehicle colours |

## Next

- Record what each service cost.
- Send those costs to Pliora, a personal finance app, so vehicle maintenance shows up in your finances.

## More

- [Development guide: builds, reminders, push and branding](docs/guide.md) (Indonesian)
- [Design guide](DESIGN.md)
- [Product requirements](PRD.md)
