# Email registration service (staged, not deployed)

The public site links upcoming events to their organizers and will not open its own email form without a live service. This Worker/D1 service has no public roster endpoint. The homepage does not upload engineering files to this or any other service.

## Activation checklist
1. Use an owner-approved Cloudflare account, Worker hostname and private D1 database. Apply the migration. Local test: `node registration-service/test.mjs` from the repository root; it uses local SQLite and a mock outbound email only.
2. Use an owner-approved Resend account and verify its sending domain. Set `RESEND_FROM` to an address on that domain. Put `RESEND_API_KEY` and a randomly generated, at least 32-byte `OTP_HMAC_KEY` in Worker secrets. Never paste real keys in chat, repo files or browser JS.
3. Configure the exact public frontend origin and an approved event with UTC `closesAt` (and optional `opensAt`) in `REG_EVENTS_JSON`. Default empty / disabled. Before enabling production, confirm who can access registration records, retention/deletion for confirmed registrants and the notice shown to participants. Challenges expire after 10 minutes, are cleaned after roughly 24 hours by a cron, and never hold a plaintext OTP.
4. Test with an authorized email address and an explicit small pilot event. Set its `live.registrationApi` to the HTTPS Worker origin and `live.registration` to `open` only after the test succeeds. The form requires both `registrationOpen` and `emailReady` from the Worker; configuration alone is not proof of real delivery.
5. A code proves access to the mailbox, not the legal identity of its owner. Use the external organizer's registration for paid external events; this service does not process payments.

References: [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/), [Cloudflare D1 binding](https://developers.cloudflare.com/d1/worker-api/d1-database/), [Resend domain verification](https://resend.com/docs/dashboard/domains/introduction).
