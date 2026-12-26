# Site usage statistics

Google Analytics 4 counts page views and approximate visitor countries only
after opt-in. Global Privacy Control, Do Not Track, local previews, automated
reviews and embedded pages disable measurement. All features work without it.

## Reading the report

In GA4, open **Pages and screens** and select **Page title and screen class**.
Use **Views** for visits to a screen and **Active users** for its audience.
Do not sum users across titles. The same person can visit multiple screens.
Use **Device category** to compare mobile with desktop.

| Screen | Title |
| --- | --- |
| Home | 3D Print Rig |
| Printer list | 3D Print Rig · Printers |
| Room planner | 3D Print Rig · Layout |
| Viewer with a registered printer | 3D Print Rig · VORON Trident · voron_trident_350 |
| V0 in assembly mode | 3D Print Rig · VORON V0 assembly guide · voron_v02r1_120 |
| Assembly overview | 3D Print Rig · Assembly guide · voron_trident_350 |
| Source parts | 3D Print Rig · Parts map · voron_trident_350 |

A model suffix comes only from the public catalog for the specific route.
Missing, duplicated or unrecognized machine selectors leave the screen title
unsuffixed. Titles use stable labels across languages. The canonical path
remains the same for both modes of the parts map, so grouping by path alone
merges those modes. A mode switch on V0 changes the title. Moving through
steps, moving furniture, filtering a list and changing language do not add
views. An opening measures navigation, not a successful model load, a
completed assembly or a saved layout. These splits begin at deployment and
cannot be reconstructed for the previous generic viewer title.

`site/viewer/usage-analytics-config.mjs` holds the public measurement ID and
optional public report URL. A null ID disables measurement, including loading
the Google tag. No API credential belongs in this file or the browser.

## Configure GA4

1. Create a dedicated **3D Print Rig** property and Web data stream for
   `https://psych0h3ad.github.io/3d-print-rig/`.
2. Turn **Enhanced measurement off** on that stream. This is required: disabling
   automatic page views in JavaScript alone does not disable the stream's
   history-change tracking. The viewer sends its own page views.
   In Data retention, set user/event retention to **2 months** and disable
   reset on new activity, matching the published privacy policy. Review the
   applicable Google data-processing terms in the account settings.
3. Put the stream's `G-` measurement ID in `measurementId`. Verify actual
   collection in GA4 Realtime after opting in on the deployed site.
4. Check refusal, privacy signals and withdrawal produce no subsequent
   measurement. Verify changing axes, colors, language or configuration on the
   same viewer route does not create extra page views.

Home and Layout ask first-time visitors to allow or decline analytics in a modal
dialog. No Google tag is requested before an explicit grant. Closing the dialog
or pressing Escape leaves analytics off without recording a choice. **Usage
statistics** in the home footer or the Layout **Output** panel reopens the dialog to change
or withdraw a choice. The home page, Layout and viewers share the same versioned, expiring preference, including
previous refusals. Other tabs observe changes. If local storage is unavailable,
the current visit still respects the choice. Review exclusions and browser
privacy signals suppress the initial prompt and measurement. The home route is
reduced to the canonical project root and a fixed title.

The tag receives approved paths and fixed titles. Events omit query strings,
fragments, room contents, search terms, files and configuration values. Referrer details and advertising features are disabled. The
preference is stored locally, and the statistics dialog lets visitors change
it. Consent and the project-scoped cookies expire after 180 days. The December
2026 change asks again before extending an October grant to new screens.
An unexpired October refusal still applies until its original expiry.

## Publish aggregate reports

Connect the dedicated property to Google Data Studio (also known as Looker
Studio). Use owner credentials for a report containing only aggregated views,
users, a daily trend and countries. Review the visible fields and enable
view-only public sharing. Do not expose visitor-level data or other properties.

Set `publicReportUrl` to the report's HTTPS `/reporting/…` URL, without access
tokens or query parameters. The viewer opens it from **Usage statistics**.
A missing report is labelled as unpublished, never as zero visitors. Use the
report's date selector and label views and users separately. Blockers, privacy
choices, network failures and GA reporting delays affect the totals; they are
not an exact server request counter.

## Review without counting

Add `analytics=off` to the viewer URL before opening it for review. The tab
remembers this exclusion in session storage across page changes and reloads;
it takes priority over an earlier consent grant. An automated browser exposing
`navigator.webdriver` is also excluded. Local previews and CI requests do not
load the tag. Exercise opt-in behavior with the test transport rather than
sending review traffic to the production property.

References: [manual page views](https://developers.google.com/analytics/devguides/collection/ga4/views),
[GA4 data source](https://docs.cloud.google.com/looker/docs/studio/connect-to-google-analytics).
