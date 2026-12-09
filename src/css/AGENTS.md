# Colours

Supplements the root `AGENTS.md`. Every colour on the site is a job in **`src/css/colors.css`**: the Ottu brand palette as the new website uses it (new.ottu.com, its stylesheet tokens; Dacian, Public Docs group, 4 Dec 2026). The docs match the website and use only that palette. This applies to every page, developer and business, and to every component.

- **Use the variable for the job, never a hex:** `--ottu-text`, `--ottu-text-secondary`, `--ottu-border`, `--ottu-bg-page`, `--ottu-bg-surface`, `--ottu-link`, `--ottu-button`, `--ottu-success` / `--ottu-error` / `--ottu-warning`, `--ottu-api` and the rest (each is described in the file). Dark mode follows the variables, so a component needs no `[data-theme="dark"]` colour rules.
- **Blue** `#1983BC` (deep `#126A9C` on hover): buttons, active tabs, the selected menu item, step numbers, POST labels (`--ottu-button`, `--ottu-link`, `--ottu-api`). Running-text links are blue with no underline, on every page; on hover and keyboard focus they turn a lighter blue (`--ottu-link-hover`) and get the underline, as the old orange links did (Dacian, 9 Dec 2026, #161111 R29).
- **Charcoal** `#302F37`: headings and text. Secondary text is the website grey `#6B7280`, surfaces light grey `#F4F4F4`, lines `#D9DEE5`.
- **Orange** `#F57D2D` (`--ottu-brand`): graphics, diagram marks and highlight words in big headings. Never small text on white; where orange must carry a label, use the deep orange `#D85F12` (`--ottu-brand-fill`, GET labels, warnings).
- **Red** `#ED2833` for errors and DELETE; **deep pink** `#C2477F` (`--ottu-accent`) for Beta/New badges and PUT labels; **green** `#15803D` for success.
- **Code:** the charcoal `#302F37` panel in both modes (`src/css/brand-code.css`, `--ottu-code-*`), orange keys, no green.
- **A colour that is missing** comes from the website's palette (the list at the top of `colors.css`) and is added to `colors.css` as a new job with light and dark values, never written into a component.
- **Exceptions:** Mermaid diagrams keep their own blue (`src/diagrams/AGENTS.md`), third-party logos keep their colours, `ChatExample`'s AI tool looks (Claude, ChatGPT, Antigravity, terminal) keep the tool's own colours as `--client-*` jobs in `colors.css`, the Checkout SDK embed keeps its own theme (`src/utils/checkoutSdk.ts`), and neutral black shadows and image overlays may stay `rgba` black.

