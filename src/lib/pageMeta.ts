// Title, description and canonical URL for every public page. Used at build
// time to write one static HTML file per page plus sitemap.xml (see
// vite-plugin-static-pages.ts), and in the browser to keep the tab title and
// canonical link right after in-app navigation. Relative imports only: the
// Vite config loads this file before the "@" alias exists.
import fallacies from "../data/fallacies.json";
import biases from "../data/biases.json";
import badFaith from "../data/bad-faith.json";

export const SITE_URL = "https://www.project-razor.com";
export const SITE_NAME = "Project Razor";

export interface PageMeta {
  path: string;
  /** Without the site name, which the browser title adds. */
  title: string;
  description: string;
}

const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/s)?.[0] ?? text;

const conceptPages = (
  basePath: string,
  label: string,
  items: { slug: string; name: string; oneLiner: string; formalName?: string }[],
): PageMeta[] =>
  items.map(({ slug, name, oneLiner, formalName }) => ({
    path: `${basePath}/${slug}`,
    title: `${name}${formalName ? ` (${formalName})` : ""}: ${label}`,
    description: `${oneLiner} How to spot it, examples and ways to respond.`,
  }));

export const libraryPages: PageMeta[] = [
  {
    path: "/learn",
    title: "Library of Fallacies, Biases and Bad-Faith Tactics",
    description: `Look up ${fallacies.length} logical fallacies, ${biases.length} cognitive biases and ${badFaith.length} bad-faith tactics, each with examples and ways to respond.`,
  },
  {
    path: "/learn/logical-fallacies",
    title: "Logical Fallacies",
    description: `${fallacies.length} logical fallacies in plain English, with how to spot each one, examples and ways to respond.`,
  },
  ...conceptPages("/learn/logical-fallacies", "Logical Fallacy", fallacies),
  {
    path: "/learn/cognitive-biases",
    title: "Cognitive Biases",
    description: `${biases.length} cognitive biases in plain English, with examples, how to counter each one and how to avoid it.`,
  },
  ...biases.map(({ slug, name, explanation }) => ({
    path: `/learn/cognitive-biases/${slug}`,
    title: `${name}: Cognitive Bias`,
    description: `${firstSentence(explanation)} Examples, how to counter it and how to avoid it.`,
  })),
  {
    path: "/learn/bad-faith-arguments",
    title: "Bad-Faith Tactics",
    description: `${badFaith.length} bad-faith tactics in plain English, with how to spot each one, examples and ways to respond.`,
  },
  ...conceptPages("/learn/bad-faith-arguments", "Bad-Faith Tactic", badFaith),
];

const otherPages: PageMeta[] = [
  {
    path: "/train",
    title: "Course",
    description: "Short lessons on spotting bad arguments. No sign-up required.",
  },
  {
    path: "/train/lesson/1-1",
    title: "Lesson 1: Attacking the Person",
    description: "Learn to spot two common dodges: attacking the person and “you do it too”. No sign-up required.",
  },
  {
    path: "/about",
    title: "About",
    description: "A training platform for how to think clearly, when someone is trying to make you think badly.",
  },
  {
    path: "/universities",
    title: "For Universities",
    description: "Run a small pilot of Project Razor alongside a critical thinking, argument or media literacy module.",
  },
  {
    path: "/privacy",
    title: "Privacy Policy",
    description: "How Project Razor collects and uses your personal data.",
  },
  {
    path: "/terms",
    title: "Terms of Service",
    description: "The terms for using Project Razor.",
  },
];

/** Every public page except the homepage, whose tags live in index.html. */
export const staticPages: PageMeta[] = [...libraryPages, ...otherPages];

const byPath = new Map(staticPages.map(page => [page.path, page]));

export const getPageMeta = (pathname: string): PageMeta | undefined =>
  byPath.get(pathname.replace(/\/+$/, ""));

export const browserTitle = (page: PageMeta) => `${page.title} | ${SITE_NAME}`;
export const canonicalUrl = (page: PageMeta) => `${SITE_URL}${page.path}`;

/** Point the canonical link at the current page, or drop it where there isn't one. */
export const syncCanonicalLink = (page: PageMeta | undefined) => {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!page) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }
  link.href = canonicalUrl(page);
};
