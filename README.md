# Harbour House — Hotel Management System

![Harbour House logo](logo.svg)

A responsive, browser-only front desk operations demo built with plain HTML, CSS and JavaScript. Harbour House includes ten sample rooms, reservations and illustrative rates, with automatically generated sample guest labels.



The welcome dashboard includes live room-status and housekeeping counts and a seven-night booked-room demand forecast from the current sample workspace. Bars represent counts, not invented performance metrics. Use GitHub Discussions to share feature suggestions or contribution ideas.

## Explore the site

The first-visit walkthrough navigates to the actual working sections. Select **Explore guide** in the header anytime to reopen it, or read the [feature guide](GUIDE.md) for a step-by-step tour. The walkthrough does not modify workspace records.

## Run the demo

Open `index.html` in a browser, or serve this directory locally:

```
python3 -m http.server 8000
```

Visit http://localhost:8000/. There are no external assets, dependencies, accounts or backend services.

## Ten front desk workflows

The dashboard includes a directory linking directly to these working sections:

1. Daily overview: occupied/available rooms, arrivals, departures and simulated nightly revenue.
2. Room inventory: ten units, room-type and availability/status filters.
3. Availability search: find rooms for a date range with an illustrative rate.
4. Reservation register: view stays and filter by reservation status.
5. Create reservation: add a collision-checked reservation with an automatically generated sample guest label.
6. Guest check-in: requires an eligible arrival, no maintenance ticket, no remaining guest and a ready room.
7. Checkout and cancellation: close a current stay or cancel a reservation, releasing date inventory; checkout marks the room as needing cleaning.
8. Housekeeping: filter rooms by condition, advance Ready → Needs cleaning → Cleaning → Ready and review the condition history.
9. Maintenance: open fixed-category sample tickets, view open/resolved history, see impacted upcoming reservations and resolve tickets.
10. Forward occupancy forecast: filter by date range and room type, inspect room-night demand, blocked inventory and simulated projected rates, download CSV.

Reset the workspace to the original synthetic dataset using the reset button. Reservation, maintenance and housekeeping state persist together in local storage where available. The new workspace migrates the former version's valid reservation data without deleting it.

## Reservation rules

Arrival must be today or later and checkout must follow arrival. Stays are limited to 30 nights for this demo. Room bookings use half-open date ranges: the arrival date is included, the departure date is excluded. An existing reserved or checked-in stay blocks overlapping reservations for the same room. Check-in requires today's date to be within the stay period and the previous guest to have checked out, even on a back-to-back date boundary. Checked-in rooms count as physically occupied until checkout. Maintenance cannot be started on an occupied room. Open tickets block new reservations and check-in; existing reservations are kept and surfaced as impacted, because this demo does not relocate guests. Resolving a ticket does not immediately make the room check-in ready: it marks the room as needing cleaning. Housekeeping transitions are disallowed for occupied or currently maintained rooms. The app represents a single front desk and one local operational day; reload the page after midnight.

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

## Forecast and operational history

The forward forecast aggregates current Reserved and Checked in stays over a date range of at most 31 nights, for all room types or a selected room type. It shows total capacity, booked rooms, currently blocked rooms (the current open-ticket snapshot rather than a future maintenance schedule), overlaps between booked and blocked rooms, and projected rate totals. It is not actual historical occupancy or posted revenue. CSV content is generated in the browser from the filtered report. Housekeeping condition changes and maintenance tickets are retained only in local demo storage until reset.

## GitHub Pages

In the repository's Settings → Pages, select **Deploy from a branch**, choose **main** and **/ (root)**, then save. The site is static; no build step or server is required. All asset paths are relative, so it runs under a GitHub Pages project path.

## Tests

Use Node.js 20 or later:

```sh
node --test test.js tour.test.cjs entrypoint.test.cjs
node --check app.js
```

The tests cover seeded inventory, date arithmetic, conflicting and adjacent bookings, invalid inputs, check-in/out, cancellation, previous guest occupancy and local persistence, workspace migration, maintenance rules, housekeeping transitions and condition history, forecast filters and CSV output. CI runs on pushes and pull requests.

## Limitations and privacy

This is a local-only learning and portfolio project, not a real booking platform or property management system. It has no authentication, payments, room assignment service, accounting, real customer data, notifications, live availability, concurrent booking control or server storage. Rates and revenue are illustrative Indian rupee (INR) amounts, independent of workforce rates stored in integer paise. State can be lost by clearing browser storage, and concurrent tabs may override each other's local state. The UI has no real guest identity fields. Do not enter real personal information or use it to make operational decisions.

## Community

Please share feature ideas, questions, or general feedback in GitHub Discussions, and report reproducible bugs through GitHub Issues. Interested in improving accessibility, availability-calendar views, occupancy analytics, room maintenance, or localization? Discuss the direction before opening a large implementation PR. See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).

MIT-licensed. See [LICENSE](LICENSE).


## Workspace entry and responsive navigation

Open the homepage and use the public workspace account: `admin@harbourhouse.com` with `Admin#9999` (or select **Fill account details**), then select **Open sample workspace →**. The home screen opens the existing interactive dashboard and its workflow guide; **Sign out** closes this local interface. This is not server-side authentication, an authorization boundary, or suitable for private information. The source and account are public, and records remain in browser storage; do not enter real personal information.

Use the workflow cards to move between core operations and the illustrative location map. The online reservation form checks availability and validates stay dates against the local sample inventory. It does not send a booking or charge a guest.

## Communication drafts / WhatsApp

Choose **WhatsApp drafts** near the top of the local workspace. The page suggests a generic message purpose based on the current workflow. Select a template, review, then choose **Open WhatsApp** to open the unedited template in WhatsApp and select a recipient yourself. Edit and copy a draft locally; edited drafts never enter the WhatsApp URL. No recipient is preset. Messages are not sent automatically, no API or webhook is used, and no record is accessed by the draft feature. Never enter personal, medical, employee, student, financial, account, or other sensitive information. The chosen fixed template is handed to WhatsApp only on your explicit click.

## Staff & payroll

Open the sample workspace and choose **Staff & payroll** near the top of the workspace.

1. **Employees:** add or edit sample staff labels, roles, and hourly rates (integer paise).
2. **Leave:** request inclusive dates, then approve or decline. Resolve conflicting shifts before approval.
3. **Shifts:** select an employee, date and same-day start/end; overlapping shifts and approved leave are rejected.
4. **Payroll:** choose a date range and calculate illustrative gross pay from scheduled minutes and the current sample hourly rate, rounded per employee. This is not attendance verification, statutory payroll, a payslip, a shared HR database, or an actual payment.

The workforce area is browser-local and separate from other record models, including existing staff or payroll records. Use fictional labels and amounts; do not enter real employee information. Reset only workforce sample records from the staff workspace. For a dedicated payroll workflow, explore [PayLedger](https://vikram-pagadala.github.io/payroll-management-system/). Send feature ideas through this project's GitHub Discussions.


## Interaction and accessibility

Short press feedback, disclosure transitions and success/error feedback use one motion language in light and dark mode. Successful record changes use a small check reveal; informational and failed actions remain distinct. Reduced-motion preferences disable these effects. Native scrolling and keyboard workflows are preserved. No new library or backend is required.


## Reports & exports
Open Reports and find **Reports & exports**. Choose Report type, Status, and From/To dates where the records contain dates; date-less reports display an explanation instead. **Reset filters** restores all matching rows, **Export filtered CSV** downloads only the displayed report rows (spreadsheet-safe text, explicit currency units where applicable), and **Print / Save as PDF** opens the browser print dialog for the selected report, not the workspace. Reports read current browser-local sample data without changing records.
