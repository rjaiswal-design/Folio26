// V6 · the case studies. Facts and figures come from the CV and the Wealth Tracking deck; anything drawn
// rather than shipped is captioned as an illustration.
import { equity, mountEquity } from './equity.js';

const stats = (...s) => `<dl class="cs-stats">${s.map(([n, t, d]) => `<div><dt>${n}</dt><dd>${t}${d ? `<b>${d}</b>` : ''}</dd></div>`).join('')}</dl>`;
// a visual with a caption; `mock` borrows one of the live screens from the plane's windows (drawer.js fills it in)
const fig = (inner, cap, cls = '') => `<figure class="cs-fig"><div class="cs-card ${cls}">${inner}</div><figcaption>${cap}</figcaption></figure>`;
const mock = (i) => `<div class="cs-mock" data-mock="${i}"></div>`;
const row = (h, text, visual, flip) => `<section class="cs-row${flip ? ' cs-row--flip' : ''}"><div class="cs-text"><h2>${h}</h2>${text}</div>${visual}</section>`;
const p = (...t) => t.map((x) => `<p>${x}</p>`).join('');

export const CASES = [
  {
    id: 'indmoney', name: 'INDmoney', short: 'INDmoney',
    metric: '+243%', label: 'monthly users on equity', blurb: 'Your stocks from different brokers, in one place.',
    page: equity, mount: mountEquity,
    more: '<a class="cs-link" href="../wealth-tracking/deck.html" target="_blank" rel="noopener">See the full deck ↗</a>',
  },
  {
    id: 'zepto', name: 'Zepto Cafe', short: 'Zepto', title: ['Zepto', 'Cafe'], role: 'Product Designer II · June 2024 – June 2025',
    metric: '+3.23%', label: 'product page to order', blurb: 'A Cafe built around the item, and referrals people actually shared.',
    body: () =>
      row('A Cafe that starts with the item', p('I worked on the revamp of Zepto Cafe with a SKU-first design: the food comes first, and adding it to the cart takes less time.') + stats(['+3.23%', 'conversion from', 'product page to order'], ['4%', 'faster', 'add to cart']),
        fig(mock(1), 'Zepto Cafe · Illustration', 'cs-card--phone'))
      + row('Referrals, straight from the phonebook', p('I redesigned the referral flow with new places to start from, and made sharing work straight from your phonebook.') + stats(['+60%', 'first-time buyers', 'from referrals'], ['+140%', 'growth in', 'shares']),
        fig(`<div class="ui"><h4>Invite friends</h4><ul class="ui-list" data-invite><li><i>A</i><span>Aarav</span><button type="button">Invite</button></li><li><i>M</i><span>Meera</span><button type="button">Invite</button></li><li><i>K</i><span>Kabir</span><button type="button">Invite</button></li><li><i>R</i><span>Riya</span><button type="button">Invite</button></li></ul></div>`, 'Phonebook sharing · Interactive illustration'), true)
      + row('Reaching the first order', p('Growth experiments such as “Free Cash” ran on the homepage and at the moments people check on their order.') + stats(['12%', 'uplift in', 'first-time buyer conversion']),
        fig(`<div class="ui ui--cash"><span>Free Cash</span><b>₹100</b><p>Added for your first order</p><em>Use it now</em></div>`, 'Free Cash · Illustration, sample amount'))
      + row('A support tool in 10 days', p('I owned and shipped an internal ticketing tool that replaced the third-party support system, designed around how agents work.') + stats(['10 days', 'from start', 'to shipped']),
        fig(`<div class="ui"><h4>Open tickets</h4><ul class="ui-list ui-list--rows"><li><span>Order arrived late</span><em>New</em></li><li><span>Item missing</span><em>Replying</em></li><li><span>Refund status</span><em>Solved</em></li></ul></div>`, 'Agent queue · Illustration'), true)
      + `<p class="cs-say">Search experiments on category pages also lifted add to cart by <b>2 to 2.4%</b> in dairy, biscuits, and fruit and vegetables.</p>`,
  },
  {
    id: 'zee5', name: 'Zee5', short: 'Zee5', title: ['Zee5', 'Commerce'], role: 'Product Designer · June 2023 – June 2024',
    metric: '₹1.5 Cr', label: 'expected revenue', blurb: 'Shopping what you see on screen, without leaving the show.',
    body: () =>
      row('Shop what you’re watching', p('I designed Content-led Commerce, a flagship feature that lets people shop from inside what they are watching on Zee5.') + stats(['₹1.5 Cr', 'expected', 'revenue'], ['3.2L+', 'expected', 'leads']),
        fig(mock(2), 'Content-led Commerce · Illustration', 'cs-card--phone'))
      + row('Shopping that stays out of the way', p('People open Zee5 to watch. Shopping had to fit around that, so it was merged into viewing without affecting engagement metrics.'),
        fig(`<div class="ui ui--player" data-player><div class="ui-video"><i></i></div><div class="ui-shop"><b>In this scene</b><span></span><span></span></div><button type="button" aria-pressed="true">Hide products</button></div>`, 'Products beside the player · Interactive illustration'), true)
      + row('Auditing how people subscribe', p('I ran a UX audit of the subscription flows using heuristic evaluation and the NPCI model, then started a complete revamp with stakeholders.'),
        fig(`<div class="ui"><h4>Heuristic evaluation</h4><ul class="ui-list ui-list--rows"><li><span>Visibility of status</span></li><li><span>User control</span></li><li><span>Error prevention</span></li><li><span>Help and recovery</span></li></ul></div>`, 'Audit checklist · Illustration')),
  },
  {
    id: 'nift', name: 'NIFT Delhi', short: 'NIFT', title: ['NIFT', 'Delhi'], role: 'Masters in Experience Design',
    metric: 'AIR 18', label: 'in the entrance exam', blurb: 'Where the journey into experience design took off.',
    body: () =>
      row('Where it took off', p('I studied for my Masters in Experience Design at NIFT, Delhi, after ranking 18th in India in the entrance exam.') + stats(['AIR 18', 'NIFT', 'entrance exam']),
        fig(mock(3), 'Boarding pass', 'cs-card--phone'))
      + row('Where it led', p('From there, streaming at Zee5, quick commerce at Zepto, and now wealth at INDmoney.'),
        fig(`<div class="ui"><h4>Onward flights</h4><ul class="ui-list ui-list--rows"><li><button type="button" data-go="zee5"><span>Zee5</span><em>2023 – 2024</em></button></li><li><button type="button" data-go="zepto"><span>Zepto</span><em>2024 – 2025</em></button></li><li><button type="button" data-go="indmoney"><span>INDmoney</span><em>2025 – now</em></button></li></ul></div>`, 'Tap a stop to read about it'), true),
  },
];
