// A link target that is not a heading: a block with an id that the build's
// broken-anchor check knows about. A raw <div id> in MDX is invisible to that
// check, so links to it are reported as broken.
//
//   <Anchor id="endpoint-requirements">…</Anchor>
import React from "react";
import useBrokenLinks from "@docusaurus/useBrokenLinks";

export default function Anchor({ id, children }: { id: string; children?: React.ReactNode }): React.JSX.Element {
  useBrokenLinks().collectAnchor(id);
  return <div id={id}>{children}</div>;
}
