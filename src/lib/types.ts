import type { SanityImageObject } from "@sanity/image-url";

type Link = { href: string; label: string };

export interface Navigation {
  links: Link[];
  clubPages: Link[];
  contact: boolean;
  hasFairPlay: boolean;
  hasTeams: boolean;
  facebookUrl: string | null;
  joinUrl: string;
}

export interface MenuPage {
  slug: string;
  title: string;
  navigationTitle?: string | null;
  showInNavigation?: boolean | null;
}

export interface Story {
  title: string;
  slug: string;
  publishedAt: string;
  summary?: string | null;
  heroImageRef?: SanityImageObject | null;
}

export interface Team {
  _key: string;
  teamName: string;
  training?: string | null;
  season?: string | null;
  description?: string | null;
  coach?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  photoRef?: (SanityImageObject & { caption?: string }) | null;
}
