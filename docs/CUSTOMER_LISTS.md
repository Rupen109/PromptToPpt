# One deck, many customers

A deck with gaps such as `{Company}` and a list from Excel or CSV give every customer their own version: a PowerPoint file, a private link, or both. Gold (up to 50 customers in a list) and Premium (up to 200); the number is `customersPerList` in the plan data.

## How it works

- **One deck and one list are saved, never copies.** A customer's version is made when it is opened or downloaded, so a change to the deck or the list shows in every version, and nothing counts towards the number of presentations.
- **Gaps.** `{Name}` or `{{Name}}` in any text, table, chart label, speaker note or the title. A gap takes the column with the same name (capitals, spaces and `_` do not matter). `customer_list.mapping` holds only what the person chose: another column, or `null` = leave the text as written.
- **A gap with no column, or an empty cell, is left blank.** Braces are never sent to a customer. A bullet that is empty afterwards is removed.
- **Long names** make the text smaller, down to 60 % of its size (and never below 22 px). What still does not fit is pointed out in Check.
- **Cells are read as Excel shows them** (₹12,00,000, 24 Dec 2026), not as the raw number.
- **Links.** Each customer has their own (`share_link.customer_row_id`), with its own views. The deck's ordinary link and its statistics are separate.
- **A corrected list keeps links that were already sent.** A customer is the same one when the name is the same and is in both lists once. A name that is there twice cannot be told apart, so its links end instead of showing one customer another's offer.

## Where it is

| Part | Place |
|---|---|
| Finding and filling gaps (server and editor use the same code) | `packages/deck-edit/src/personalise.ts` |
| Reading the file (worker thread, size limits) | `services/api/src/sources/list.ts`, `cell-format.ts`, `csv.ts`, `xlsx.ts` |
| Saving, links, versions | `services/api/src/customers/store.ts` |
| Routes | `services/api/src/routes/customers.ts` |
| Editor | `apps/editor/src/components/editor/customers/` |
| Tables | `customer_list`, `customer_row` (migration 0080) |

## Privacy

The list holds other people's details. Only the deck's owner can read it; collaborators get "not found". It is not sent to an AI model. Deleting the list or the deck deletes the rows for good, with their links and views. The privacy page says so.

## Limits

1,000 rows and 60 columns are read, 1,000 characters in a cell; the plan decides how many customers can be saved. Files are made one customer at a time, two at once, 120 a minute; a big download is split into zips of about 200 MB. Not in this version: PDF for each customer, a customer's logo, a customer's own figures in a chart (its words can have gaps).

## Tests

`personalise.test.ts`, `sources/list.test.ts`, `routes/customers.test.ts`, `customers/customers.test.ts` (editor), and `e2e/suites/180-customer-lists.mjs` in a real browser.
