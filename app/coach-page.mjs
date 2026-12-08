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
  if (!shown) { card.hidden = false; refreshCard(card, id); }
} else if (card) refreshCard(card, id);
