import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/**
 * Creating a sidebar enables you to:
 - create an ordered group of docs
 - render a sidebar for each doc of that group
 - provide next/previous navigation

 The sidebars can be generated from the filesystem, or explicitly defined here.

 Create as many sidebars as you want.
 */
const sidebars: SidebarsConfig = {
  // Main sidebar for overview and quick start
  mainSidebar: [
    {
      type: "category",
      label: "Overview",
      link: { type: "doc", id: "overview/about" },
      items: ["overview/about", "overview/architecture"],
    },
    {
      type: "category",
      label: "Glossary & Resources",
      link: { type: "doc", id: "glossary/index" },
      items: ["glossary/index", "resources/index"],
    },
  ],

  // Developer-focused sidebar
  developerSidebar: [
    {
      type: "category",
      label: "Developers",
      link: { type: "doc", id: "developers/index" },
      items: [
        {
          type: "category",
          label: "Getting Started",
          link: { type: "doc", id: "developers/getting-started/index" },
          items: [
            {
              type: "doc",
              id: "developers/getting-started/index",
              label: "Quickstart",
            },
            {
              type: "doc",
              id: "developers/getting-started/authentication",
              label: "Authentication",
            },
            {
              type: "doc",
              id: "developers/getting-started/api-fundamentals",
              label: "API Fundamentals",
            },
          ],
        },
        {
          type: "category",
          label: "Payments",
          link: { type: "doc", id: "developers/payments/index" },
          items: [
            { type: "doc", id: "developers/payments/index", label: "Overview" },
            {
              type: "doc",
              id: "developers/payments/payment-journey",
              label: "Payment Journey",
            },
            {
              type: "category",
              label: "Checkout API",
              link: { type: "doc", id: "developers/payments/checkout-api" },
              items: [
                {
                  type: "link",
                  label: "Create a new Payment Transaction",
                  href: "/developers/payments/checkout-api#api-create-a-new-payment-transaction",
                },
                {
                  type: "link",
                  label: "Retrieve Payment Transaction",
                  href: "/developers/payments/checkout-api#api-retrieve-payment-transaction",
                },
                {
                  type: "link",
                  label: "Update Payment Transaction",
                  href: "/developers/payments/checkout-api#api-update-payment-transaction",
                },
                {
                  type: "link",
                  label: "Upload Attachment",
                  href: "/developers/payments/checkout-api#upload-attachment",
                },
                {
                  type: "link",
                  label: "One-Step Checkout",
                  href: "/developers/payments/checkout-api#one-step-checkout",
                },
                {
                  type: "link",
                  label: "FAQ",
                  href: "/developers/payments/checkout-api#faq",
                },
              ],
            },
            {
              type: "category",
              label: "Payment Status Query",
              link: { type: "doc", id: "developers/payments/psq" },
              items: [
                {
                  type: "link",
                  label: "When to Use",
                  href: "/developers/payments/psq#when-to-use",
                },
                {
                  type: "link",
                  label: "Setup",
                  href: "/developers/payments/psq#setup",
                },
                {
                  type: "link",
                  label: "Guide",
                  href: "/developers/payments/psq#guide",
                },
                {
                  type: "link",
                  label: "Sync a payment",
                  href: "/developers/payments/psq#step-by-step",
                  className: "sidebar-sub-item",
                },
                {
                  type: "link",
                  label: "Find a payment by order number",
                  href: "/developers/payments/psq#find-by-order-number",
                  className: "sidebar-sub-item",
                },
                {
                  type: "link",
                  label: "Send the result to your webhook",
                  href: "/developers/payments/psq#notify",
                  className: "sidebar-sub-item",
                },
                {
                  type: "link",
                  label: "Testing",
                  href: "/developers/payments/psq#testing",
                },
                {
                  type: "link",
                  label: "Troubleshooting",
                  href: "/developers/payments/psq#troubleshooting",
                },
                {
                  type: "link",
                  label: "API Reference",
                  href: "/developers/payments/psq#api-reference",
                },
                {
                  type: "link",
                  label: "Endpoints",
                  href: "/developers/payments/psq#endpoints",
                  className: "sidebar-sub-item",
                },
                {
                  type: "link",
                  label: "The payment object",
                  href: "/developers/payments/psq#payment-object",
                  className: "sidebar-sub-item",
                },
                {
                  type: "link",
                  label: "The list object",
                  href: "/developers/payments/psq#list-object",
                  className: "sidebar-sub-item",
                },
                {
                  type: "link",
                  label: "FAQ",
                  href: "/developers/payments/psq#faq",
                },
              ],
            },
            {
              type: "category",
              label: "Payment Methods",
              link: { type: "doc", id: "developers/payments/payment-methods" },
              items: [
                {
                  type: "link",
                  label: "When to Use",
                  href: "/developers/payments/payment-methods#when-to-use",
                },
                {
                  type: "link",
                  label: "Guide",
                  href: "/developers/payments/payment-methods#guide",
                },
                {
                  type: "link",
                  label: "API Reference",
                  href: "/developers/payments/payment-methods#api-reference",
                },
                {
                  type: "link",
                  label: "Best Practices",
                  href: "/developers/payments/payment-methods#best-practices",
                },
                {
                  type: "link",
                  label: "FAQ",
                  href: "/developers/payments/payment-methods#faq",
                },
              ],
            },
            {
              type: "category",
              label: "Native Payments",
              link: { type: "doc", id: "developers/payments/native-payments" },
              items: [
                {
                  type: "link",
                  label: "When to Use",
                  href: "/developers/payments/native-payments#when-to-use",
                },
                {
                  type: "link",
                  label: "Setup",
                  href: "/developers/payments/native-payments#setup",
                },
                {
                  type: "link",
                  label: "Guide",
                  href: "/developers/payments/native-payments#guide",
                },
                {
                  type: "link",
                  label: "API Reference",
                  href: "/developers/payments/native-payments#api-reference",
                },
                {
                  type: "link",
                  label: "FAQ",
                  href: "/developers/payments/native-payments#faq",
                },
              ],
            },
            {
              type: "category",
              label: "Loyalty",
              link: { type: "doc", id: "developers/payments/loyalty" },
              items: [
                {
                  type: "link",
                  label: "How it works",
                  href: "/developers/payments/loyalty#overview",
                },
                {
                  type: "link",
                  label: "When to Use",
                  href: "/developers/payments/loyalty#when-to-use",
                },
                {
                  type: "link",
                  label: "Setup",
                  href: "/developers/payments/loyalty#setup",
                },
                {
                  type: "link",
                  label: "Guide",
                  href: "/developers/payments/loyalty#guide",
                },
                {
                  type: "link",
                  label: "Refund and Points Return",
                  href: "/developers/payments/loyalty#refund-points",
                },
                {
                  type: "link",
                  label: "API Reference",
                  href: "/developers/payments/loyalty#api-reference",
                },
                {
                  type: "link",
                  label: "Best Practices",
                  href: "/developers/payments/loyalty#best-practices",
                },
                {
                  type: "link",
                  label: "FAQ",
                  href: "/developers/payments/loyalty#faq",
                },
              ],
            },
            {
              type: "category",
              label: "Checkout SDK",
              link: {
                type: "doc",
                id: "developers/payments/checkout-sdk/index",
              },
              items: [
                {
                  type: "category",
                  label: "Web",
                  link: {
                    type: "doc",
                    id: "developers/payments/checkout-sdk/web",
                  },
                  items: [
                    {
                      type: "link",
                      label: "Live Demo",
                      href: "/developers/payments/checkout-sdk/web#live-demo",
                    },
                  ],
                },
                {
                  type: "category",
                  label: "iOS",
                  items: [
                    {
                      type: "doc",
                      id: "developers/payments/checkout-sdk/ios-first-developer-journey",
                      label: "First Developer Journey",
                    },
                    {
                      type: "doc",
                      id: "developers/payments/checkout-sdk/ios",
                      label: "Full Documentation",
                    },
                  ],
                },
                {
                  type: "category",
                  label: "Android",
                  items: [
                    {
                      type: "doc",
                      id: "developers/payments/checkout-sdk/android-first-developer-journey",
                      label: "First Developer Journey",
                    },
                    {
                      type: "doc",
                      id: "developers/payments/checkout-sdk/android",
                      label: "Full Documentation",
                    },
                  ],
                },
                {
                  type: "category",
                  label: "Flutter",
                  items: [
                    {
                      type: "doc",
                      id: "developers/payments/checkout-sdk/flutter-first-developer-journey",
                      label: "First Developer Journey",
                    },
                    {
                      type: "doc",
                      id: "developers/payments/checkout-sdk/flutter",
                      label: "Full Documentation",
                    },
                  ],
                },
              ],
            },
            {
              type: "category",
              label: "Sandbox & Test Cards",
              link: { type: "doc", id: "developers/payments/sandbox" },
              items: [
                {
                  type: "category",
                  label: "Ottu Sandbox",
                  link: {
                    type: "doc",
                    id: "developers/payments/ottu-sandbox",
                  },
                  items: [
                    {
                      type: "link",
                      label: "When to Use",
                      href: "/developers/payments/ottu-sandbox#when-to-use",
                    },
                    {
                      type: "link",
                      label: "Setup",
                      href: "/developers/payments/ottu-sandbox#setup",
                    },
                    {
                      type: "link",
                      label: "Guide",
                      href: "/developers/payments/ottu-sandbox#guide",
                    },
                    {
                      type: "link",
                      label: "API Reference",
                      href: "/developers/payments/ottu-sandbox#api-reference",
                    },
                    {
                      type: "link",
                      label: "Best Practices",
                      href: "/developers/payments/ottu-sandbox#best-practices",
                    },
                    {
                      type: "link",
                      label: "FAQ",
                      href: "/developers/payments/ottu-sandbox#faq",
                    },
                  ],
                },
              ],
            },
            {
              type: "doc",
              id: "developers/payments/payment-object",
              label: "Payment Object",
            },
          ],
        },
        {
          type: "category",
          label: "M-Wallet",
          link: { type: "doc", id: "developers/payments/wallet/index" },
          items: [
            {
              type: "link",
              label: "When to Use",
              href: "/developers/payments/wallet#when-to-use",
            },
            {
              type: "link",
              label: "Guide",
              href: "/developers/payments/wallet#guide",
            },
            {
              type: "link",
              label: "Live Demo",
              href: "/developers/payments/wallet#live-demo",
            },
            {
              type: "link",
              label: "API Reference",
              href: "/developers/payments/wallet#api-reference",
            },
            {
              type: "link",
              label: "Best Practices",
              href: "/developers/payments/wallet#best-practices",
            },
            {
              type: "link",
              label: "FAQ",
              href: "/developers/payments/wallet#faq",
            },
          ],
        },
        {
          type: "category",
          label: "AutoPay",
          link: { type: "doc", id: "developers/payments/autopay/index" },
          items: [
            {
              type: "link",
              label: "When to Use",
              href: "/developers/payments/autopay#when-to-use",
            },
            {
              type: "link",
              label: "Setup",
              href: "/developers/payments/autopay#setup",
            },
            {
              type: "link",
              label: "Guide",
              href: "/developers/payments/autopay#guide",
            },
            {
              type: "link",
              label: "Live Demo",
              href: "/developers/payments/autopay#live-demo",
            },
            {
              type: "category",
              label: "Use Cases",
              customProps: { targetHref: "/developers/payments/autopay#use-cases" },
              collapsed: true,
              items: [
                {
                  type: "link",
                  label: "First payment",
                  href: "/developers/payments/autopay#first-payment-and-activation",
                },
                {
                  type: "link",
                  label: "Retries & Dunning",
                  href: "/developers/payments/autopay#retries-and-dunning",
                },
                {
                  type: "link",
                  label: "Notifications",
                  href: "/developers/payments/autopay#notifications",
                },
                {
                  type: "link",
                  label: "Self-Service Page",
                  href: "/developers/payments/autopay#customer-self-service-page",
                },
                {
                  type: "link",
                  label: "Payment outcomes",
                  href: "/developers/payments/autopay#payment-outcomes",
                },
                {
                  type: "link",
                  label: "Canceling",
                  href: "/developers/payments/autopay#canceling",
                },
                {
                  type: "link",
                  label: "Webhook events",
                  href: "/developers/payments/autopay#webhook-events",
                },
              ],
            },
            {
              type: "link",
              label: "Testing",
              href: "/developers/payments/autopay#testing",
            },
            {
              type: "link",
              label: "Troubleshooting",
              href: "/developers/payments/autopay#troubleshooting",
            },
            {
              type: "category",
              label: "API Reference",
              customProps: { targetHref: "/developers/payments/autopay#api-reference" },
              collapsed: true,
              items: [
                {
                  type: "link",
                  label: "Subscription object",
                  href: "/developers/payments/autopay#subscription-object",
                },
                {
                  type: "link",
                  label: "Status",
                  href: "/developers/payments/autopay#subscription-states",
                },
                {
                  type: "link",
                  label: "Errors",
                  href: "/developers/payments/autopay#errors",
                },
              ],
            },
            {
              type: "link",
              label: "Limits",
              href: "/developers/payments/autopay#limits",
            },
            {
              type: "link",
              label: "Best Practices",
              href: "/developers/payments/autopay#best-practices",
            },
            {
              type: "link",
              label: "FAQ",
              href: "/developers/payments/autopay#faq",
            },
          ],
        },
        {
          type: "category",
          label: "Operations",
          link: { type: "doc", id: "developers/operations" },
          items: [
            {
              type: "link",
              label: "When to Use",
              href: "/developers/operations#when-to-use",
            },
            {
              type: "link",
              label: "Setup",
              href: "/developers/operations#setup",
            },
            {
              type: "link",
              label: "Guide",
              href: "/developers/operations#guide",
            },
            {
              type: "link",
              label: "Refund a payment",
              href: "/developers/operations#step-by-step",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Refund results",
              href: "/developers/operations#refund-results",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Idempotency",
              href: "/developers/operations#idempotency",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Cancel, expire and delete",
              href: "/developers/operations#cancel-expire-delete",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Testing",
              href: "/developers/operations#testing",
            },
            {
              type: "link",
              label: "Troubleshooting",
              href: "/developers/operations#troubleshooting",
            },
            {
              type: "link",
              label: "API Reference",
              href: "/developers/operations#api-reference",
            },
            {
              type: "link",
              label: "Endpoints",
              href: "/developers/operations#endpoints",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "The answer",
              href: "/developers/operations#the-answer",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "FAQ",
              href: "/developers/operations#faq",
            },
          ],
        },
        {
          type: "category",
          label: "Cards & Tokenization",
          link: { type: "doc", id: "developers/cards-and-tokens/index" },
          items: [
            {
              type: "doc",
              id: "developers/cards-and-tokens/index",
              label: "Overview",
            },
            {
              type: "doc",
              id: "developers/cards-and-tokens/tokenization",
              label: "Tokenization",
            },
            {
              type: "category",
              label: "User Cards",
              link: {
                type: "doc",
                id: "developers/cards-and-tokens/user-cards",
              },
              items: [
                {
                  type: "link",
                  label: "When to Use",
                  href: "/developers/cards-and-tokens/user-cards#when-to-use",
                },
                {
                  type: "link",
                  label: "Setup",
                  href: "/developers/cards-and-tokens/user-cards#setup",
                },
                {
                  type: "link",
                  label: "Guide",
                  href: "/developers/cards-and-tokens/user-cards#guide",
                },
                {
                  type: "link",
                  label: "API Reference",
                  href: "/developers/cards-and-tokens/user-cards#api-reference",
                },
                {
                  type: "link",
                  label: "FAQ",
                  href: "/developers/cards-and-tokens/user-cards#faq",
                },
              ],
            },
            {
              type: "category",
              label: "Recurring Payments",
              link: {
                type: "doc",
                id: "developers/cards-and-tokens/recurring-payments",
              },
              items: [
                {
                  type: "link",
                  label: "When to Use",
                  href: "/developers/cards-and-tokens/recurring-payments#when-to-use",
                },
                {
                  type: "link",
                  label: "Setup",
                  href: "/developers/cards-and-tokens/recurring-payments#setup",
                },
                {
                  type: "link",
                  label: "Guide",
                  href: "/developers/cards-and-tokens/recurring-payments#guide",
                },
                {
                  type: "link",
                  label: "Live Demo",
                  href: "/developers/cards-and-tokens/recurring-payments#live-demo",
                },
                {
                  type: "link",
                  label: "API Reference",
                  href: "/developers/cards-and-tokens/recurring-payments#api-reference",
                },
                {
                  type: "link",
                  label: "Best Practices",
                  href: "/developers/cards-and-tokens/recurring-payments#best-practices",
                },
                {
                  type: "link",
                  label: "FAQ",
                  href: "/developers/cards-and-tokens/recurring-payments#faq",
                },
              ],
            },
          ],
        },
        {
          type: "category",
          label: "Invoices",
          link: { type: "doc", id: "developers/invoices" },
          items: [
            {
              type: "link",
              label: "When to Use",
              href: "/developers/invoices#when-to-use",
            },
            {
              type: "link",
              label: "Setup",
              href: "/developers/invoices#setup",
            },
            {
              type: "link",
              label: "Guide",
              href: "/developers/invoices#guide",
            },
            {
              type: "link",
              label: "API Reference",
              href: "/developers/invoices#api-reference",
            },
            {
              type: "link",
              label: "Best Practices",
              href: "/developers/invoices#best-practices",
            },
            { type: "link", label: "FAQ", href: "/developers/invoices#faq" },
          ],
        },
        {
          type: "category",
          label: "Webhooks & Events",
          link: { type: "doc", id: "developers/webhooks/index" },
          items: [
            {
              type: "link",
              label: "When to Use",
              href: "/developers/webhooks#when-to-use",
            },
            {
              type: "link",
              label: "Setup",
              href: "/developers/webhooks#setup",
            },
            {
              type: "link",
              label: "Admin setup",
              href: "/developers/webhooks#admin-setup",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Settings",
              href: "/developers/webhooks#settings",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Guide",
              href: "/developers/webhooks#guide",
            },
            {
              type: "link",
              label: "Delivery and retries",
              href: "/developers/webhooks#delivery-and-retries",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Confirm a payment",
              href: "/developers/webhooks#confirm-a-payment",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Match a payment or refund",
              href: "/developers/webhooks#match-a-payment-or-refund",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Testing",
              href: "/developers/webhooks#testing",
            },
            {
              type: "link",
              label: "Troubleshooting",
              href: "/developers/webhooks#troubleshooting",
            },
            {
              type: "link",
              label: "API Reference",
              href: "/developers/webhooks#api-reference",
            },
            {
              type: "link",
              label: "The event object",
              href: "/developers/webhooks#envelope",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Events",
              href: "/developers/webhooks#catalogue",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "FAQ",
              href: "/developers/webhooks#faq",
            },
            {
              type: "doc",
              id: "developers/webhooks/reference",
              label: "Webhooks Reference",
            },
            {
              type: "link",
              label: "Where events go",
              href: "/developers/webhooks/reference#where-events-go",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Send one plugin's payments to its own URL",
              href: "/developers/webhooks/reference#plugin-setup",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Workflow",
              href: "/developers/webhooks/reference#workflow",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "The request",
              href: "/developers/webhooks/reference#request",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "The event object",
              href: "/developers/webhooks/reference#envelope",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Every payment event",
              href: "/developers/webhooks/reference#catalogue",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Every subscription event",
              href: "/developers/webhooks/reference#subscription-events",
              className: "sidebar-sub-item",
            },
            {
              type: "link",
              label: "Order and unknown events",
              href: "/developers/webhooks/reference#ordering",
              className: "sidebar-sub-item",
            },
            {
              type: "doc",
              id: "developers/webhooks/migrate-to-v3",
              label: "Migrate to v3",
            },
          ],
        },
        {
          type: "category",
          label: "Notifications",
          link: { type: "doc", id: "developers/notifications" },
          items: [
            {
              type: "link",
              label: "When to Use",
              href: "/developers/notifications#when-to-use",
            },
            {
              type: "link",
              label: "Setup",
              href: "/developers/notifications#setup",
            },
            {
              type: "link",
              label: "Guide",
              href: "/developers/notifications#guide",
            },
            {
              type: "link",
              label: "API Reference",
              href: "/developers/notifications#api-reference",
            },
            {
              type: "link",
              label: "Best Practices",
              href: "/developers/notifications#best-practices",
            },
            {
              type: "link",
              label: "FAQ",
              href: "/developers/notifications#faq",
            },
          ],
        },
        {
          type: "category",
          label: "Reports",
          link: { type: "doc", id: "developers/reports" },
          items: [
            {
              type: "link",
              label: "When to Use",
              href: "/developers/reports#when-to-use",
            },
            { type: "link", label: "Setup", href: "/developers/reports#setup" },
            { type: "link", label: "Guide", href: "/developers/reports#guide" },
            {
              type: "link",
              label: "API Reference",
              href: "/developers/reports#api-reference",
            },
            {
              type: "link",
              label: "Best Practices",
              href: "/developers/reports#best-practices",
            },
            { type: "link", label: "FAQ", href: "/developers/reports#faq" },
          ],
        },
        {
          type: "category",
          label: "Reference",
          link: { type: "doc", id: "developers/reference/v3-errors" },
          items: [
            {
              type: "doc",
              id: "developers/reference/v3-errors",
              label: "Error Reference",
            },
            {
              type: "doc",
              id: "developers/reference/payment-states",
              label: "Payment States",
            },
            {
              type: "doc",
              id: "developers/webhooks/pg-params",
              label: "Connector Params",
            },
            {
              type: "category",
              label: "Verify Signatures",
              link: { type: "doc", id: "developers/webhooks/verify-signatures" },
              items: [
                {
                  type: "link",
                  label: "Which signature",
                  href: "/developers/webhooks/verify-signatures#which-signature",
                },
                {
                  type: "link",
                  label: "The Ottu-Signature header",
                  href: "/developers/webhooks/verify-signatures#ottu-signature-header",
                },
                {
                  type: "link",
                  label: "Verify v2",
                  href: "/developers/webhooks/verify-signatures#verify-v2",
                },
                {
                  type: "link",
                  label: "Test vectors",
                  href: "/developers/webhooks/verify-signatures#test-vectors",
                },
                {
                  type: "link",
                  label: "Raw-body recipes",
                  href: "/developers/webhooks/verify-signatures#raw-body-recipes",
                },
                {
                  type: "link",
                  label: "Sign API",
                  href: "/developers/webhooks/verify-signatures#sign-api",
                },
                {
                  type: "link",
                  label: "The signature field",
                  href: "/developers/webhooks/verify-signatures#where-signatures-appear",
                },
              ],
            },
            {
              type: "doc",
              id: "developers/reference/checkout-status-codes",
              label: "Checkout Status Codes",
            },
            {
              type: "doc",
              id: "developers/reference/api-key-permissions",
              label: "API Key Permissions",
            },
          ],
        },
      ],
    },
  ],

  // Business user-focused sidebar
  businessSidebar: [
    {
      // Root category mirrors `developerSidebar`'s "Developers" wrapper so
      // nested categories indent one level deeper. The cumulative left
      // margin produces the tree visual (and the active-path indent guide)
      // that the wallet category previously lacked. Clicking the header
      // takes you to the business landing — same destination the previous
      // standalone "Getting Started" entry pointed at.
      type: "category",
      label: "Business",
      link: { type: "doc", id: "business/index" },
      items: [
        {
          type: "category",
          label: "Payments",
          collapsible: true,
          collapsed: false,
          items: [
            "business/payments/gateways",
            "business/payments/cybersource-jwt-mle",
            "business/payments/routing",
            "business/payments/currencies",
            {
              type: "category",
              label: "Payment Services",
              link: { type: "doc", id: "business/payments/services/index" },
              items: [
                "business/payments/services/apple-pay-google-pay",
                {
                  type: "category",
                  label: "Apple Pay",
                  link: {
                    type: "doc",
                    id: "business/payments/services/apple-pay/index",
                  },
                  items: [
                    "business/payments/services/apple-pay/setup-mpgs",
                    "business/payments/services/apple-pay/setup-cybersource",
                  ],
                },
                "business/payments/services/samsung-wallet",
              ],
            },
          ],
        },
        {
          type: "category",
          label: "Payment Management",
          link: { type: "doc", id: "business/payment-management/index" },
          items: [
            "business/payment-management/search-and-filter",
            "business/payment-management/export-transactions",
            "business/payment-management/deleted-transactions",
            "business/payment-management/settlements",
            "business/payment-management/transaction-insights",
            "business/payment-management/transaction-states",
            "business/payment-management/notifications-timing",
          ],
        },
        {
          type: "category",
          label: "M-Wallet",
          link: { type: "doc", id: "business/wallet/index" },
          items: [
            {
              type: "link",
              label: "Why use M-Wallet",
              href: "/business/wallet#why-use-wallet",
            },
            {
              type: "link",
              label: "How it works",
              href: "/business/wallet#how-it-works",
            },
            {
              type: "link",
              label: "Refund to M-Wallet",
              href: "/business/wallet#refund-to-wallet",
            },
            {
              type: "link",
              label: "M-Wallet at Checkout",
              href: "/business/wallet#wallet-at-checkout",
            },
            {
              type: "link",
              label: "How fees are charged",
              href: "/business/wallet#how-fees-are-charged",
            },
            {
              type: "link",
              label: "M-Wallet Reporting",
              href: "/business/wallet#wallet-reporting",
            },
            {
              type: "link",
              label: "Reconciliation",
              href: "/business/wallet#reconciliation",
            },
            {
              type: "link",
              label: "Exporting",
              href: "/business/wallet#exporting",
            },
            {
              type: "link",
              label: "Things to know",
              href: "/business/wallet#things-to-know",
            },
            {
              type: "link",
              label: "FAQ",
              href: "/business/wallet#faq",
            },
          ],
        },
        {
          type: "category",
          label: "AutoPay",
          link: { type: "doc", id: "business/autopay/index" },
          items: [
            {
              type: "link",
              label: "Why use AutoPay",
              href: "/business/autopay#why-use-autopay",
            },
            {
              type: "link",
              label: "How it works",
              href: "/business/autopay#how-it-works",
            },
            {
              type: "link",
              label: "Setting up AutoPay",
              href: "/business/autopay#setting-up-autopay",
            },
            {
              type: "link",
              label: "What your customer sees",
              href: "/business/autopay#what-your-customer-sees",
            },
            {
              type: "link",
              label: "When a payment fails",
              href: "/business/autopay#when-a-payment-fails",
            },
            {
              type: "link",
              label: "Lifecycle and billing cycles",
              href: "/business/autopay#lifecycle-and-billing-cycles",
            },
            {
              type: "link",
              label: "Limits",
              href: "/business/autopay#limits",
            },
            {
              type: "link",
              label: "FAQ",
              href: "/business/autopay#faq",
            },
            {
              type: "link",
              label: "What's Next?",
              href: "/business/autopay#whats-next",
            },
          ],
        },
        {
          type: "category",
          label: "Loyalty",
          link: { type: "doc", id: "business/loyalty/index" },
          items: [
            {
              type: "link",
              label: "Why use Loyalty",
              href: "/business/loyalty#why-use-loyalty",
            },
            {
              type: "link",
              label: "How it works",
              href: "/business/loyalty#how-it-works",
            },
            {
              type: "link",
              label: "Supported providers",
              href: "/business/loyalty#supported-providers",
            },
            {
              type: "link",
              label: "What the reward is calculated on",
              href: "/business/loyalty#what-the-reward-is-calculated-on",
            },
            {
              type: "link",
              label: "Earning vs. redeeming",
              href: "/business/loyalty#earning-vs-redeeming",
            },
            {
              type: "link",
              label: "When a payment earns no reward",
              href: "/business/loyalty#when-no-reward",
            },
            {
              type: "link",
              label: "Refunding an order paid with points",
              href: "/business/loyalty#refund-rules",
            },
            {
              type: "link",
              label: "Setting up Loyalty",
              href: "/business/loyalty#setting-up-loyalty",
            },
            {
              type: "link",
              label: "Things to know",
              href: "/business/loyalty#things-to-know",
            },
            {
              type: "link",
              label: "FAQ",
              href: "/business/loyalty#faq",
            },
          ],
        },
        {
          type: "category",
          label: "Plugins",
          link: { type: "doc", id: "business/plugins/index" },
          items: [
            "business/plugins/payment-request",
            "business/plugins/create-payment-link",
            "business/plugins/e-commerce",
            "business/plugins/bulk-payment-request",
          ],
        },
        {
          type: "category",
          label: "Operations & Controls",
          link: { type: "doc", id: "business/operations/index" },
          items: [
            "business/operations/refund-void-access-control",
            "business/operations/two-step-authorization",
            "business/operations/qitaf-points-refund",
          ],
        },
        {
          type: "category",
          label: "Users & Access",
          link: { type: "doc", id: "business/users-and-access/index" },
          items: [
            "business/users-and-access/transaction-visibility",
            "business/users-and-access/password",
          ],
        },
        "business/integrations",
        {
          type: "category",
          label: "Notifications",
          link: { type: "doc", id: "business/notifications/index" },
          items: [
            "business/notifications/email",
            "business/notifications/sms",
            {
              type: "category",
              label: "WhatsApp",
              link: {
                type: "doc",
                id: "business/notifications/whatsapp/index",
              },
              items: [
                "business/notifications/whatsapp/integrated",
                "business/notifications/whatsapp/manual",
              ],
            },
            "business/notifications/message-providers",
            "business/notifications/templates",
            "business/notifications/delivery-process",
          ],
        },
        {
          type: "category",
          label: "Settings",
          link: { type: "doc", id: "business/settings/index" },
          items: [
            "business/settings/global",
            "business/settings/webhooks",
            "business/settings/transaction-reports",
            "business/settings/api-keys",
            "business/settings/url-shortener",
          ],
        },
        {
          type: "category",
          label: "Industry Solutions",
          collapsible: true,
          collapsed: true,
          items: [
            "business/industry/satellite",
            {
              type: "category",
              label: "Real Estate",
              link: { type: "doc", id: "business/industry/real-estate/index" },
              items: [
                "business/industry/real-estate/getting-started",
                "business/industry/real-estate/properties",
                {
                  type: "category",
                  label: "Tenants & Contracts",
                  link: {
                    type: "doc",
                    id: "business/industry/real-estate/tenant-contract/index",
                  },
                  items: [
                    "business/industry/real-estate/tenant-contract/dashboard",
                    "business/industry/real-estate/tenant-contract/tenant-management",
                    "business/industry/real-estate/tenant-contract/contract-management",
                    "business/industry/real-estate/tenant-contract/add-contract",
                    "business/industry/real-estate/tenant-contract/renew-contract",
                    "business/industry/real-estate/tenant-contract/terminate-contract",
                    "business/industry/real-estate/tenant-contract/suspend-contract",
                    "business/industry/real-estate/tenant-contract/resume-contract",
                    "business/industry/real-estate/tenant-contract/manual-payment",
                    "business/industry/real-estate/tenant-contract/advance-payment",
                  ],
                },
                "business/industry/real-estate/generate-invoice",
                "business/industry/real-estate/invoices-management",
                "business/industry/real-estate/maintenance",
                "business/industry/real-estate/transactions",
                "business/industry/real-estate/auditing",
              ],
            },
          ],
        },
        "business/compliance",
      ],
    },
  ],

  // AI and agents: the Ottu MCP, agents, and the docs for AI tools. Its own
  // section after Business (Dacian, 4 Dec 2026). The root category mirrors the
  // Developers and Business wrappers so the tree indent matches.
  aiSidebar: [
    {
      type: "category",
      label: "AI & Agents",
      link: { type: "doc", id: "ai/index" },
      collapsible: false,
      items: [
        // The setup tabs, one click from anywhere in the section (Dacian, 8 Dec 2026).
        // sidebar-connect: not highlighted as the current page on /ai/mcp/ (src/css/custom.css).
        { type: "link", label: "Connect your AI tool", href: "/ai/mcp/#connect-your-ai-tool", className: "sidebar-connect" },
        {
          type: "category",
          label: "Ottu MCP",
          link: { type: "doc", id: "ai/mcp/index" },
          collapsed: false,
          items: [
            { type: "doc", id: "ai/mcp/tools", label: "Tools" },
            { type: "doc", id: "ai/mcp/access", label: "Access & safety" },
          ],
        },
        { type: "doc", id: "ai/agents", label: "Agents" },
        { type: "doc", id: "ai/docs-mcp", label: "Ottu Docs MCP" },
      ],
    },
  ],
};

export default sidebars;
