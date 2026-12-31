# W.U.C.O Ireland analytics

## Design and privacy boundary

The website already uses Google Tag Manager (`GTM-5KGM532L`) with the GA4
property `G-RZDE2ZNT5E`. This implementation **does not add another Google
script**. `lib/analytics.ts` sends consent-gated `gtag` commands to the
existing GTM data layer.

Nothing is sent until a visitor accepts Analytics in the cookie banner.
Analytics is disabled and GA cookies are removed on withdrawal. Portal/admin,
password-reset, club-onboarding and ranking-share routes are excluded. Never
add form values, search text, fighter names, email addresses, phone numbers,
medical data, dates of birth, uploads, tokens, or private IDs to event
parameters.

Public detail routes are normalised before page tracking: for example,
`/fighters/123` becomes `/fighters/profile`. Club names/slugs are only sent
for the public club profile event.

## Events sent by the site

| Event | When | Parameters |
| --- | --- | --- |
| `page_view` | Each public route visit, including client navigation/history | `page_name`, `page_path`, `previous_page`, `entry_page`, `navigation_method` |
| `page_time_spent` | Leaving a public route or withdrawing consent | `page_path`, `duration_seconds` |
| `navigation_click` | Header, footer, mobile-menu navigation link | `menu_item`, `source_page`, `destination_page`, `menu_location` |
| `scroll_depth` | First 25/50/75/90% scroll per route | `percent_scrolled`, `page_path` |
| `outbound_link_click` | Public external HTTP(S) link | `link_domain`, `link_location` |
| `file_download` | Link to a recognised downloadable file | `file_type` |
| `site_search` | Header or search-page search submission | `search_location` (never the search term) |
| `rankings_view` | Rankings page view | `page_path` |
| `rankings_category_select` | Discipline selection | `discipline` |
| `rankings_filter` | Discipline selection | `filter_type` |
| `rankings_fighter_click` | Fighter selected from rankings | `ranking_division`, `ranking_position` |
| `clubs_view` | Clubs listing view | `page_path` |
| `club_profile_view` | Public club page view | `club_slug`, `club_name` |
| `club_filter` | Club-page tab selection | `filter_type`, `filter_value` |
| `club_website_click` | Club external website click | `club_slug` |
| `club_contact_click` | Public club purchase/contact-style action | `club_slug`, `contact_type` |
| `events_view` | Events listing view | `page_path` |
| `event_details_view` | Public event detail view | `event_id`, `event_status` |
| `event_registration_click` | Fighter chooses Register interest | `event_id` |
| `registration_started` | Registration first step is reached | `registration_step` |
| `registration_step` | Registration steps 2–4 are reached | `registration_step` |
| `registration_validation_failed` | Client validation blocks the next step | `error_category` |
| `registration_completed` | Server action confirms the application | `registration_method` |
| `login_completed` | NextAuth confirms credentials, immediately before private-portal redirect | `login_method` |
| `login_failed` | Login server action returns an anonymous failure | `error_category` |
| `not_found_view` | Public 404 view | none |

GA4 automatically supplies `device_category`; it does not need to be sent as a
custom parameter. `login_completed` is emitted on the public sign-in page
only after server confirmation and immediately before the redirect. No portal
page view or private account activity is measured.

The following requested interactions do not exist in the current public UI,
so no events are manufactured for them: club search/county/location filters,
ranking pagination or text search, event previous/upcoming filters, ticket
links, event sharing, club map links, and club contact buttons. Add tracking
only when those controls are genuinely built.

## GTM configuration

The existing container must already contain a **Google tag** using measurement
ID `G-RZDE2ZNT5E` (active users prove the base connection works). Do not add a
second base tag or a Custom HTML GA script.

1. Open GTM → **Tags** → the existing Google tag. Confirm its measurement ID
   is `G-RZDE2ZNT5E` and that it fires on Initialization/All Pages only after
   the website's consent update. Keep its automatic page view disabled if it
   exists; the app sends exactly one controlled `page_view` itself.
2. In the Google tag, open **Event Settings** (or Configuration settings) and
   ensure it consumes `gtag`/data-layer event commands. No separate GTM Custom
   Event tag is needed for the events listed above.
3. In GA4 Admin → Data streams → Web → Enhanced measurement, turn off Page
   views, Scrolls, Outbound clicks, Site search, Form interactions and File
   downloads. The application sends privacy-reviewed versions of these; leaving
   GA4 Enhanced Measurement on would duplicate events.
4. Use GTM Preview before publishing. Publish only after the checks below pass.

If the existing container instead uses a custom GA4 Event tag per event,
create one **Custom Event** trigger for each event name above and attach it to
one GA4 Event tag. Set Event Name to `{{Event}}`; add only the matching data
layer variables from the Parameters column. Do not create variables for search
terms, form fields, titles from the DOM, URLs with query strings, or user data.

## GA4 custom dimensions

Create these event-scoped custom dimensions (text unless stated otherwise):

`page_name`, `page_path`, `previous_page`, `entry_page`, `navigation_method`,
`menu_item`, `source_page`, `destination_page`, `menu_location`,
`link_domain`, `link_location`, `file_type`, `search_location`, `discipline`,
`filter_type`, `filter_value`, `ranking_division`, `club_slug`, `club_name`,
`contact_type`, `event_status`, `error_category`, `registration_method`,
`login_method`.

Create these event-scoped dimensions as integer: `duration_seconds`,
`percent_scrolled`, `ranking_position`, `event_id`, `registration_step`.

`device_category` is built into GA4. Register only dimensions you expect to
report on; GA4 has limits.

## Funnel and path exploration

For a registration funnel, create a GA4 Explore → Funnel exploration with:

1. `registration_started`
2. `registration_step` where `registration_step = 2`
3. `registration_step` where `registration_step = 3`
4. `registration_step` where `registration_step = 4`
5. `registration_completed`

Use an open funnel to see entrants at each step and break down by built-in
device category or `navigation_method`. Do not use a user identifier.

For navigation, create Path exploration starting from `page_view` or
`navigation_click`; use `page_path` and `destination_page` as node dimensions.
For content engagement, use `page_time_spent` and `scroll_depth` with
`page_path`.

## Local testing

1. Start `npm run dev`, open the local public site and reject cookies. In
   DevTools Network, there must be no `googletagmanager.com` request and no
   `dataLayer` events.
2. Accept analytics, then use GTM Preview/Tag Assistant. Check one
   `page_view` per route transition, with sanitised paths, including browser
   Back and Forward. Check that `navigation_click` fires once for header,
   footer and mobile-menu links.
3. Exercise a rankings discipline filter, an event registration-interest
   click, a public club website link, search submission and registration
   validation. Verify their event names/parameters in Tag Assistant.
4. In GA4 DebugView, enable debug mode through GTM Preview and check the same
   events. Realtime can take several minutes; DebugView is the faster test.
5. Withdraw consent in Cookie settings. Confirm GA cookies are removed, the
   page reloads, and no later events are delivered.

No deployment, container publication, production data push, or GA4
configuration change is performed by this code change.
