# Swizzled OpenAPI Schema components

Supplements the root `AGENTS.md`. The OpenAPI schema rendering components (`Schema` and `SchemaItem`) are swizzled from `docusaurus-theme-openapi-docs` to add deep-nested permalink support. These live in `src/theme/Schema/index.tsx` and `src/theme/SchemaItem/index.tsx`.

## Why These Components Were Swizzled

The upstream `docusaurus-theme-openapi-docs` plugin renders OpenAPI request/response schemas but provides no way to link directly to individual properties. For deeply nested API schemas, users need shareable URLs that point to a specific field and auto-open all ancestor collapsibles.

## How Deep Nested Hyperlinking Works

Every schema property gets a unique fragment ID built from its full path in the schema tree: `getFragmentId(...keys)` in `src/utils/index.ts` joins the non-empty keys with `-`.

For a schema like `response > payment > details > amount`, the generated IDs are:

- `response-payment` (collapsible header for `payment`)
- `response-payment-details` (collapsible header for `details`)
- `response-payment-details-amount` (leaf property `amount`)

For a oneOf/anyOf schema like `response > payment > [CreditCard] > card_number`, the IDs include the variant label:

- `response-payment` (collapsible header for `payment`)
- `response-payment-CreditCard-card_number` (leaf inside the CreditCard variant)
- `response-payment-BankTransfer-iban` (leaf inside the BankTransfer variant)

## Key Architectural Decisions

**`parentSchemaName` prop accumulation**: The `parentSchemaName` prop carries the accumulated path through the recursive component tree. Each nesting level concatenates its own name before passing it down. **Every** component that renders children must forward `parentSchemaName`:

- `SchemaNode` receives `parentSchemaName` and passes it to `DiscriminatorNode`, `AnyOneOf`, `Properties`, `AdditionalProperties`, `Items`, `SchemaItem`, and through `renderChildren`
- `renderChildren` forwards it to `AnyOneOf`, `Properties`, `AdditionalProperties`, and `Items`
- `AnyOneOf` passes it to `Properties`, `SchemaNode`, `Items`, and `SchemaItem`
- `Properties` passes it to each `SchemaEdge`
- `SchemaEdge` passes it to `SchemaNodeDetails`, `SchemaItem`, or `PropertyDiscriminator`
- `SchemaNodeDetails` **accumulates** via `getFragmentId(parentSchemaName, name)` before passing to its child `SchemaNode` — this is the only place the path grows
- `DiscriminatorNode` passes it to `PropertyDiscriminator`
- `PropertyDiscriminator` passes it to `SchemaNode` and `SchemaEdge`
- `AdditionalProperties` passes it to `SchemaNodeDetails` and `SchemaItem`
- `Items` passes it to `AnyOneOf`, `Properties`, `AdditionalProperties`, `SchemaEdge`, and `SchemaItem`

**Path accumulation happens in two places**:

1. **`SchemaNodeDetails`**: accumulates via `getFragmentId(parentSchemaName, name)` — grows the path when entering a collapsible nested object property.
2. **`AnyOneOf`**: accumulates via `getFragmentId(parentSchemaName, label)` — grows the path when entering a specific oneOf/anyOf variant tab. The `label` is derived from `variant.title || variant.type`. Without this, all variants' children would share identical IDs, making deep links ambiguous.

**Auto-opening ancestor collapsibles**: `SchemaNodeDetails` checks if the URL hash starts with its own prefix (`getFragmentId(schemaType, parentSchemaName, name)`). If it does, the `<Details>` element renders with `open={true}`, ensuring all ancestors of a deep-linked property are expanded on page load.

**Auto-selecting oneOf/anyOf tabs**: `AnyOneOf` computes a `defaultValue` for `SchemaTabs` by checking which variant's prefix matches the URL hash. It uses prefix matching (`hash.startsWith(prefix + "-")`) rather than splitting the hash by `-`, which avoids false matches when labels contain dashes.

**SSR safety**: `window.location.hash` is accessed in `SchemaNodeDetails` and `AnyOneOf` render bodies, so it is guarded with `typeof window !== "undefined"`. The `useLayoutEffect` hooks in `Summary` and `SchemaItem` use Docusaurus's `useIsomorphicLayoutEffect` which is SSR-safe.

## Component Rendering Flow

```
SchemaNode (entry point, exported)
  ├─ DiscriminatorNode → PropertyDiscriminator → DiscriminatorTabs → SchemaNode (recursive)
  ├─ (allOf) → merge → AnyOneOf / Properties / Items
  ├─ (primitive) → SchemaItem (leaf)
  └─ renderChildren()
       ├─ AnyOneOf → SchemaTabs/TabItem → SchemaItem / Properties / SchemaNode (recursive)
       ├─ Properties → SchemaEdge (per property)
       │    ├─ PropertyDiscriminator (discriminated property)
       │    ├─ SchemaNodeDetails → Details + Summary → SchemaNode (recursive)
       │    └─ SchemaItem (leaf)
       ├─ AdditionalProperties → SchemaItem / SchemaNodeDetails
       └─ Items → [array brackets] → AnyOneOf / Properties / SchemaItem
```

- **`SchemaNode`**: Root decision node. Routes based on schema shape (discriminator, allOf, primitive, or delegates to `renderChildren`).
- **`SchemaEdge`**: Per-property router. Decides between `SchemaNodeDetails` (collapsible, for nested objects) and `SchemaItem` (leaf, for primitives). Filters `readOnly`/`writeOnly` based on `schemaType`.
- **`SchemaNodeDetails`**: Wraps nested schemas in a collapsible `<Details>` with a `<Summary>` header containing the anchor link. Accumulates `parentSchemaName` for its children.
- **`SchemaItem`**: Terminal leaf renderer. Displays the property name with anchor link, type, badges (required/deprecated/nullable), description, enum table, default value, and example.
- **`Summary`**: Renders the clickable header for collapsible sections with an anchor link icon.

## Dependencies Added for Hyperlinking

- `@mdi/js` and `@mdi/react`: Material Design Icons, used for the link icon (`mdiLinkVariant`) on each property anchor.

## Modifying These Components

When making changes to the schema rendering:

- Always pass `parentSchemaName` through any new rendering path to maintain deep linking.
- Any new component that renders child `SchemaNode`, `SchemaEdge`, or `SchemaItem` must forward `parentSchemaName`.
- If adding a new tabbed component (like oneOf/anyOf), include the tab label in `parentSchemaName` via `getFragmentId(parentSchemaName, label)` to disambiguate variants. Also compute a `defaultValue` for auto-tab-selection using prefix matching against the URL hash.
- Test with deeply nested schemas (3+ levels) to verify IDs accumulate correctly.
- Run `npm run build` to verify SSR does not crash on `window` access.
