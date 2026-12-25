# Harbour House — Hotel Management System

A responsive, browser-only front desk operations demo built with plain HTML, CSS and JavaScript. Harbour House is a fictional hotel; the ten rooms, reservations and rates are synthetic, and the application automatically generates fictional guest labels.

## Run the demo

Open `index.html` in a browser, or serve this directory locally:

```
python3 -m http.server 8000
```

Visit http://localhost:8000/. There are no external assets, dependencies, accounts or backend services.

## What you can do

- View today's occupied and available room inventory, anticipated arrivals and departures, and a simulated nightly revenue estimate.
- Browse ten room types/units and filter reservations by their current status.
- Choose dates to find available rooms and create a reservation with an automatic fictional guest label.
- Check in eligible reservations, check out current guests, or cancel a reservation.
- Reset the demo dataset using the reset button. Reservation state is persisted in the browser's local storage where available.

## Reservation rules

Arrival must be today or later and checkout must follow arrival. Stays are limited to 30 nights for this demo. Room bookings use half-open date ranges: the arrival date is included, the departure date is excluded. An existing reserved or checked-in stay blocks overlapping reservations for the same room. Check-in requires today's date to be within the stay period and the previous guest to have checked out, even on a back-to-back date boundary. Checked-in rooms count as physically occupied until checkout. The app represents a single front desk and one local operational day; reload the page after midnight.

```mermaid
flowchart LR
  A[Date + room selection] --> B{Availability validation}
  B -->|Free| C[Reserved]
  B -->|Collision| E[Show validation error]
  C -->|Within stay period, room vacant| D[Checked in]
  C --> F[Cancelled]
  D --> G[Checked out]
  C --> H[(Browser storage)]
  D --> H
  F --> H
  G --> H
  H --> I[Dashboard]
```

`model.js` implements dates, inventory, reservation creation and status transitions; `app.js` renders the UI and stores state. The CSS is responsive with keyboard focus indicators, labelled controls, accessible status messaging and scrollable tables.

## GitHub Pages

In the repository's Settings → Pages, select **Deploy from a branch**, choose **main** and **/ (root)**, then save. The site is static; no build step or server is required. All asset paths are relative, so it runs under a GitHub Pages project path.

## Tests

Use Node.js 20 or later:

```sh
node --test test.js
node --check app.js
```

The tests cover seeded inventory, date arithmetic, conflicting and adjacent bookings, invalid inputs, check-in/out, cancellation, previous guest occupancy and local persistence. CI runs on pushes and pull requests.

## Limitations and privacy

This is a local-only learning and portfolio project, not a real booking platform or property management system. It has no authentication, payments, room assignment service, accounting, real customer data, notifications, live availability, concurrent booking control or server storage. Rates and revenue are fictional estimates. State can be lost by clearing browser storage, and concurrent tabs may override each other's local state. The UI has no real guest identity fields. Do not enter real personal information or use it to make operational decisions.

## Community

Please share feature ideas, questions, or general feedback in GitHub Discussions, and report reproducible bugs through GitHub Issues. Interested in improving accessibility, availability-calendar views, occupancy analytics, room maintenance, or localization? Discuss the direction before opening a large implementation PR. See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).

MIT-licensed. See [LICENSE](LICENSE).
