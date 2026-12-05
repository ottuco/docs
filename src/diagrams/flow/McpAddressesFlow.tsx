// The two addresses of the Ottu MCP: a merchant's own address reaches that
// merchant; Ottu's address reaches any of the person's merchants, one per
// connection, picked at sign-in.
// Usage in MDX: import McpAddressesFlow from "@site/src/diagrams/flow/McpAddressesFlow";  <McpAddressesFlow />
import React from "react";
import { mdiDomain, mdiEarth, mdiRobotOutline, mdiStorefrontOutline } from "@mdi/js";
import {
  FlowDiagram,
  type FlowArrow,
  type FlowCard,
  type FlowGroup,
} from "@site/src/components/FlowDiagram";

const groups: FlowGroup[] = [
  {
    id: "merchants",
    x: 560,
    y: -20,
    width: 230,
    height: 330,
    label: "YOUR OTTU MERCHANTS",
  },
];

const cards: FlowCard[] = [
  {
    id: "tool",
    x: 0,
    y: 110,
    title: "Your AI tool",
    sub: "Claude, ChatGPT, an agent",
    icon: mdiRobotOutline,
  },
  {
    id: "direct",
    x: 280,
    y: 20,
    title: "Your merchant address",
    sub: "{merchant_id}/b/mcp/",
    mono: true,
    icon: mdiDomain,
  },
  {
    id: "central",
    x: 280,
    y: 200,
    title: "Ottu's address",
    sub: "mcp.ottu.com/mcp",
    mono: true,
    icon: mdiEarth,
    tone: "accent",
  },
  {
    id: "a",
    parent: "merchants",
    x: 20,
    y: 40,
    title: "Merchant A",
    sub: "Its own sign-in",
    icon: mdiStorefrontOutline,
  },
  {
    id: "b",
    parent: "merchants",
    x: 20,
    y: 140,
    title: "Merchant B",
    sub: "Its own sign-in",
    icon: mdiStorefrontOutline,
  },
  {
    id: "c",
    parent: "merchants",
    x: 20,
    y: 240,
    title: "Merchant C",
    sub: "Its own sign-in",
    icon: mdiStorefrontOutline,
  },
];

const arrows: FlowArrow[] = [
  { from: "tool", to: "direct", fromSide: "top", toSide: "left", label: "one merchant", dy: -12 },
  { from: "direct", to: "a", straight: true },
  { from: "tool", to: "central", fromSide: "bottom", toSide: "left", label: "any of yours", dy: 12 },
  { from: "central", to: "a", fromSide: "right", toSide: "left", kind: "plain" },
  { from: "central", to: "b", fromSide: "right", toSide: "left", kind: "plain", label: "pick at sign-in", dy: -10 },
  { from: "central", to: "c", fromSide: "right", toSide: "left", kind: "plain" },
];

export default function McpAddressesFlow(): React.JSX.Element {
  return (
    <FlowDiagram
      title="Two ways to connect"
      sub="Your merchant address reaches one merchant · Ottu's address reaches any of yours"
      groups={groups}
      cards={cards}
      arrows={arrows}
      height={440}
    />
  );
}
