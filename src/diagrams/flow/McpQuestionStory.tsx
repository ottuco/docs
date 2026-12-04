// How the Ottu MCP answers: a person asks their AI tool, the tool calls Ottu,
// Ottu checks the sign-in and the person's own permissions, then answers.
// Usage in MDX: import McpQuestionStory from "@site/src/diagrams/flow/McpQuestionStory";  <McpQuestionStory />
import React from "react";
import {
  mdiAccount,
  mdiAccountCheckOutline,
  mdiDatabaseSearchOutline,
  mdiHandBackRightOutline,
  mdiMessageTextOutline,
  mdiRobotOutline,
  mdiShieldAccountOutline,
  mdiShieldCheckOutline,
  mdiToolboxOutline,
} from "@mdi/js";
import {
  StoryDiagram,
  type StoryJourney,
  type StoryLane,
  type StoryLink,
  type StoryStep,
} from "@site/src/components/FlowDiagram";

const lanes: StoryLane[] = [
  {
    title: "You",
    icon: mdiAccount,
    chip: "Your part",
    chipOrder: 0,
    about: {
      does: "Ask in plain words, and allow or refuse each change your AI tool wants to make.",
      relies: "Your own dashboard user, signed in once in your AI tool.",
    },
  },
  {
    title: "Your AI tool",
    icon: mdiRobotOutline,
    chip: "AI tool's part",
    chipOrder: 2,
    about: {
      does: "Claude, ChatGPT or your own agent picks the Ottu tool that answers you, calls it and puts the result in words.",
      relies: "The Ottu MCP address you added, and the sign-in it holds for you.",
    },
  },
  {
    title: "Ottu",
    icon: mdiShieldCheckOutline,
    chip: "Ottu's part",
    chipOrder: 1,
    about: {
      does: "Checks who is asking, applies that user's dashboard permissions, runs the tool on live data and answers.",
      relies: "Nothing from you beyond the sign-in: no code, no server.",
    },
  },
];

const steps: StoryStep[] = [
  {
    lane: 0,
    title: "Asks in plain words",
    sub: "\"Paid today?\"",
    icon: mdiAccount,
    detail:
      "You type a question, such as \"How much did we take today?\", or a change, such as \"Send Sara a payment link for 25 KWD\".",
  },
  {
    lane: 1,
    title: "Picks an Ottu tool",
    sub: "Summarize payments",
    icon: mdiToolboxOutline,
    detail:
      "Your AI tool reads the list of Ottu tools and picks the one that answers you. For a change it picks a change tool, such as Create a payment link.",
  },
  {
    lane: 1,
    title: "Asks you first",
    sub: "Changes only",
    icon: mdiHandBackRightOutline,
    detail:
      "Before a tool that makes a change, Claude and ChatGPT show you what they are about to send and wait for you to allow it, while their approval prompts are on.",
  },
  {
    lane: 0,
    title: "Allows the change",
    sub: "Or refuses it",
    icon: mdiAccountCheckOutline,
    detail: "Read the amount, the customer and the tool before you allow it.",
  },
  {
    lane: 2,
    title: "Checks who is asking",
    sub: "Your dashboard user",
    icon: mdiShieldAccountOutline,
    tone: "accent",
    detail:
      "Ottu checks the sign-in your AI tool holds. It is your own dashboard user, signed in on your merchant's own sign-in page.",
  },
  {
    lane: 2,
    title: "Applies your permissions",
    sub: "As in the dashboard",
    icon: mdiShieldCheckOutline,
    detail:
      "The tool sees exactly the payments your dashboard shows you. A change also needs a connection you allowed to make changes.",
  },
  {
    lane: 2,
    title: "Runs the tool",
    sub: "On live data",
    icon: mdiDatabaseSearchOutline,
    tone: "accent",
    detail: "Ottu reads your payments, or makes the change, and sends the result back.",
  },
  {
    lane: 1,
    title: "Answers you",
    sub: "Words, tables, charts",
    icon: mdiMessageTextOutline,
    tone: "info",
    detail: "Your AI tool turns the result into an answer. Ask a follow-up and it calls Ottu again.",
  },
];

const links: StoryLink[] = [
  [1, 2],
  [2, 3, "a change"],
  [3, 4],
  [2, 5, "a question"],
  [4, 5, "calls Ottu"],
  [5, 6],
  [6, 7],
  [7, 8, "result", "reply"],
];

const journeys: StoryJourney[] = [
  {
    name: "Ask a question",
    stops: [
      { step: 1, text: "You ask \"How much did we take today, by connector?\"" },
      { step: 2, text: "Your AI tool picks Summarize payments, a read tool, and calls Ottu at once." },
      { step: 5, text: "Ottu checks the sign-in: your own dashboard user." },
      { step: 6, text: "Ottu counts only the payments your dashboard shows you." },
      { step: 7, text: "Ottu adds up today's payments in your account's time zone." },
      { step: 8, text: "You get the totals per connector, and can ask why some failed." },
    ],
  },
  {
    name: "Make a change",
    stops: [
      { step: 1, text: "You ask \"Send Sara a payment link for 25 KWD\"." },
      { step: 2, text: "Your AI tool picks Create a payment link, a change tool." },
      { step: 3, text: "It shows you the amount, the currency and the customer before it calls Ottu." },
      { step: 4, text: "You allow it. If you refuse, nothing is sent." },
      { step: 5, text: "Ottu checks the sign-in, and that this connection may make changes." },
      { step: 6, text: "Ottu checks that your dashboard user may create payment links." },
      { step: 7, text: "Ottu creates the link." },
      { step: 8, text: "Your AI tool gives you the link to send to Sara." },
    ],
  },
];

export default function McpQuestionStory(): React.JSX.Element {
  return (
    <StoryDiagram
      title="How the Ottu MCP answers you"
      sub="Read top to bottom · pick a journey"
      lanes={lanes}
      steps={steps}
      links={links}
      journeys={journeys}
      controls="side"
      textLeft
    />
  );
}
