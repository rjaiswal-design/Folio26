// The first phone's screen loads the way an app does: the numbers come up one row after another, and the chart draws itself from its first point to its last.
// The screen is one long picture, so this lays strips of it over a dark cover, moves those in, and then takes the whole layer away
const PX = 92.6 / 750;   // a pixel of the picture, in cqw of the phone
const ROWS = [[0, 80], [80, 168], [168, 228], [228, 330], [330, 425], [1050, 1136], [1140, 1330]];   // top and bottom of each row
const CHART = [425, 1046], FROM = 33, TO = 711, STEP = 6;
// how high the line is every six pixels, read off the picture, so the dot can ride along it
const LINE = [870, 870, 845, 845, 860, 865, 867, 877, 871, 836, 832, 828, 836, 872, 868, 871, 893, 900, 900, 884, 860, 879, 894, 913, 953, 969, 943, 936, 928, 878, 879, 876, 865, 865, 875, 887, 890, 897, 897, 875, 831, 816, 816, 811, 793, 795, 793, 808, 814, 813, 816, 811, 839, 837, 832, 872, 897, 887, 862, 867, 869, 851, 847, 861, 868, 846, 851, 849, 856, 844, 830, 800, 789, 798, 800, 824, 815, 777, 738, 724, 718, 737, 734, 760, 733, 630, 623, 628, 665, 685, 694, 696, 706, 711, 701, 711, 718, 671, 682, 714, 714, 687, 692, 735, 695, 697, 619, 570, 503, 508, 484, 501, 470, 463];
const OUT = 'cubic-bezier(.23, 1, .32, 1)', DRAW = 'cubic-bezier(.45, .05, .3, 1)';
const cq = (n) => `${(n * PX).toFixed(3)}cqw`;

export function boot(face) {
  const screen = face.querySelector('.eq-screen'), src = screen.querySelector('.eq-pane').getAttribute('src'), layer = document.createElement('div'), lid = document.createElement('div');
  layer.className = 'eq-boot'; lid.className = 'eq-lid';   // the lid hides the broker tabs, which are part of the phone's own picture
  const strip = ([a, b]) => { const el = document.createElement('div'); el.style.cssText = `top:${cq(a)};height:${cq(b - a)}`; el.innerHTML = `<img src="${src}" alt="" style="top:${cq(-a)}" />`; layer.append(el); return el; };
  const rows = ROWS.map(strip), chart = strip(CHART), dot = document.createElement('i'); layer.append(dot); screen.append(layer); face.append(lid);
  const clear = () => { layer.remove(); lid.remove(); };
  return { clear, play(delay) {
    lid.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, delay, easing: 'ease', fill: 'both' });
    rows.forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(5cqw)', filter: 'blur(1.4cqw)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 480, delay: delay + 70 + i * 65, easing: OUT, fill: 'both' }));
    const time = { duration: 1150, delay: delay + 300, easing: DRAW, fill: 'both' }, right = (x) => `inset(-4cqw ${(100 - x / 7.5).toFixed(2)}% 0 0)`;
    dot.animate(LINE.map((y, i) => ({ transform: `translate(${cq(FROM + i * STEP)}, ${cq(y)})` })), time);
    dot.animate([{ opacity: 0 }, { opacity: 1, offset: .06 }, { opacity: 1, offset: .86 }, { opacity: 0 }], { duration: 1420, delay: delay + 300, fill: 'both' });
    return chart.animate([{ clipPath: right(FROM) }, { clipPath: right(TO + 2) }], time).finished.then(() => new Promise((r) => setTimeout(r, 280))).then(clear);
  } };
}
