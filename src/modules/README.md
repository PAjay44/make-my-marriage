# Domain modules

Each module owns its business rules, service entry points, and repositories. Keep dependencies pointed toward exported module services or policies; do not import another module's repository directly. Shared runtime does not mean shared authorization.

| Module            | Owns                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------ |
| `auth`            | Registered-user identity and session workflows; Better Auth integration is deferred. |
| `wedding`         | Wedding creation, settings, lifecycle, and tenant root.                              |
| `membership`      | Wedding membership, event assignments, invitations, roles, and capabilities.         |
| `event`           | Event schedule, venue, visibility, and lifecycle.                                    |
| `task`            | Event-scoped task assignment, status, and due dates.                                 |
| `guest`           | Wedding guest contact records and deduplication.                                     |
| `invitation`      | Event invites, guest capabilities, delivery state, RSVP, and reminders.              |
| `vendor`          | Vendor discovery, booking relationships, and event service details.                  |
| `finance`         | Payment entries, refunds, corrections, balances, and financial audit.                |
| `wedding-website` | Draft, allowlisted public content, publish state, and slug.                          |
| `gallery`         | Event albums, upload lifecycle, photo metadata, and access policy.                   |
| `notification`    | Recipient-scoped in-app notifications and read state.                                |
| `job`             | Durable job lifecycle, claims, retries, and deduplication.                           |

These are ownership boundaries, not a promise that every module is implemented. Confirm proposed data/API details against the documents before coding behavior.
