import type { Metadata, Viewport } from 'next'
import { Space_Grotesk, Inter_Tight } from 'next/font/google'
import ScrollToTopOnNavigate from '@/components/ScrollToTopOnNavigate'
import CookieConsent from '@/components/CookieConsent'
import ToastProvider from '@/components/ToastProvider'
import { SiteCopyProvider } from '@/components/SiteCopy'
import { getSiteCopy } from '@/lib/api'
import { SHARE_IMAGES } from '@/lib/seo'
import { SITE_URL } from '@/lib/config'
import { COPY } from '@/constants/copy'
import './globals.css'

// The TWO faces of sites/avantlinks.html, and two is the point: this site is
// the last page before an operator's own, and a page whose job is to be
// believed does not need a third voice.
//
// SPACE GROTESK carries every heading, the wordmark, and the all-caps labels
// (`.lbl`). It STOPS AT 700 — the mockup asks for 800 in six places and would
// get a synthesised, smeared outline for it — so `.font-display` pins 700 and
// nothing in the markup says `font-extrabold`. The geometric, slightly
// squared capitals are also why it carries the labels rather than the body
// face: at the 0.16em tracking a kicker is set with, Inter Tight's narrower
// capitals close up into a band.
//
// INTER TIGHT carries everything that is read — the deck, the facts, the
// chips, the buttons, the form fields, the prose. It is the tight-width
// Inter, drawn for exactly this: a page of short factual lines at 15 to 17px
// that has to fit three columns of them beside each other.
const spaceGrotesk = Space_Grotesk({ variable: '--font-space-grotesk', subsets: ['latin'] })
const interTight = Inter_Tight({ variable: '--font-inter-tight', subsets: ['latin'] })

/**
 * Subscribe capture: every entry point on this site — the newsletter form and,
 * where the site has one, the timed subscribe modal.
 *
 * The components, the /api/newsletter route and the backend double-opt-in flow
 * are never touched by this; it only decides whether they are rendered. That is
 * the point of a flag rather than deleted markup: turning capture off and back
 * on is one edit, and nothing has to be rebuilt from memory.
 */
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? 'AvantLinks'

// Both strings live in COPY so this site's wording is defined in exactly one
// place — the same place the page-level titles and descriptions come from.
// The previous SITE_DESCRIPTION here was byte-identical to a sibling domain's,
// which made this site's default meta/og/twitter description duplicate content
// on every page that falls back to it.
const SITE_TITLE = `${SITE_NAME} — ${COPY.site.titleTail}`
const SITE_DESCRIPTION = `${SITE_NAME} ${COPY.site.description}`

export const metadata: Metadata = {
  // THE origin every relative canonical and og:url in the app resolves
  // against. `SITE_URL` is validated at module load (see lib/config), so the
  // old `|| 'https://…'` literal is gone: a second hardcoded host here is
  // exactly how the canonical and the sitemap drifted onto different hosts.
  metadataBase: new URL(SITE_URL),
  // Root default. Every page overrides it with its own path, so each URL
  // gets a SELF-referencing canonical rather than inheriting the homepage's.
  alternates: { canonical: '/' },
  title: {
    // Home & inner pages set their own; this is the SEO-friendly fallback title.
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // Terms that describe what THIS site publishes. The generic set that was
  // here was shared with a sibling domain and described neither in particular.
  keywords: [...COPY.site.keywords, SITE_NAME],
  // Tab icon.
  //
  // This used to offer ONLY icon.svg. Browsers that do not take an SVG favicon
  // — Safari most visibly — then had nothing to fall back to, because
  // /favicon.ico 404'd, so they showed a placeholder or a stale cached icon
  // instead of this site's own mark. app/favicon.ico now holds 16/32/48 rasters
  // cut from that same artwork, and Next links it automatically from the file
  // convention, so it is deliberately NOT repeated here.
  //
  // `apple` DOES have to be listed: an explicit icons object suppresses the
  // apple-icon file convention, so app/apple-icon.tsx was generating a 180x180
  // PNG at /apple-icon that no page ever linked to.
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/apple-icon', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    // Relative on purpose: Next resolves it against metadataBase, so og:url
    // and the canonical can never disagree about the host.
    url: '/',
    images: SHARE_IMAGES,
  },
  // The card TYPE only. A title and description here were inherited by every
  // page that does not set `twitter` itself — nearly all of them — so a shared
  // /casinos or /about went out on X under the HOME page's title. With these
  // tags absent, X reads the page's own og:title, og:description and og:image.
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
  manifest: '/manifest.webmanifest',
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  // Search-engine ownership verification, supplied per environment. Absent env
  // vars simply produce no tag, so nothing has to be committed to the repo.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION,
    other: {
      ...(process.env.NEXT_PUBLIC_BING_VERIFICATION
        ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_VERIFICATION }
        : {}),
      ...(process.env.NEXT_PUBLIC_PINTEREST_VERIFICATION
        ? { 'p:domain_verify': process.env.NEXT_PUBLIC_PINTEREST_VERIFICATION }
        : {}),
    },
  },
}

/**
 * Viewport + theme colour.
 *
 * Next 14 moved these out of `metadata` into their own export; leaving
 * themeColor in `metadata` is silently ignored, which is why the sites had no
 * theme-color at all. `viewport-fit=cover` is deliberately omitted — nothing
 * here draws into the notch area.
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0e4f5c',
}

/*
 * Which admin field renames which menu item. Declared beside NAV_LINKS so the
 * two cannot drift: a link added above with no entry here simply keeps its
 * own label, which is the right failure.
 */
/** A nav link — the mockup's `.hdr .nav a`: sentence case, semibold, 15px,
 *  no fill, no box, no rule. It only changes colour on hover.
 *
 *  It is NOT `.lbl`. This site's labels are tracked capitals and they mark
 *  things that are not links — kickers, column heads, the glance sheet's
 *  terms. Three nav entries set that way would make the one row a reader
 *  actually navigates with look like the least clickable thing on the page.
 *
 *  `min-h-11` with no horizontal padding beyond the 32px gap the strip
 *  already sets: the row is the target, and the gap is what keeps two
 *  neighbouring targets from touching. */
/** A footer column head — the mockup's `.ftr h4`: 16px of Space Grotesk in
 *  WHITE, with no rule under it. Not `.lbl`: the mockup sets these in the
 *  display face at sentence case, and at 16px that is what tells a column
 *  head from the tracked 10.5px strapline two inches to its left. */
// The 11 legal pages split into the footer's three columns, as in the mockup.
// Every page in LEGAL_PAGES lands in exactly one of them.
/**
 * Which admin field renames which footer link, keyed by the page's slug.
 *
 * The LABEL only. The slug stays whatever legalPages.ts says, so renaming a
 * link in the admin can never change its URL or break an existing link, and a
 * page with no entry here simply keeps the label the site ships.
 */
/** The header dropdown panel, in this site's own palette.
 *
 *  20px and a soft slate blur — a panel is a CONTAINER, so it takes the same
 *  rung as an offer card, which is the other thing on this site that holds
 *  elements of its own. The teal tint on a hovered row is the same
 *  `--color-brand-soft` the bonus bar uses, so a pointed-at row and the
 *  figure a reader came for are the same colour by construction. */
/** The phone menu (below `md`), in this site's own palette — the mockup's
 *  `.burger` and `.mnav`: a 44px button on the 12px CONTROL rung with a
 *  control-weight edge, over rows parted by hairlines on the page ground.
 *
 *  `line-strong`, not the mockup's `--line`: the burger is the only control
 *  in the header bar at phone width and a 1.63:1 boundary is not one. */
export default async function RootLayout({
  children,
  header,
  footer,
}: Readonly<{
  children: React.ReactNode
  header: React.ReactNode
  footer: React.ReactNode
}>) {
  /*
   * The SITE's chrome wording, for the providers that wrap children.
   *
   * The header and footer come in as PARALLEL SLOTS, so each can resolve
   * its own scope: on /special-offers/[slug] the slot knows the offer and
   * asks for that casino's chrome, everywhere else it asks for the site's.
   * That is the whole reason the chrome left this file.
   */
  const siteCopy = await getSiteCopy()

  return (
    <html lang="en" className={`${interTight.variable} ${spaceGrotesk.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-cream text-ink">
        {/* Opens every page at its top — see the component. */}
        <ScrollToTopOnNavigate />
        <SiteCopyProvider copy={siteCopy}>
        <ToastProvider>
        {header}

        <div className="flex-1">{children}</div>

        {footer}

        <CookieConsent />
        </ToastProvider>
        </SiteCopyProvider>
      </body>
    </html>
  )
}
