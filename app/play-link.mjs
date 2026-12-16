// The invitation page's Google Play link (/app/, every Crown Trader's ?ref= link). The Android app reads no install
// referrer, so our own first-open counts never see an Android install. Google Play's own store listing report can split
// traffic by utm_source and utm_campaign when the link carries them inside ONE URL-encoded `referrer` value. Every
// invitation shares one source and the trader's id is the campaign. Only a trader on the roster is tagged: anything else,
// or no ?ref= at all, keeps the plain listing the homepage links.
import { traders } from "./traders.mjs";

export const PLAY = "https://play.google.com/store/apps/details?id=com.thefriendlytrader.app";
export const PLAY_SOURCE = "trader_invite";

export function playLink(coach) {
  if (!traders.has(coach)) return PLAY;
  const url = new URL(PLAY);
  url.searchParams.set("referrer", new URLSearchParams({ utm_source: PLAY_SOURCE, utm_campaign: coach }).toString());
  return url.href;
}
