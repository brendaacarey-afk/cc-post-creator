export type Platform = "instagram" | "facebook";

export type FormatId = "ig_carousel" | "ig_feed" | "ig_story" | "ig_reels" | "fb_square" | "fb_portrait";

export interface FormatDef {
  id: FormatId;
  platform: Platform;
  name: string;
  /** width / height, e.g. 4:5 → 0.8 */
  ratio: number;
  ratioLabel: string;
  /** Export canvas size in px (Meta's recommended upload size). */
  exportSize: { w: number; h: number };
  blurb: string;
  maxSlides: number;
  acceptsVideo: boolean;
  /** Which copy fields this placement shows. */
  fields: { headline: boolean; description: boolean; cta: boolean; location: boolean };
  /** Which preview chrome renders it. */
  chrome: "ig-feed" | "ig-vertical" | "fb-feed";
  primaryLabel: string;
  primaryHint: string;
}

export const FORMATS: FormatDef[] = [
  {
    id: "ig_carousel",
    platform: "instagram",
    name: "Instagram feed carousel",
    ratio: 4 / 5,
    ratioLabel: "4:5",
    exportSize: { w: 1080, h: 1350 },
    blurb: "Up to 10 swipeable slides. Best for step-by-step stories, before and after, or product galleries.",
    maxSlides: 10,
    acceptsVideo: false,
    fields: { headline: false, description: false, cta: true, location: true },
    chrome: "ig-feed",
    primaryLabel: "Caption",
    primaryHint: "The first ~125 characters show before “more”.",
  },
  {
    id: "ig_feed",
    platform: "instagram",
    name: "Instagram feed single",
    ratio: 4 / 5,
    ratioLabel: "4:5",
    exportSize: { w: 1080, h: 1350 },
    blurb: "One image in the feed. The simplest placement for a strong hero visual.",
    maxSlides: 1,
    acceptsVideo: false,
    fields: { headline: false, description: false, cta: true, location: true },
    chrome: "ig-feed",
    primaryLabel: "Caption",
    primaryHint: "The first ~125 characters show before “more”.",
  },
  {
    id: "ig_story",
    platform: "instagram",
    name: "Instagram Stories",
    ratio: 9 / 16,
    ratioLabel: "9:16",
    exportSize: { w: 1080, h: 1920 },
    blurb: "Full-screen Stories placement with a swipe-up CTA. Keep the top and bottom 14% clear.",
    maxSlides: 3,
    acceptsVideo: true,
    fields: { headline: false, description: false, cta: true, location: false },
    chrome: "ig-vertical",
    primaryLabel: "Overlay text",
    primaryHint: "Short. Most viewers only read a few words.",
  },
  {
    id: "ig_reels",
    platform: "instagram",
    name: "Instagram Reels",
    ratio: 9 / 16,
    ratioLabel: "9:16",
    exportSize: { w: 1080, h: 1920 },
    blurb: "Full-screen vertical video, or a single striking still with a caption.",
    maxSlides: 1,
    acceptsVideo: true,
    fields: { headline: false, description: false, cta: true, location: false },
    chrome: "ig-vertical",
    primaryLabel: "Caption",
    primaryHint: "Only the first line or two show over the video.",
  },
  {
    id: "fb_square",
    platform: "facebook",
    name: "Facebook feed square",
    ratio: 1,
    ratioLabel: "1:1",
    exportSize: { w: 1080, h: 1080 },
    blurb: "Standard single-image feed ad with primary text, headline and a CTA button.",
    maxSlides: 1,
    acceptsVideo: false,
    fields: { headline: true, description: true, cta: true, location: false },
    chrome: "fb-feed",
    primaryLabel: "Primary text",
    primaryHint: "About 125 characters show before “See more”.",
  },
  {
    id: "fb_portrait",
    platform: "facebook",
    name: "Facebook feed portrait",
    ratio: 4 / 5,
    ratioLabel: "4:5",
    exportSize: { w: 1080, h: 1350 },
    blurb: "Taller feed placement that takes more of the screen while people scroll on mobile.",
    maxSlides: 1,
    acceptsVideo: false,
    fields: { headline: true, description: true, cta: true, location: false },
    chrome: "fb-feed",
    primaryLabel: "Primary text",
    primaryHint: "About 125 characters show before “See more”.",
  },
];

export const CTAS = [
  "",
  "Learn more",
  "Shop now",
  "Book now",
  "Sign up",
  "Contact us",
  "Get offer",
  "Get quote",
  "Order now",
  "Download",
  "Subscribe",
  "Apply now",
  "Send message",
] as const;

export function getFormat(id: string | undefined | null): FormatDef {
  return FORMATS.find((f) => f.id === id) ?? FORMATS[0];
}

export function isFormatId(id: string | undefined | null): id is FormatId {
  return FORMATS.some((f) => f.id === id);
}
