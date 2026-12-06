import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../privacy/index.html", import.meta.url), "utf8");
const text = html.replace(/<style>[\s\S]*?<\/style>/, "").replace(/<[^>]+>/g, " ");
const isDraft = html.includes("data-draft");

test("the policy keeps the house style and loads nothing from elsewhere", () => {
  assert.doesNotMatch(text, /[—–]/);
  assert.doesNotMatch(html, /<script|fonts\.googleapis|ccb167|ffff8a/);
});

test("the policy gives no street address", () => {
  const streets = text.match(/\b\d{1,5}\s+(?:[NSEW]\.?\s+)?[\w.]+(?:\s[\w.]+)?\s+(?:Street|St|Drive|Dr|Road|Rd|Avenue|Ave|Lane|Ln|Court|Ct|Boulevard|Blvd|Way|Parkway)\b/g);
  assert.deepEqual([...new Set(streets)], []);
});

test("the policy names its company, contacts and the facts Apple asks for", () => {
  for (const fact of ["Nala Financial LLC", "legal@thefriendlytrader.com", "Support in the Friendly Trader app",
    "Whop", "Pip", "voice notes", "30 days", "Delete account", "does not cancel", "six-digit code", "IP address"]) assert.ok(text.includes(fact), fact);
  for (const id of ["signature", "whop", "chat", "pip", "notifications", "email", "deleting-your-account", "how-long-we-keep-it"])
    assert.ok(html.includes(`id="${id}"`), id);
});

test("every open question a note points to exists, and the other way round", () => {
  const pointed = new Set([...html.matchAll(/href="#(q\d+)"/g)].map((m) => m[1]));
  const listed = new Set([...html.matchAll(/<li id="(q\d+)"/g)].map((m) => m[1]));
  assert.deepEqual([...pointed].sort(), [...listed].sort());
});

test("the home page and FAQ link to this page", () => {
  for (const page of ["../index.html", "../faq/index.html"]) {
    const source = fs.readFileSync(new URL(page, import.meta.url), "utf8");
    assert.match(source, /<a href="\/privacy\/">Privacy<\/a>/, page);
    assert.doesNotMatch(source, /stockswithjosh\.com\/privacy/, page);
  }
});

test("a draft says so and stays out of search", () => {
  if (!isDraft) return;
  assert.match(html, /<meta name="robots" content="noindex,nofollow" data-draft \/>/);
  assert.match(text, /Draft for attorney review\. Not in effect\./);
});

test("a published policy carries no draft notes", () => {
  if (isDraft) return;
  assert.doesNotMatch(html, /noindex|class="open"|Open question|Draft for attorney|data-draft/);
  assert.match(fs.readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8"), /thefriendlytrader\.com\/privacy\//);
});

test("the policy says the app tells support when something blocks you", () => {
  assert.ok(text.includes("tell our support team when something blocks you, such as a failed sign-in, so we can fix it without you having to ask."));
});

test("the policy covers the Help chat: what is stored with a message and who can open it", () => {
  assert.ok(html.includes('<h3 id="help">Help chat</h3>'));
  assert.ok(text.includes("When you write to us in Help, we store your messages and any photos you send"));
  for (const sent of ["the screen you were on", "device model", "system version", "app version", "language", "App Store country", "whether notifications are on", "your plan and account state"]) {
    assert.ok(text.includes(sent), sent);
  }
  assert.ok(text.includes("Only you and our support admins can open that conversation and its photos."));
});

// Owner, Nov 11 2026: "we want people to really only use the in app support and really we will not
// use the email". Privacy requests and legal notices keep their own box; nothing else is a mailbox.
test("the policy says what is read from Discord and the one thing sent there", () => {
  for (const fact of [
    "Some official posts are imported into the app from Discord: announcements, and the links coaches post when they go live.",
    "we count how often each stock ticker is named there and show the totals in the app as Talked about now",
    "Only the ticker and the count reach the app, never your words or your name.",
    "a Crown Trader's own posts in their channel also appear in that trader's Discord channel",
  ]) assert.ok(text.includes(fact), fact);
  // The old sentence said nothing leaves the app for Discord; that stopped being true on November 12 2026.
  assert.doesNotMatch(text, /does not send your data to Discord\./);
});

test("the only address the policy gives is the legal one", () => {
  const addresses = [...new Set([...html.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)].map((m) => m[0].toLowerCase()))];
  assert.deepEqual(addresses, ["legal@thefriendlytrader.com"]);
});

test("the policy says the app asks everyone without a paying membership for an email, and what a coach sees", () => {
  for (const fact of [
    "Everyone who does not already have a paying Whop membership gives an email address in the app.",
    "You cannot skip it.",
    "Used for your account and purchases. We send news only if you tick the box.",
    'Under the field is a box, "Email me news and offers", that starts unticked.',
    "Your coach sees your display name, your email address,",
    "Deleting your account erases the addresses kept with it.",
  ]) assert.ok(text.includes(fact), fact);
  assert.doesNotMatch(text, /which you can leave blank|You can leave it blank, and nothing depends on it|not your email address\.|Your coach does not see it\./);
});
