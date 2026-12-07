import type { ClipSpec } from "./types";
import { autopayCustomerPage } from "./autopay-customer-page";
import { exampleReel } from "./example-reel";

// Every clip Remotion can render. Add a file next to this one for a new clip
// (copy example-reel.ts for screenshots, autopay-customer-page.ts for a
// recording with captions) and list it here; Root.tsx and `npm run render`
// read this list, so nothing else needs to change.
export const clips: ClipSpec[] = [autopayCustomerPage, exampleReel];
