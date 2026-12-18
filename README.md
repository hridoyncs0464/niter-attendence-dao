# NITER Attendance DAO

An offline-first attendance tool for the National Institute of Textile Engineering and Research (NITER). It includes a responsive web app and an Expo mobile app for creating class sheets, managing student rosters, recording attendance, and exporting or sharing results.






## What the project does

- Supports **Student Mode** and **Teacher Mode**; the active mode can be changed in Settings.
- Uses the Offline Attendance Checklist artwork for the web/mobile logo and app icon.
- Creates and edits attendance sheets with department, program, course, date, time, and class information.
- Automatically fills the program from the selected department and keeps that field read-only.
- In Teacher Mode, selects Level 1–4 and Term 1–2 separately. The app stores the selected pair together, for example `Level 2 Term 1`.
- Offers these default class time slots:
  - 8:00–9:15 AM
  - 9:15–10:30 AM
  - 10:30–11:45 AM
  - 11:45 AM–1:00 PM
  - 1:30–2:45 PM
  - 2:45–4:00 PM
- Allows Schedule Date to be left blank. Held on Date defaults to the current date for a new sheet.
- Makes room details optional: choose AC1 or AC2, enter a room number, or leave either or both blank.
- Builds rosters by generating ID ranges, adding ID patterns and sections, skipping IDs, pasting a list, adding one student, or adding old-batch students.
- Records present/absent status, allows names to be entered or edited, and can mark the whole class present or absent.
- Saves drafts and supports finalizing and reopening Teacher Mode sheets.
- Provides an offline attendance analytics dashboard in both apps, with course/date filtering, student performance details, and individual attendance history.
- Exports attendance sheets as PDF, Excel, CSV, or JSON. The web app also provides sharing and download options; the mobile app uses the device share sheet for files.
- Imports compatible JSON, CSV, and Excel student files in **Web Teacher Mode**. PDFs are for viewing/sharing and cannot be imported.
- Keeps attendance data on the current browser or device. There is no account, server database, or automatic cloud synchronization.

## Applications and technology

| App | Location | Main technology |
| --- | --- | --- |
| Web | Repository root | Next.js App Router, React, TypeScript, Tailwind CSS |
| Mobile | [`mobile/`](./mobile/) | Expo SDK 58, Expo Router, React Native, TypeScript |

Both apps contain their own UI and share the same general attendance workflow. They have separate code, dependencies, and local storage. Some features differ: the web app has a student-file import page; the mobile app currently does not.

## Getting started

### Requirements

- Node.js compatible with the installed Next.js and Expo versions.
- pnpm for the web app (the root package declares `pnpm@12.3.4`).
- npm for the Expo app, which has its own `package-lock.json`.
- For mobile device testing: Expo Go or a suitable Expo development build. An iOS simulator requires macOS and Xcode.

### Web app

From the repository root:

```sh
pnpm install
pnpm dev
```

Open the local URL printed by Next.js (normally `http://localhost:3000`).

Other root scripts:

```sh
pnpm build       # Create a production build
pnpm start       # Serve a completed production build
pnpm mobile      # Start the Expo app in mobile/
pnpm mobile:android
```

`pnpm start` should be run after `pnpm build`.

### Expo mobile app

Install mobile dependencies once:

```sh
cd mobile
npm install
```

Start Expo from the `mobile` directory:

```sh
npm run start
```

Then scan the QR code with Expo Go, or run a platform command:

```sh
npm run android
npm run ios
npm run web
```

The root `pnpm mobile` and `pnpm mobile:android` scripts are shortcuts that run the corresponding npm script in `mobile/`. The Expo project is configured with `expo-router/entry`; start it from the mobile package, not by launching Expo at the repository root. This avoids Metro resolving the wrong application entry point.










### Type checks

```sh
# Web, from repository root
pnpm exec tsc --noEmit -p tsconfig.json

# Mobile, from mobile/
npm run typecheck
```

## User manual

### 1. Choose a mode

On first launch, choose **Student Mode** or **Teacher Mode**. You can switch modes later in Settings.

- **Student Mode** is intended for preparing and sharing student-generated attendance sheets.
- **Teacher Mode** adds teacher-oriented class information, finalization, and (on web) student-file import.

### 2. Configure the profile and dropdowns

Open **Setup** (web) or **Settings** (mobile):

1. Select the active mode.
2. Set your name and default student ID prefix. The default prefix is `CS 2304`; the department can adjust the ID letters when generating a roster.
3. Optionally edit the Department, Program, and Time Slot lists, one value per line.
4. Save the settings.

Held In, Courses, and Class Types are available in attendance forms but are not edited on the Settings screen. Add a course from the **Add New Course** link beside the Course field. AC block and room number are entered on each sheet.

### 3. Start an attendance sheet

Choose **Class Attendance Entry** and fill out the fields shown for the active mode.

In Teacher Mode:

1. Select a department. Program is filled automatically and cannot be edited.
2. Select a Level (1–4) and Term (1–2).
3. Select a course, class type, and time slot.
4. Schedule Date is optional. Held on Date is pre-filled with today and can be changed.
5. Optionally select AC1 or AC2 and enter a room number.
6. Select **Load Student** to use an earlier roster for the course, or create a roster below.

In Student Mode, complete the available department/program, course, date, time, teacher, and Taken By fields as needed. Program is still determined by Department.

### 4. Build or edit the student roster

The roster builder provides these options:

- **Generate IDs**: enter a start and end ID; optionally set ID patterns, skip individual IDs or ranges, and divide the roster into sections.
- **Paste List**: paste one student per line as `ID, Name` (name is optional).
- **Add One**: add an individual ID and optional name.
- **Old Batch Student**: add previous-batch or retake students, optionally with a batch label.

Review the preview, then load, add, or replace the roster. Generated students start as Present. Use the attendance switch beside a student to change their status. Names can be entered or edited in the roster. Use **All Present** to update the whole class. Remove individual students with the delete control.

### 5. Save, finalize, and edit

- Select **Save Attendance** to save a draft locally.
- In Teacher Mode, select **Finalize Sheet** to lock the sheet against ordinary editing.
- Use **Reopen for Editing** to return a finalized sheet to draft status.
- **Add / Edit Students** opens the roster tools for a saved sheet.
- If an existing roster was found for the course, **Load Student** can bring that roster forward with everyone marked Present for the new sheet.

### 6. Find and share saved sheets

Open **Class Attendance Update** to find saved sheets. The web app can filter by course; the mobile app has a search field for course, date, room, or time slot. Select a sheet to edit, export, or share it. Sheets can also be deleted from the list.

Export formats:

- **PDF**: readable attendance sheet for sharing or printing.
- **Excel**: `.xlsx` spreadsheet.
- **CSV**: spreadsheet-friendly text.
- **JSON**: structured data export.

PDF filenames are built from the department/program, course name and code, section, and held-on date when available. They follow a pattern such as `NITER_CSE_ADL_CSE-2216_A2_2026-12-18.pdf`.

On mobile, use **Share File** to open the system share sheet. On web, use the download and share options; browsers may download a file first and require attaching it manually to an email or message.

### 7. View reports

Open **Attendance Report** and choose a course. The dashboard uses saved attendance sheets on the current device and shows:

- Total unique students with attendance records.
- Total saved classes in the selected course and date range.
- Overall attendance percentage, calculated as present marks divided by all recorded student-class marks.
- Number of students below the 75% eligibility threshold.

The student list shows ID, name when available, present/total classes, absences, percentage, and performance status. Search by ID or name; filter to all students, below 75%, or 75% and above; and sort by lowest attendance, highest attendance, or student ID. Select a student to view their course details, totals, percentage, and date-wise attendance history.

Start and end dates are inclusive. Sheets without a held-on date are omitted when a date range is set. Students with no attendance record in the selected range are excluded from its statistics. Duplicate student IDs within one saved class are counted once in this report.

Performance labels are distinct from eligibility: Excellent (90–100%), Good (75–89.99%), At Risk (50–74.99%), and Critical (below 50%). Export a complete course report, the currently filtered student list, students below 75%, or an individual student's report as PDF or Excel. 

### 8. Import student files (web Teacher Mode)

Open **Import Student File** and select a compatible JSON, CSV, or Excel file. The imported roster opens as a draft so the teacher can review it, complete class information, remove students, and finalize it. PDF files are not importable. The mobile app does not currently have an import screen.

### 9. Reset data

Use **Erase All Data** (web) or **Reset All Data** (mobile) only if you intend to delete all saved sheets, profile information, and settings from that browser or device. Export important sheets first.

## Data and privacy

- The web app stores application state in browser `localStorage` under `niter-attendance-taker:v1`.
- The mobile app stores application state with AsyncStorage using the same logical storage key.
- Data is local to the browser/device and is not automatically synchronized across browsers, phones, or installs.
- Exported files are the way to keep an external copy or transfer a sheet.
- Clearing browser/app data or using the reset option can remove local sheets. Keep backups of important attendance data.
- The production web layout includes Vercel Analytics; attendance sheets are stored locally by the app and are not uploaded as part of the attendance workflow.

## Project structure

```text
.
├── app/                         # Next.js routes and root layout
│   ├── attendance/
│   │   ├── entry/               # New sheet
│   │   ├── import/              # Web Teacher Mode import
│   │   ├── report/              # Course attendance report
│   │   └── update/              # Saved sheet list and edit route
│   └── settings/                # Mode, profile, and editable options
├── components/niter/            # Web attendance UI components
├── lib/                         # Web data types, config, storage, roster, exports
├── mobile/
│   ├── src/app/                 # Expo Router screens
│   ├── src/components/          # Mobile UI components
│   ├── src/lib/                 # Mobile types, config, storage, roster, exports
│   ├── assets/                  # Mobile app assets
│   ├── app.json                 # Expo app configuration
│   └── package.json             # Mobile dependencies and scripts
├── public/                      # Web static assets
├── package.json                 # Web scripts and dependencies
├── pnpm-lock.yaml               # Web dependency lockfile
└── README.md
```

Important modules:

- `lib/config.ts` and `mobile/src/lib/config.ts`: field definitions, defaults, required fields, and option migrations.
- `lib/types.ts` and `mobile/src/lib/types.ts`: sheet, student, profile, and app-state types.
- `lib/store.ts` and `mobile/src/lib/store.ts`: local persistence and app actions.
- `lib/roster.ts` and `mobile/src/lib/roster.ts`: student ID generation, roster parsing, existing attendance statistics, report-specific deduplicated calculations, and date helpers.
- `lib/export.ts` and `mobile/src/lib/export.ts`: attendance-sheet and analytics report exports, import parsing (web), and sharing.
- `components/niter/attendance-report.tsx` and `mobile/src/components/AttendanceReport.tsx`: parallel offline analytics dashboards for web and Expo.
- `components/niter/sheet-editor.tsx` and `mobile/src/components/SheetEditor.tsx`: attendance sheet workflows.
- `components/niter/meta-form.tsx` and `mobile/src/components/MetaForm.tsx`: sheet metadata forms.

The web and mobile applications intentionally keep parallel implementations rather than sharing UI components; when changing a shared workflow, check both versions.

## Troubleshooting

### Expo shows “Unable to resolve module ../../App”

Start Expo from `mobile/`:

```sh
cd mobile 
npm run start -- --clear
```

Or use `pnpm mobile` from the repository root. Do not run `expo start` from the root package for the mobile app.

### An attendance sheet is missing on another device

Sheets are stored locally and do not sync automatically. Export the sheet from its original device and transfer the exported file.

### A PDF cannot be imported

PDF is an output format for reading and sharing. Use a compatible JSON, CSV, or Excel export for import in web Teacher Mode.

## Current limitations

- There is no backend, user account, or automatic multi-device synchronization.
- The mobile app has no student-file import screen.
- Held In, Courses, and Class Types are not editable in Settings; courses can be added from the attendance form.
- Exported files should be treated as backups; deleting app/browser data may erase the local copy.
