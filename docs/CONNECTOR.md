# SlidesDone in Claude (and later ChatGPT): how it works, how to switch it on, what to submit

The plan and the decisions behind it: `docs/MCP_PLAN.md`. Code: `services/api/src/connector/`, card: `packages/deck-card/`, help page: `apps/web/app/claude/page.tsx`.

## The tools

| Tool | Does |
|---|---|
| `list_presentations` | Finds decks by words of the title, page by page |
| `get_presentation` | Words, figures and speaker notes (whole), in parts for a long deck |
| `show_presentation` | Shows the slides in the chat (the card) |
| `find_designs`, `list_brand_kits` | Designs for a subject; the person's brand kits |
| `create_presentation`, `copy_presentation` | A new deck from written slides; a copy |
| `update_slides`, `change_design` | Words, slides, order, title; design or brand. Each change is a version to go back to |
| `share_presentation`, `stop_sharing` | View-only link, with an end date if wanted; off again |
| `download_presentation` | PowerPoint (private link, 15 minutes) or PDF (a link that makes it in the editor) |
| `draw_presentation` | For the card only; the assistant never sees it |

Left out on purpose: deleting, folders, inviting people, pictures by web address, our own AI, prices. A refusal never names a plan or offers an upgrade (OpenAI forbids it).

## Switching it on

1. The release is live, with migrations 0077 and 0078.
2. Owner dashboard, Feature flags, `mcp_connector`: switch it on and tick "Only owner accounts". Only admin accounts can connect; everybody else sees nothing.
3. Add `https://api.slidesdone.app/mcp` in Claude (steps: the help page) and try the example prompts below.
4. Untick "Only owner accounts": on for everyone. The help page `/claude` appears by itself about five minutes later, in the sitemap and llms.txt within the hour.

Switching the flag off stops every call at once, with no deploy.
Watching it: owner dashboard, Presentations, "Connected apps" (people, calls, what failed). Failures on our side also reach the error alert.
Keys are cleared about a week after they stop working (`purge.ts`). Limit per person: 60 calls a minute.

## Listing text (Anthropic directory)

- **Name:** SlidesDone
- **One line:** Make, change and share designed presentations from your chat.
- **Description:** SlidesDone turns what you and Claude work out together into a designed presentation. Claude writes the slides; SlidesDone lays them out in a professional design, adds photos from a picture library, and saves the deck in your account. Look at the slides in the chat, correct a slide, add or move one, change the design or use your own brand kit. Then open the deck in the SlidesDone editor, share a view-only link, or get a PowerPoint or PDF file if your account includes it. Every change is kept as a version you can go back to. Claude sees your presentations only after you allow it, cannot delete them, and you can disconnect at any time.
- **Example prompts:**
  1. Make an 8-slide presentation in SlidesDone about our spring safety training for new warehouse staff.
  2. Find my SlidesDone deck "Harbour plan", shorten slide 3 and add a slide with the three risks after slide 5.
  3. Show me light designs that suit a school, then put the deck in the one I choose.
  4. Give me a view-only link to this deck that ends in 7 days.
- **Documentation:** https://slidesdone.app/claude · **Privacy:** https://slidesdone.app/privacy · **Support:** support@slidesdone.app
- **Sign-in:** OAuth 2.1, PKCE (S256), CIMD. Permissions: `decks:read`, `decks:write`.
- **Screenshots (1520 px wide, the card only):** `docs/connector/1-cover.png`, `2-photo.png`, `3-chart.png`
- **Reviewer account (to be made on the live site):** e-mail and password sign-in, no code by e-mail, a plan that includes sharing and download, four sample decks and one brand kit. Give the password only in the submission form, never here.

## Checking it again

- `cd services/api && npx vitest run src/connector` and `cd packages/deck-card && npx vitest run`
- `npx @modelcontextprotocol/inspector --cli <address>/mcp --transport http --method tools/list --strict --header "Authorization: Bearer <token>"`: 0 errors on 24 December 2026 (7 notes about other vendors' schema dialects).
