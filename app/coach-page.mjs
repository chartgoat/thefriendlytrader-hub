// A Crown Trader's page (/app/<coach-id>/, made by scripts/crown-links/generate.mjs). A class link,
// /app/<coach-id>?class=<class-id>&at=<start in epoch seconds>, books that class: the id, and its start when the link
// has one, ride along to the website's booking. Prices come up to date from the live catalog.
import { arrivalFrom, bookingURL, refreshCard } from "./coach-card.mjs";

const card = document.querySelector(".cc");
const id = card?.dataset.coach;
const { classId, at } = arrivalFrom(location.search);
if (card && classId) {
  const target = bookingURL(id, classId, at);
  card.querySelector(".cc-book").href = target;
  // A class link is for that one class (owner, December 7, 2026: "an individual link that will take users to a payment to pay for
  // the class"): a browser goes straight to its booking, never to the coach's card. The installed app has already taken the
  // link by now (the association file), and the card stays for a page that cannot move on.
  card.hidden = true;
  location.replace(target);
}
if (card) refreshCard(card, id);
