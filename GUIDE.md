# Explore Harbour House

Open the site: a first-visit walkthrough introduces each core view. **Next** or **Back** navigates to and highlights the actual section, without modifying workspace records. The walkthrough is non-modal, so you can try controls while it remains open. **Close**, **Skip tour** or **Finish** dismisses it for this browser; **Explore guide** in the header reopens it. Only a local dismissal preference is saved; no personal information is collected.


The welcome dashboard includes live room-status and housekeeping counts and a seven-night booked-room demand forecast from the current sample workspace. Bars represent counts, not invented performance metrics. Use GitHub Discussions to share feature suggestions or contribution ideas.

## 1. Welcome to Harbour House

Explore the dashboard and ten workflows with sample reservations. The tour only navigates between sections; it never changes records.

## 2. Explore room inventory

Use Room type and Room status filters. Occupied rooms show checked-in stays; Maintenance blocks new reservations.

## 3. Create a reservation

Choose an arrival and departure. Select a free room to see the simulated rate, then create a demo reservation. Overlapping stays are rejected.

## 4. Check in and check out

Filter the register by status. Check in only within the stay dates when the room is ready; check out an occupied room or cancel a reserved stay.

## 5. Housekeeping and readiness

Use the condition filter and next-action buttons to move rooms through Needs cleaning, Cleaning and Ready. Checkout automatically marks a room dirty. Open the condition history below.

## 6. Maintenance tickets

Select an unoccupied room and a sample issue category. An open ticket blocks new reservations and check-in; resolve it and complete cleaning to make the room ready. Existing booking impacts are shown.

## 7. Reports and local reset

Choose a forward date range and room type. Review the forecast and download CSV; it is a projection, not actual revenue. Use Reset demo in the header to restore sample records.

## Data and safety

The workspace runs locally in the browser using sample records. It is an educational portfolio project, not a production system. Reset restores the sample workspace and leaves the separate walkthrough preference intact. Read [README.md](README.md) for domain-specific limitations.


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
