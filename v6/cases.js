// V6 · the case studies. Facts and figures come from the CV and the Wealth Tracking deck; anything drawn
// rather than shipped is captioned as an illustration.
const A = '../wealth-tracking/assets/';
const shot = (n, alt) => `<img src="${A}${n}@2x.png" alt="${alt}" loading="lazy" decoding="async" />`;
const stats = (...s) => `<dl class="cs-stats">${s.map(([n, t, d]) => `<div><dt>${n}</dt><dd>${t}${d ? `<b>${d}</b>` : ''}</dd></div>`).join('')}</dl>`;
// a visual with a caption; `mock` borrows one of the live screens from the plane's windows (drawer.js fills it in)
const fig = (inner, cap, cls = '') => `<figure class="cs-fig"><div class="cs-card ${cls}">${inner}</div><figcaption>${cap}</figcaption></figure>`;
const mock = (i) => `<div class="cs-mock" data-mock="${i}"></div>`;
const row = (h, text, visual, flip) => `<section class="cs-row${flip ? ' cs-row--flip' : ''}"><div class="cs-text"><h2>${h}</h2>${text}</div>${visual}</section>`;
const p = (...t) => t.map((x) => `<p>${x}</p>`).join('');
// tabs: [label, panel]; the buttons sit under the panels, as segmented controls
const tabs = (name, list) => `<div class="cs-tabs">${list.map(([, html], i) => `<div class="cs-tabs__panel" role="tabpanel" id="${name}-${i}"${i ? ' hidden' : ''}>${html}</div>`).join('')}
  <div class="cs-seg" role="tablist">${list.map(([l], i) => `<button type="button" role="tab" aria-controls="${name}-${i}" aria-selected="${!i}">${l}</button>`).join('')}</div></div>`;
const pair = (a, b, n, t) => `<div class="cs-pair"><div>${shot(a, 'Before')}<span>Before</span></div><div>${shot(b, 'After')}<span>After</span></div></div><p class="cs-pair__stat"><b>${n}</b> ${t}</p>`;
const gallery = (title, items) => `<div class="cs-shelf"><h3>${title}</h3><div class="cs-shelf__row">${items.map(([n, c]) => `<figure>${shot(n, c)}<figcaption>${c}</figcaption></figure>`).join('')}</div></div>`;

export const CASES = [
  {
    id: 'indmoney', name: 'INDmoney', short: 'INDmoney', title: ['INDmoney', 'Wealth'], role: 'Senior Product Designer · June 2025 – Present',
    logo: `<img class="cs-logo" src="${A}s01-ind.svg" alt="" />`,
    metric: '+243%', label: 'monthly users on equity', blurb: 'Eight ways of tracking money, brought into one view people come back to.',
    body: () =>
      row('One view of everything you own', p('When I joined, INDmoney already had tracking products. They were scattered across the app, fairly flat, and the information was often not useful or accurate.', 'We started by bringing every asset into the NetWorth View: one place to see your overall net worth, broken down into assets and liabilities.'),
        fig(shot('s10-iphone', 'NetWorth View showing total net worth and a breakdown by asset'), 'NetWorth View', 'cs-card--phone'))
      + row('Two halves of a portfolio, together', p('Some people hold stocks through INDmoney, some through other brokers, and some through both. Those two halves lived in different places, and All Brokers only listed what you held.', 'We rebuilt equity tracking around the whole portfolio, from the overall value down to a single stock.')
        + stats(['+243%', 'monthly users on equity', '78K → 268K'], ['+53%', 'visits per user', '6.4 → 9.8 a month']),
        fig(tabs('eq', [['After', shot('s23-phone2-indstocks', 'After: one portfolio value with its history, across brokers')], ['Before', shot('s19-phone-allbrokers', 'Before: a plain list of linked brokers')]]), 'Equity tracking · Tap to compare', 'cs-card--phone cs-card--tabs'), true)
      + row('The same idea, for every asset', p('Seeing money and understanding it are different things. People should know where their money is, how they invested it, and how it is changing.', 'So the approach that worked for equity went on to savings accounts, bonds and deposits.'),
        fig(tabs('as', [['Savings', pair('s26-phone1', 's26-phone2', '+115%', 'monthly users, 82K → 177K')], ['Bonds', pair('s27-phone1', 's27-phone2', '+208.8%', 'monthly users, 33K → 102K')], ['Deposits', pair('s28-phone1', 's28-phone2', '+3%', 'monthly users, 96K → 99K')]]), 'Before and after, by asset · Tap to switch', 'cs-card--tabs'))
      + row('The rest of a financial life', p('New trackers and integrations brought in more of what people own, so they no longer had to piece it together from different places.') + stats(['+30%', 'monthly users on the new trackers', '76K → 100K']),
        fig(shot('s30-strip', 'Trackers for gold, silver, US stocks, PPF and PMS'), 'New trackers', 'cs-card--wide'), true)
      + `<p class="cs-say">Today INDmoney tracks <b>₹5,00,000 Cr</b> of portfolios for about <b>2.9M</b> people every month.</p>`
      + `<section class="cs-inside"><h2>Inside the app</h2>`
      + gallery('From net worth to a single stock', [['s23-phone1-dashboard', 'Net worth'], ['s23-phone3-holdings', 'Holdings'], ['s23-phone4-stock', 'A single stock']])
      + gallery('Banks, bonds and deposits', [['s26-phone2', 'Banks'], ['s27-phone2', 'Bonds'], ['s28-phone2', 'Deposits']]) + `</section>`
      + `<section class="cs-also"><h2>Also at INDmoney</h2><div><article><b>61%</b><h3>InstaCash</h3><p>more in monthly volumes, after new landing pages with a choice of lenders.</p></article><article><b>10K+</b><h3>Tax filing</h3><p>successful filings by day 15, on a platform designed from scratch.</p></article><article><b>452K+</b><h3>INDsocial</h3><p>feed viewers by day 30, on a new social investing platform.</p></article></div></section>`,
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
