# Moving slidesdone.app from Sydney to Mumbai (a new AWS account)

**Status:** proposed on 2026-12-16 and waiting for the owner's approval. Nothing has been created yet.

## Why

- The server costs about half as much in Mumbai: the same server size and disk come to roughly $22.5 a month instead of $39 (on-demand prices checked on 2026-12-16).
- Pages load faster for visitors in India.
- The current account sits inside an AWS Organization whose policy blocks every region except Sydney. So the owner opened a new standalone account: **slidesdone, 187152356053**, profile `mumbai`, region `ap-south-1`. It was checked read-only: it is not in an organization and is empty.

## What there is to move (measured 2026-12-16)

| Item | Where it is now | Size |
|---|---|---|
| Database (Postgres in Docker on the server) | Sydney server disk | about 3 MB compressed |
| Stored files (pictures, logos, uploads) | S3 `slidesdone-test-assets-461415799262` | 116 objects, 122 MB, almost all database backups |
| Secrets (Gemini, Razorpay, Brevo, Unsplash, OAuth…) | Parameter Store `/prompttoppt/test/*`, Sydney | — |
| Docker images | ECR in Sydney | rebuilt by the deploy |
| DNS for slidesdone.app | Route 53 zone in the **old** account; the registrar points at it | — |

Files are read and written through our API by their storage key, never by a direct S3 link. Copying them with the same keys keeps every picture working.

## Plan (each step can be checked before the next one)

### Phase 1: build Mumbai next to Sydney (the live site is untouched)

1. Point our infrastructure files at the new account: region `ap-south-1` and profile `mumbai`, with a separate state file, so the Sydney state is never touched. One `tofu apply` then builds the same setup there:
   - the server (t4g.medium, 20 GB);
   - the fixed IP address;
   - the firewall rules;
   - the two storage buckets;
   - the image registry;
   - backups and snapshots;
   - alarms, the uptime check and the alert e-mail;
   - the deploy user for GitHub.
2. **DNS stays in the old account for now.** The Mumbai stack does not create a second DNS zone yet (see Phase 4).
3. Copy every secret from Sydney's Parameter Store to Mumbai's, by script. The values are never printed or written to a file.
4. Deploy the app to the Mumbai server from the same commit as live. Check it directly on its own IP address.

### Phase 2: rehearsal

5. Copy the database and the stored files to Mumbai, then test the whole site there against a copy of today's data:
   - sign-in;
   - editor;
   - Edit with AI;
   - export;
   - payment test mode;
   - e-mail.

   Nothing public changes.

### Phase 3: the switch (about 20–30 minutes, at a quiet hour the owner chooses)

6. One day before: lower the time-to-live of the slidesdone.app address records to 60 seconds, so the switch spreads in about a minute.
7. In the window:
   1. Stop the Sydney API, so nothing new is written.
   2. Take a final database dump, restore it in Mumbai, and copy the stored files again.
   3. Point `slidesdone.app`, `www`, `api` and `app` at the Mumbai IP address.
8. Check on the live address:
   - Google and Microsoft sign-in (same domain, so nothing changes at Google or Microsoft);
   - the Razorpay webhook (same address);
   - sign-up e-mails (Brevo);
   - AI;
   - pictures;
   - exports;
   - the admin pages.
9. **Rollback** if anything is wrong: point the records back at Sydney, which is still running and unchanged. Anything written in Mumbai in those minutes would have to be copied back by hand. That is why the window is short and quiet.

### Phase 4: tidy up (after a few days of the site running well from Mumbai)

10. Move the DNS zone to the new account:
    1. Create the zone in Mumbai with the same records, including the mail records for DKIM and DMARC.
    2. Change the nameservers at the registrar.
    3. Keep both zones identical until the change has spread (up to 48 hours).
11. GitHub: the owner puts the new deploy user's keys into the repository secrets. From then on, pushes deploy to Mumbai.
12. Remove the Sydney resources with `tofu destroy` on the old state, after a final database backup is saved in Mumbai. Close the old account only when nothing in it is used.

## What the owner does

- Approve this plan and choose the switch window (Phase 3).
- Confirm the alert e-mail subscription that AWS sends.
- Put the new GitHub deploy keys into the repository settings (Phase 4).
- Change the nameservers at the registrar (Phase 4).

## Costs during the move

Both servers run for a few days, about $1–2 a day extra.

The new account is on the AWS Free plan. Upgrade it to the Paid plan before the public launch, as for the old account (memory: the Free plan closes after a time).

## Risks and how they are handled

| Risk | Handling |
|---|---|
| Data written during the switch is lost | The Sydney API is stopped before the final dump; the window is short and at a quiet hour |
| A secret is missing in Mumbai | The copy script lists the names on both sides, and the rehearsal checks every feature |
| The Free plan refuses a service or a size | Found in Phase 1 or 2, before anything public changes |
| DNS mistakes | The DNS zone moves last, separately, with both zones identical during the change |
