// V12 · Resume.doc: the CV (assets/Saksham-Jamwal-CV.pdf) typed out as a page in an old word processor. When the PDF changes, change this too.
// The phone number is only in the PDF.
import { xp, el } from './window.js';
const PDF = new URL('../assets/Saksham-Jamwal-CV.pdf', import.meta.url).href;
const PAGE = `
<h2>Saksham Jamwal</h2>
<p class="doc__sub">Sr. Product Designer</p>
<p class="doc__sub"><a href="mailto:s.jamwal.ux@gmail.com">s.jamwal.ux@gmail.com</a> &nbsp;|&nbsp; <a href="https://www.linkedin.com/in/sakshamjamwal27/" target="_blank" rel="noopener">linkedin.com/in/sakshamjamwal27</a></p>
<h3>Work Experience</h3>
<h4>Senior Product Designer, IND Money <span>June 2025 - Present</span></h4>
<ul>
<li>Redesigned 8 <b>wealth-tracking</b> experiences across Savings, Equity, US Stocks, etc., helping users track their net worth, investments, liabilities, and portfolio insights in one place. The Equity tracking revamp alone drove <b>+243% MAU</b> growth (78K → 268K) and <b>+53%</b> visits/user.</li>
<li>Redesigned the landing pages for <b>InstaCash</b> (personal loans) and <b>InstaPlus</b> (loans against mutual funds), introducing multi-lender selection and cohort-customized mini app experiences that contributed to record quarterly disbursals of <b>~$52M (₹441 Cr)</b> on InstaCash and <b>~$21M (₹181 Cr)</b> on InstaPlus, while increasing monthly InstaCash volumes by <b>61%</b>.</li>
<li>Designed and launched INDmoney's <b>tax filing platform</b> from scratch, simplifying ITR filing for <b>US stock investors and users with foreign assets</b> through automated prefills, zero manual data entry, seamless foreign asset reporting, and guided workflows, driving <b>54K+ impressions</b>, <b>33K+ tax prefills</b>, and <b>10K+ successful filings</b> at <b>D15</b>.</li>
<li>Designed and launched <b>INDsocial</b>, INDmoney's social investing platform, enabling users to share portfolio performance, discuss market insights, and engage with the investing community, reaching <b>452K+ feed viewers</b> by <b>D30</b>.</li>
<li>Led cross-product engagement initiatives across US Stocks and Bill Payments, increasing feature activation by <b>15%</b> through contextual discovery and cross-sell experiences.</li>
</ul>
<h4>Product Designer II, Zepto <span>June 2024 - June 2025</span></h4>
<ul>
<li>Worked on the Zepto Cafe revamp, boosting PiP-to-order <b>conversion by 3.23%</b> and accelerating <b>add-to-cart time by 4%</b> with a SKU-first design.</li>
<li>Redesigned Zepto’s referral flow, driving a <b>60% increase</b> in referral FTBs and 140% growth in shares by introducing new entry points and seamless phonebook sharing.</li>
<li>Drove FTB conversion <b>uplift by 12%</b> through growth experiments like “Free Cash” and other incentive-led interventions across the homepage and order tracking touch-points.</li>
<li>Owned and shipped a <b>customer service ticketing tool in 10 days</b>, replacing the third party customer support system with a workflow-optimized, agent-friendly internal platform.</li>
<li>Achieved <b>+2–2.4% ATC lift</b> across key categories (Dairy, Biscuits, FNV) through scoped search experiments integrated on category browse pages.</li>
</ul>
<h4>Product Designer, Zee 5 <span>June 2023 - June 2024</span></h4>
<ul>
<li>Designed the flagship ‘Content-led Commerce’ feature on Zee5, expected to generate <b>₹1.5 Cr revenue</b> and <b>3.2L+ leads</b>.</li>
<li>Seamlessly merged online shopping within OTT content viewing without impacting engagement metrics.</li>
<li>Worked on <b>UX audit</b> of subscription flows using heuristic evaluation and NPCI model — initiated a complete revamp with stakeholder.</li>
</ul>
<h3>Education</h3>
<h4>Masters in Experience Design, NIFT, Delhi</h4>
<ul><li>Secured <b>AIR 18</b> in NIFT Entrance Exam</li></ul>
<h3>Skills</h3>
<p>User Research, Prototyping, Wire framing, Interaction Design, Data understanding &amp; UAT, Illustration</p>
<h3>Tools</h3>
<p>Figma, Claude, ProtoPie, Notion</p>`;
const SIZES = [75, 100, 125, 150];
export const resume = (sec, opener) => xp(sec, opener, { title: 'Resume.doc', kind: 'xp--doc', grow: true, fill(win) {
  const tools = el('div', 'xp__tools'), save = el('a', 'xp__tool', 'Save as PDF'), less = el('button', 'xp__tool', '−'), size = el('span', 'xp__size'), more = el('button', 'xp__tool', '+'), rule = el('div', 'doc__rule'), body = el('div', 'xp__body doc'), page = el('article', 'doc__page'), foot = el('footer', 'xp__foot');
  save.href = PDF; save.download = 'Saksham-Jamwal-CV.pdf'; save.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#3a5fb0" stroke="#1d3a7a" d="M1.500 1.500h11l2 2v11h-13Z"/><path fill="#fff" d="M4 9h8v5H4Z"/><path fill="#d6deee" d="M4.500 2h6v4h-6Z"/><path fill="#1d3a7a" d="M8.500 2.600h1.300v2.700H8.500Z"/></svg>');
  less.setAttribute('aria-label', 'Smaller text'); more.setAttribute('aria-label', 'Bigger text'); size.setAttribute('aria-live', 'polite'); rule.setAttribute('aria-hidden', 'true');
  let n = 1; const zoom = (i) => { n = i; page.style.setProperty('--z', SIZES[n] / 100); size.textContent = `${SIZES[n]}%`; less.disabled = !n; more.disabled = n === SIZES.length - 1; };
  less.addEventListener('click', () => zoom(n - 1)); more.addEventListener('click', () => zoom(n + 1)); zoom(1);
  page.innerHTML = PAGE; body.tabIndex = 0; body.setAttribute('role', 'region'); body.setAttribute('aria-label', 'Resume'); body.append(page);
  const zooms = el('div', 'xp__zoom'); zooms.append(less, size, more); tools.append(save, zooms);
  foot.append(el('span', '', 'Page 1 of 1'), el('span', '', `${page.textContent.trim().split(/\s+/).length} words`)); win.append(tools, rule, body, foot);
  return () => { body.scrollTop = 0; };
} });
