// The Ottu MCP's tools, for the Tools tab of the shortcut box at the top of
// the Ottu MCP page (docs/ai/mcp/index.mdx). One line each: the tool's name
// and its title, linking to its entry on the Tools page. Keep in step with
// docs/ai/mcp/tools.mdx (same anchors, same titles, same Read / Change).
import type { ShortcutEvent } from "@site/src/components/ApiReference/Shortcuts";

const READ = "Read: only looks";
const CHANGE = "Change: asks you first";

const tools: [string, string, string, string][] = [
  [READ, "find_payments", "Find payments", "find-payments"],
  [READ, "get_payment_details", "Get payment details", "get-payment-details"],
  [READ, "get_payments_summary", "Summarize payments", "summarize-payments"],
  [READ, "get_payment_failure_reasons", "List why payments failed", "list-why-payments-failed"],
  [READ, "get_payment_logs", "Get a payment's audit trail", "get-payment-audit-trail"],
  [READ, "get_webhook_notification_logs", "Get a payment's webhook deliveries", "get-webhook-deliveries"],
  [READ, "get_communication_logs", "Get customer message logs", "get-customer-message-logs"],
  [READ, "get_capabilities", "List checkout payment methods", "list-checkout-payment-methods"],
  [READ, "get_connector_capabilities", "List connectors by country", "list-connectors-by-country"],
  [READ, "get_connector_config_options", "List connector setup fields", "list-connector-setup-fields"],
  [READ, "check_payment_permissions", "Check access to payments", "check-access-to-payments"],
  [READ, "get_message_providers", "List message providers", "list-message-providers"],
  [READ, "get_server_health_status", "Check server health", "check-server-health"],
  [READ, "get_server_instructions", "Show how to use these tools", "show-how-to-use-these-tools"],
  [CHANGE, "create_payment_link", "Create a payment link", "create-a-payment-link"],
  [CHANGE, "payment_status_query", "Check a payment with its connector", "payment-status-query"],
  [CHANGE, "retry_webhook_notification", "Resend a payment webhook", "resend-a-payment-webhook"],
  [CHANGE, "restore_payment", "Restore a deleted payment", "restore-a-deleted-payment"],
  [CHANGE, "get_direct_password_reset_link", "Send a password reset email", "send-a-password-reset-email"],
];

export const ottuMcpTools: ShortcutEvent[] = tools.map(([group, name, meaning, id]) => ({
  group,
  name,
  meaning,
  href: `/ai/mcp/tools/#${id}`,
}));
