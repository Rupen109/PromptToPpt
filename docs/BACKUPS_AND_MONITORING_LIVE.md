# What protects the live site (set up 2026-12-08)

The live site is one server (slidesdone.app, AWS Sydney). This page says what really runs today. Older pages (`BACKUP_AND_RESTORE.md`, `PRODUCTION_RELEASE_CHECKLIST.md`) describe the dropped separate production server and are partly out of date.
An organisation policy on this AWS account refuses everything outside Sydney (a bucket in Mumbai, a topic in us-east-1 were both refused), so all of it lives in Sydney.

## Backups

| Layer | What | How often | Kept | Covers |
|---|---|---|---|---|
| Database dump | `infra/compose/backup.sh` → the assets bucket, `db-backups/` | twice a day and before every deploy | 30 days (the bucket is versioned; old versions go after 30 days) | a bad change, a wrong delete |
| Disk snapshot | Amazon Data Lifecycle Manager policy on the server's disk (`infra/tofu/backups.tf`) | daily at 21:00 UTC, weekly on Sundays at 21:30 UTC | 7 daily and 4 weekly | a lost or damaged disk or server |
| Assets bucket versioning | pictures and dumps keep an old version when overwritten or deleted | always | 30 days | an accidental delete of a picture |
| Copy outside AWS | **not set up yet** (the owner's encrypted export pulled to the Mac, or a Cloudflare R2 bucket) | | | the AWS account itself being lost |

**Restore drill, 2026-12-08:** the newest dump (`slidesdone-20261208-1037.sql.gz`) was restored on the server into a scratch database (54 tables, no errors); the row counts matched the live database exactly (17 users, 29 decks, 7 payments, 5 subscriptions, 19 posts, 13,694 AI usage rows); the scratch database was dropped. Repeat monthly and after any change to the backup setup.

If the server is lost: create a volume from the newest snapshot (EC2 → Snapshots), or restore the newest dump into a fresh Postgres (see `BACKUP_AND_RESTORE.md`, "If the database is lost").

## Monitoring

| What | Where | Tells you |
|---|---|---|
| Website, editor and API health address checked every 5 minutes | a small function (`infra/tofu/uptime.tf`) records 1 or 0 as a CloudWatch metric; one alarm per address (two misses in a row, or no data = down) | e-mail to rupenbhimani109@gmail.com |
| Server status checks failing, CPU above 90% for 15 minutes | CloudWatch alarms (`infra/tofu/monitoring.tf`); a failed system check also recovers the instance automatically | the same e-mail |
| Monthly cost | the AWS budget (`slidesdone-monthly`, $80) | e-mail |
| Gemini credit nearly used up, refused, spend high, the backup AI source answering, a burst of server errors, the disk above 85% | the API itself (`services/api/src/alerts`), mailed through Brevo; one mail per kind per cooldown (kept in the database) | e-mail |

**Once, by the owner:** AWS sent a "Confirm subscription" mail to rupenbhimani109@gmail.com. Until you click its link the CloudWatch alarms cannot mail you.

**Gemini credit warning:** Google has no way to read the prepaid balance. After each top-up (and now and then) type the balance shown in Google AI Studio into the dashboard (Cost & margin → Google bill check). The API takes that figure, subtracts what the usage ledger has spent since (at the measured coverage), and e-mails when the estimate falls below ₹100 (`ALERT_GEMINI_MIN_INR`). Without a reading there is no estimate. Separately, the moment Google answers "credit used up" (402) or refuses the key, the owner is mailed at once.

Settings (all optional): `OWNER_ALERT_EMAIL` (default: the first admin account), `ALERT_GEMINI_MIN_INR` (100), `ALERT_DISK_PCT` (85).
