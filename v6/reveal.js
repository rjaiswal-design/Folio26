// Text dissolves in, the same way everywhere: headlines letter by letter, the lines under them word by word.
// The pieces are <x-dz> rather than <span>, so a section's own span styles don't reach them. They stay inline, so nothing moves or re-wraps. A piece shows once its line, or the line's parent, is .on or .in
export function pieces(el, wait = 0) {
  if (el.dataset.dz !== undefined) return el; el.dataset.dz = '';
  const head = /^H\d$/.test(el.tagName), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
  if (head && !el.querySelector('[data-count]')) el.setAttribute('aria-label', el.innerText.replace(/\s+/g, ' ').trim());
  let i = 0; el.style.setProperty('--wait', `${wait}ms`); el.style.setProperty('--step', head ? '10ms' : '12ms'); el.style.setProperty('--soft', head ? '.2em' : '.4em');
  nodes.forEach((n) => {
    if (n.parentElement.closest('[data-count]')) return;
    const out = document.createDocumentFragment();
    n.textContent.split(head ? /(\s+|(?<=\S)(?=\S))/ : /(\s+)/).forEach((t) => { if (!t) return; if (!t.trim()) return out.append(t); const s = document.createElement('x-dz'); s.className = 'dz'; s.style.setProperty('--i', i++); s.textContent = t; out.append(s); });
    n.replaceWith(out);
  });
  return el;
}
// lines that dissolve in when they're scrolled to: [element, how long it waits]
export function onSight(list, scroller) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root: scroller, rootMargin: '0px 0px -26% 0px', threshold: .4 });
  list.forEach(([el, wait]) => io.observe(pieces(el, wait))); return () => io.disconnect();
}
