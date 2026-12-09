# Diagrams

Supplements the root `AGENTS.md`. These rules apply to every diagram, including Mermaid blocks written inside docs pages.

Pick the tool by what the reader does with the diagram (each skill is a `SKILL.md` any agent can follow):

| Need | Use | Skill |
|---|---|---|
| Interactive: focus an actor, click a step, walk a journey (story, sequence, architecture) | React Flow via `src/components/FlowDiagram/`, data files in `src/diagrams/flow/` | `react-flow-diagram` (`.claude/skills/react-flow-diagram/`) |
| Static picture | Inline SVG via `src/components/Diagram/`, files in `src/diagrams/` | `svg-diagram` (`.claude/skills/svg-diagram/`) |
| Quick draft only | Mermaid (rules below) | none |

React Flow diagrams take their colours, fonts and dark mode from the tokens in `src/components/FlowDiagram/styles.module.css` (Ottu design system); a diagram file never sets styling. Their colours come from `src/css/colors.css` (Menna's colour system): orange for requests and Ottu, blue (`#0A78B0`) for replies and the merchant; this differs on purpose from the Mermaid rule below (blue accent), so don't put a Mermaid and a React Flow diagram side by side on one page. Reference page: `/diagrams/react-flow/` (unlisted, excluded from the MCP server).

## Mermaid

Mermaid diagrams are the one exception to the colour system: they keep their own blue accent (decided 4 Dec 2026).

**Monochrome + one accent.** Most nodes are neutral (no fill, gray border). Only the 1-2 key nodes get Ottu blue (`#0B82BE`). Do NOT color every node — a diagram with 7 nodes should have 1-2 colored, not 5-7.

- **Default nodes** — `#FAFAFA` fill, `#BFBFBF` border, `#302F37` text (set via theme config, no classDef needed)
- **Accent** (`#0B82BE`) — the key Ottu service or API the diagram is about (1-2 nodes max)
- **Danger** (`#ED2833`) — genuine risk only: PCI boundary, encryption, failure path (0-1 nodes)
- **Extended palette** (orange, pink, dark) — architecture diagrams only, never in simple workflows

**Full spec** (theme config, classDefs, node shapes and rules): the global Claude Code command `/mermaid` (`~/.claude/commands/mermaid.md`), where installed.
