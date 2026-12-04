import { createFileRoute } from "@tanstack/react-router";
import { BritanniaStage } from "../components/BritanniaStage";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "BRITANNIA – A Cinematic Journey" },
      {
        name: "description",
        content:
          "Interactive 3D cinematic presentation of HMY Royal Yacht Britannia — ocean opening, construction, royal service, global voyages, Aden evacuation, and Edinburgh legacy.",
      },
      { property: "og:title", content: "BRITANNIA – A Cinematic Journey" },
      {
        property: "og:description",
        content: "Interactive 3D cinematic presentation of HMY Royal Yacht Britannia.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BritanniaStage,
});
