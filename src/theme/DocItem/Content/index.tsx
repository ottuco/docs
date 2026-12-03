// The theme's page content, plus the action row beside the title (pages with
// `agent_prompt` in their front matter).
import React from "react";
import Content from "@theme-original/DocItem/Content";
import type ContentType from "@theme/DocItem/Content";
import type { WrapperProps } from "@docusaurus/types";
import PageActions from "@site/src/components/PageActions";

type Props = WrapperProps<typeof ContentType>;

export default function ContentWrapper(props: Props): React.JSX.Element {
  return (
    <>
      <Content {...props} />
      <PageActions />
    </>
  );
}
