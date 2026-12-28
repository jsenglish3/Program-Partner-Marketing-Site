// Program Partner's yearly price, decided by the owner on 7 November 2026:
// $299 a year (the founding price) for programs that subscribe by 30 June 2027,
// kept every year they renew, then $349 a year for programs that join from
// 1 July 2027. The founding price shows until the start of 1 July 2027 in
// Eastern time. The site only changes when it is rebuilt, so the deploy
// workflow runs on its own at 04:05 UTC on 1 July (00:05 Eastern).
//
// Private studios get their own plan (owner decisions, 11 November 2026),
// monthly or yearly: $19 a month or $190 a year at the founding price for
// studios that subscribe by 31 December 2026 (the same keep-it-while-you-renew
// rule), then $24 a month or $240 a year from 1 January 2027. The studio
// founding price shows until the start of 1 January 2027 in Eastern time, and
// the deploy workflow also runs at 05:05 UTC on 1 January (00:05 Eastern).
// That covers one teacher; each additional teacher is $5 a month or $50 a year
// (owner decision D15, 9 December 2026; said on the site from 28 December), set
// up by hand, since the checkout links charge for one.
// Schools stay yearly only, with the 30 June 2027 deadline. The app's copy of
// these prices is src/lib/billing-pricing.ts in jsenglish3/programhq-fmms;
// change both together.
//
// The words live in content/copy/pricing.json and content/copy/subscribe.json.
// This file holds what the content editor must not change: the switch-over
// moment and the Stripe checkout links.
//
// PRICING_NOW (an ISO date) lets a build pretend it is another moment; the
// tests use it to build both sides of the deadline.

const FOUNDING_ENDS = '2027-07-01T04:00:00Z';
const STUDIO_FOUNDING_ENDS = '2027-01-01T05:00:00Z';

const now = process.env.PRICING_NOW ? Date.parse(process.env.PRICING_NOW) : Date.now();
if (Number.isNaN(now)) throw new Error('PRICING_NOW is not a date: ' + process.env.PRICING_NOW);

export default {
  foundingEnds: FOUNDING_ENDS,
  founding: now < Date.parse(FOUNDING_ENDS),
  // Stripe Payment Links on the Program Partner, LLC account. An empty link
  // sends Subscribe to the demo request form with Pricing checked instead.
  checkout: {
    founding: 'https://buy.stripe.com/3cI9AS74J3FS2bh1Dw2sM02',
    standard: '',
  },
  // Structured data for the pricing page.
  amount: { founding: '299.00', standard: '349.00' },
  // GMEA districts: Honor Band only, $199 a year per district for every honor
  // band event it runs (owner decision, 25 November 2026). No founding price and
  // no checkout link yet: a district is set up by hand, so its buttons lead to
  // the demo and the demo request form. The words live in content/copy/honorband.json and
  // content/copy/pricing.json.
  district: { amount: '199.00' },
  foundingLastDay: '2027-06-30',
  // The studio plan: its own deadline, and its Payment Links, monthly and
  // yearly. An empty link falls back to the demo request form.
  studio: {
    foundingEnds: STUDIO_FOUNDING_ENDS,
    founding: now < Date.parse(STUDIO_FOUNDING_ENDS),
    foundingLastDay: '2026-12-31',
    checkout: {
      founding: {
        monthly: 'https://buy.stripe.com/6oUaEWbkZ3FSg27aa22sM03',
        yearly: 'https://buy.stripe.com/3cI9AS2Ot2BO9DJ6XQ2sM04',
      },
      standard: {
        monthly: 'https://buy.stripe.com/dRm8wOagVfoAcPVgyq2sM05',
        yearly: 'https://buy.stripe.com/00w6oG88Ndgsg273LE2sM06',
      },
    },
    amount: {
      founding: { monthly: '19.00', yearly: '190.00' },
      standard: { monthly: '24.00', yearly: '240.00' },
    },
  },
};
