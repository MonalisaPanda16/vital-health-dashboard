# Vital health dashboard

Vital is a free, private, mobile-first health tracker. It has no subscriptions, account, server, or external API. Data is stored in the browser on the device where it is used.

## Features

- Daily weight, steps, running index, notes, and activities
- Prior-night sleep hours and a mental-state dropdown
- Multiple activities and meals per day
- Calories and macros for meals
- Thirty-day weight, sleep, steps, and mental-state trends
- JSON export/import for backups and moving to another device
- Installable as a home-screen web app when served over HTTPS
- Optional free Supabase sign-in and cross-device sync

## Use on iPhone

1. Open `index.html` in a browser for a quick local test, or serve this folder from any free HTTPS static host.
2. In Safari, tap Share → Add to Home Screen.
3. Use Apple Health to read your steps, then enter the total in Vital.

## Cloud sync

Vital includes a free Supabase-backed account flow. Sign in from Settings on each device to sync your daily rows. The database table uses Row Level Security so an authenticated user can only read and change their own rows. Local storage remains as an offline cache.

Safari does not let a browser app read Apple Health directly. A native HealthKit app would require Apple app signing and is outside this zero-cost, no-account design.
