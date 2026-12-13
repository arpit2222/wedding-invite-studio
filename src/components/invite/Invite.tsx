"use client";

import { useEffect, useState } from "react";
import type { Wedding } from "@/lib/types";
import type { InviteLinks } from "./shared";
import MidnightCity from "./themes/MidnightCity";
import BollywoodPremiere from "./themes/BollywoodPremiere";
import CricketFinal from "./themes/CricketFinal";

export const PREVIEW_MESSAGE = "wis-preview";

/**
 * Renders a wedding with its theme. In the dashboard's live preview the page
 * runs inside an iframe with ?preview=1 and receives unsaved edits by postMessage.
 */
export default function Invite({
  wedding: initial,
  links,
  storyUrls: initialStory,
  preview,
}: {
  wedding: Wedding;
  links: InviteLinks;
  storyUrls: string[];
  preview?: boolean;
}) {
  const [wedding, setWedding] = useState(initial);
  const [storyUrls, setStoryUrls] = useState(initialStory);

  useEffect(() => {
    if (!preview) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== PREVIEW_MESSAGE) return;
      setWedding(e.data.wedding as Wedding);
      setStoryUrls(e.data.storyUrls as string[]);
    };
    window.addEventListener("message", onMessage);
    window.parent?.postMessage({ type: `${PREVIEW_MESSAGE}-ready` }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, [preview]);

  const props = { wedding, links, storyUrls };
  switch (wedding.theme) {
    case "bollywood-premiere":
      return <BollywoodPremiere key="b" {...props} />;
    case "cricket-final":
      return <CricketFinal key="c" {...props} />;
    default:
      return <MidnightCity key="m" {...props} />;
  }
}
