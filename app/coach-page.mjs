// A Crown Trader's page (/app/<coach-id>/, made by scripts/crown-links/generate.mjs). A class link,
// /app/<coach-id>?class=<class-id>&at=<start in epoch seconds>, books that class: the id, and its start when the link
// has one, ride along to the website's booking. Prices come up to date from the live catalog.
import { arrivalFrom, bookingURL, refreshCard } from "./coach-card.mjs";
import { showClass } from "./class-page.mjs";

const card = document.querySelector(".cc");
const id = card?.dataset.coach;
const { classId, at } = arrivalFrom(location.search);
if (card && classId) {
  card.querySelector(".cc-book").href = bookingURL(id, classId, at);
  // A class link is for that one class (owner, December 7, 2026: "an individual link ... to a payment to pay for the class"): the page
  // shows that class, not the coach's card (class-page.mjs). The card stays when the class cannot be read, or for a plain coach link.
  card.hidden = true; // no flash of the coach's card while the class is read
  const shown = await showClass({ main: document.querySelector("main"), card, id, classId, at: at ? Number(at) : null });
  // The class could not be read here (a read that failed says nothing about the class): the booking itself, which reads it
  // again with the buyer's own session, is where the link goes, as it did before this page; the card stays if even that cannot move.
  if (!shown) { card.hidden = false; refreshCard(card, id); location.replace(bookingURL(id, classId, at)); }
} else if (card) refreshCard(card, id);
