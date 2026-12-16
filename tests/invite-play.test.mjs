// The invitation page (/app/, every Crown Trader's ?ref= link): a Google Play button beside the App Store one, the same
// listing the homepage links (owner, December 16 2026, of Ms. Mary's download link: "Yes, build both"). The Android app
// reads no install referrer, so an Android install is not in our own first-open counts; the link carries no tag.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const PLAY = "https://play.google.com/store/apps/details?id=com.thefriendlytrader.app";
const page = readFileSync(new URL("../app/index.html", import.meta.url), "utf8");
const home = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("the invitation offers Google Play, the homepage's own listing, after the App Store", () => {
  assert.ok(home.includes(`href="${PLAY}"`), "the homepage's Play link is this one");
  const links = [...page.matchAll(/<a class="button"[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(links.map(l => l[1]), ["Download on the App Store", "Get it on Google Play"]);
  assert.equal(links[1][0], PLAY, "the listing as the homepage has it, no tag added");
  assert.match(page, /<meta name="description" content="Join Friendly Trader on iPhone or Android\.">/);
  assert.match(page, /<a id="signup" href="\/">Sign up on the website<\/a>/, "the website sign-up stays");
});
