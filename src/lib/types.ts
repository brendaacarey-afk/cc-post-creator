import type { FormatId } from "./formats";

export type PostStatus = "draft" | "in_review" | "approved" | "changes_requested";

export interface Slide {
  id: string;
  /** Object URL or data URL while editing, public URL once saved. */
  url: string;
  kind: "image" | "video";
  name?: string;
}

export interface PostDraft {
  format: FormatId;
  title: string;
  clientName: string;
  handle: string;
  avatarUrl: string | null;
  location: string;
  caption: string;
  headline: string;
  description: string;
  cta: string;
  objective: string;
  campaign: string;
  visualNotes: string;
  showCampaignInfo: boolean;
  slides: Slide[];
}

export interface Post extends PostDraft {
  id: string;
  status: PostStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PostSummary {
  id: string;
  format: FormatId;
  title: string;
  clientName: string;
  handle: string;
  status: PostStatus;
  cover: Slide | null;
  slideCount: number;
  createdAt: string;
  updatedAt: string;
  openComments: number;
}

export type FeedbackKind = "comment" | "approve" | "changes";

export interface Feedback {
  id: string;
  postId: string;
  slideIndex: number | null;
  authorName: string;
  body: string;
  kind: FeedbackKind;
  createdAt: string;
  resolved: boolean;
}

export const STATUS_LABEL: Record<PostStatus, string> = {
  draft: "Draft",
  in_review: "In review",
  approved: "Approved",
  changes_requested: "Changes requested",
};

export function emptyDraft(format: FormatId): PostDraft {
  return {
    format,
    title: "",
    clientName: "",
    handle: "",
    avatarUrl: null,
    location: "",
    caption: "",
    headline: "",
    description: "",
    cta: "",
    objective: "",
    campaign: "",
    visualNotes: "",
    showCampaignInfo: false,
    slides: [],
  };
}
