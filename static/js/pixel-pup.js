// A single 14 × 10 sprite, drawn at the display's pixel density.
const navbar = document.getElementById('navbar');
const menu = document.getElementById('navMenu');
const compact = matchMedia('(max-width: 980px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const lane = document.createElement('div');
lane.className = 'pup-lane';
lane.setAttribute('aria-hidden', 'true');
navbar.append(lane);

const pup = document.createElement('canvas');
pup.className = 'pixel-pup';
pup.setAttribute('aria-hidden', 'true');
const ctx = pup.getContext('2d');
const palette = {
    c: '#00d4ff', b: '#469eff', p: '#6c63ff', n: '#050914', w: '#f5f7fa'
};
const strides = [[1, 0], [0, 1], [-1, 0], [0, -1]];
let direction = 1;
let pixelSize;

function sizeSprite() {
    pixelSize = Math.ceil((compact.matches ? 1.5 : 2) * devicePixelRatio);
    pup.width = 14 * pixelSize;
    pup.height = 10 * pixelSize;
    ctx.imageSmoothingEnabled = false;
}

function block(color, x, y, w = 1, h = 1) {
    ctx.fillStyle = palette[color];
    ctx.fillRect(x, y, w, h);
}

function draw({ step = -1, wag = 0, blink = false, tilt = false, breathe = false } = {}) {
    ctx.setTransform(direction * pixelSize, 0, 0, pixelSize, direction < 0 ? pup.width : 0, 0);
    ctx.clearRect(0, 0, 14, 10);
    const [reach, lift] = strides[step] || [0, 0];

    // Back paws, tail, torso and front paws.
    block('p', 4 + reach, 7, 1, 2);
    block('p', 7 - reach, 7, 1, 2);
    block('b', 1, 5, 2, 1);
    block('c', 0, 4 + wag, 2, 1);
    block('w', 0, 3 + wag);
    block('b', 2, 5, 8, 3);
    block('c', 3, breathe ? 4 : 5, 5, 1);
    block('w', 5, 7, 3, 1);
    block('b', 3 - reach, 8, 2, lift > 0 ? 1 : 2);
    block('b', 8 + reach, 8, 2, lift < 0 ? 1 : 2);
    block('w', 4 - reach, lift > 0 ? 8 : 9);
    block('w', 9 + reach, lift < 0 ? 8 : 9);

    // Collar, floppy ear, blue forehead and white muzzle.
    block('p', 7, 6, 4);
    block('w', 10, 7);
    block('c', 8, 0, 4, 2);
    block('b', 7, 1, 6, 4);
    block('c', 8, 1, 4, 2);
    block('b', 8, 5, 4);
    block('p', 6, tilt ? 1 : 2, 3, 3);
    block('p', 6, tilt ? 4 : 5, 2);
    block('w', 10, 4, 4);
    block('w', 10, 5, 3);
    block('n', 12, tilt ? 2 : 3, 2, 2);
    block('n', 10, blink ? 3 : 2, 1, blink ? 1 : 2);
    if (!blink) block('w', 11, 2);
}

let x = null;
let target = 0;
let frame;
let idleTimer;
let idleCount = 0;
let activeLink;
let trickIndex = 0;
const tricks = ['jump', 'wag', 'flip', 'tilt'];

function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(idleTimer);
}

function place(y = 0, rotation = 0) {
    // Keep the center in navbar-local coordinates, even during a reversal.
    pup.style.transform = compact.matches ? '' :
        `translate3d(${Math.round(x - 14)}px, ${Math.round(y)}px, 0) rotate(${rotation}deg)`;
}

function rest() {
    place();
    draw();
    if (reduced.matches || document.hidden || compact.matches) return;

    // Sleep between gestures instead of running a permanent animation loop.
    idleTimer = setTimeout(() => {
        const gesture = idleCount++ % 4;
        const start = performance.now();
        function gestureFrame(now) {
            const t = now - start;
            draw({
                blink: gesture === 1 && t < 125,
                tilt: gesture === 3 && t < 440,
                wag: gesture === 0 ? Math.round(Math.sin(t / 60)) : 0,
                breathe: gesture === 2 && t < 360
            });
            if (t < 560) frame = requestAnimationFrame(gestureFrame);
            else rest();
        }
        frame = requestAnimationFrame(gestureFrame);
    }, 2500);
}

function spark(left, bottom, dx, dy) {
    if (lane.childElementCount >= 11) return;
    const dot = document.createElement('i');
    dot.style.left = Math.round(left) + 'px';
    dot.style.bottom = Math.round(bottom) + 'px';
    if (Math.random() < .5) dot.style.background = 'var(--accent)';
    lane.append(dot);
    dot.animate([
        { opacity: .8, transform: 'translate(0, 0)' },
        { opacity: 0, transform: `translate(${dx}px,${dy}px)` }
    ], { duration: 240, easing: 'ease-out' }).onfinish = () => dot.remove();
}

function trick(kind) {
    const start = performance.now();
    const flip = kind === 'flip' || kind === 'special';
    const duration = flip ? 460 : kind === 'land' ? 180 : 360;
    let burst = kind === 'special';
    function animate(now) {
        const t = Math.min(1, (now - start) / duration);
        if (t >= 1) return rest();
        const arc = Math.sin(Math.PI * t);
        if (burst && t > .36) {
            burst = false;
            for (let i = -3; i <= 3; i++) spark(x + i * 3, 11, i * 6, -12 - Math.random() * 10);
        }
        const jump = flip ? 7 : kind === 'jump' ? 10 : kind === 'land' ? 3 : 0;
        place(-jump * arc, flip ? -direction * 360 * t : 0);
        draw({ wag: Math.round(Math.sin(t * (kind === 'wag' ? 21 : 7))), tilt: kind === 'tilt' });
        frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
}

function runTo(end, arrival = 'land') {
    stop();
    target = end;
    const from = x;
    const distance = end - from;
    if (Math.abs(distance) < 1) return trick(arrival);
    direction = Math.sign(distance);
    const start = performance.now();
    const duration = Math.min(800, 300 + Math.abs(distance) * .68);
    let lastSpark = 0;
    function run(now) {
        const elapsed = now - start;
        const t = Math.max(0, (elapsed - 55) / duration);
        if (t >= 1) {
            x = end;
            place();
            return trick(arrival);
        }
        const ease = t * t * (3 - 2 * t);
        x = from + distance * ease - direction * 2 * Math.min(1, elapsed / 55) * (1 - ease);
        const step = Math.floor(elapsed / 90) % 4;
        place(-3 * Math.abs(Math.sin(elapsed / 57)));
        draw({ step, wag: (step % 2) * 2 - 1 });
        if (t > .06 && t < .9 && now - lastSpark > 48) {
            spark(x - direction * 13, 6 + Math.random() * 6, -direction * 7, -4);
            lastSpark = now;
        }
        frame = requestAnimationFrame(run);
    }
    frame = requestAnimationFrame(run);
}

const destinations = [...navbar.querySelectorAll('.nav-menu a, .nav-cta')].map(link => ({
    link, section: document.querySelector(link.hash)
}));

function select(link, { resize = false, action = null } = {}) {
    const changed = activeLink !== link;
    if (!changed && !resize && !action) return;
    activeLink?.removeAttribute('aria-current');
    activeLink = link;
    link.setAttribute('aria-current', 'location');

    if (compact.matches) {
        stop();
        x = null;
        // The menu itself hides the sprite while collapsed.
        (menu.contains(link) ? link : lane).append(pup);
        rest();
        return;
    }

    const rect = link.getBoundingClientRect();
    const end = rect.left + rect.width / 2 - lane.getBoundingClientRect().left;
    if (pup.parentNode !== lane) lane.append(pup);
    if (x === null || resize || reduced.matches || document.hidden) {
        stop();
        const first = x === null;
        target = x = end;
        place();
        draw();
        if (first && !reduced.matches && !document.hidden) trick('land');
        else rest();
    } else {
        runTo(end, action || 'land');
    }
}

function sectionAtScroll() {
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
        return destinations.at(-1).link;
    }
    const marker = Math.max(110, innerHeight * .28);
    return (destinations.findLast(({ section }) => section.getBoundingClientRect().top <= marker)
        || destinations[0]).link;
}

// Hold the clicked destination through intermediate scroll events.
let pendingLink;
let settleTimer;
let lastClicked;
let clicks = [];

function release() {
    clearTimeout(settleTimer);
    pendingLink = null;
    select(sectionAtScroll());
}

function settleAfter(delay) {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(release, delay);
}

navbar.addEventListener('click', event => {
    const anchor = event.target.closest('a');
    if (!anchor || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const destination = destinations.find(item => item.link.hash === anchor.hash);
    if (!destination) return;
    const { link, section } = destination;
    event.preventDefault();
    // Abort a previous smooth scroll before targeting the newest section.
    if (pendingLink !== link) {
        if (pendingLink) window.scrollTo({ top: scrollY, behavior: 'instant' });
        if (location.hash !== link.hash) history.pushState(null, '', link.hash);
        section.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
    }
    const now = performance.now();
    clicks = link === lastClicked ? clicks.filter(time => now - time < 2000) : [];
    clicks.push(now);
    lastClicked = link;
    let action;
    if (clicks.length === 3) {
        action = 'special';
        clicks = [];
    } else if (link === activeLink) {
        action = tricks[trickIndex++ % tricks.length];
    }
    pendingLink = link;
    select(link, { action });
    settleAfter(1600);
});

window.addEventListener('scroll', () => {
    // Rendering a new section can delay scroll events. A short lull mid-trip
    // should not redirect the pup to an intermediate link.
    if (pendingLink) settleAfter(800);
    else select(sectionAtScroll());
}, { passive: true });

window.addEventListener('scrollend', () => {
    if (pendingLink && pendingLink === sectionAtScroll()) release();
});

function interrupt() {
    if (!pendingLink) return;
    window.scrollTo({ top: scrollY, behavior: 'instant' });
    release();
}
window.addEventListener('wheel', interrupt, { passive: true });
window.addEventListener('touchmove', interrupt, { passive: true });
window.addEventListener('pointerdown', event => {
    if (!navbar.contains(event.target)) interrupt();
});
window.addEventListener('popstate', () => {
    if (pendingLink?.hash !== location.hash) interrupt();
});
window.addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) interrupt();
});

// Looking toward a link does not change the destination.
navbar.addEventListener('pointerover', event => {
    const link = event.target.closest('a');
    if (!link || compact.matches || reduced.matches || x !== target) return;
    const rect = link.getBoundingClientRect();
    const delta = rect.left + rect.width / 2 - lane.getBoundingClientRect().left - x;
    if (Math.abs(delta) > 2) {
        direction = Math.sign(delta);
        draw();
    }
});

function align() {
    sizeSprite();
    select(pendingLink || sectionAtScroll(), { resize: true });
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else align();
});
reduced.addEventListener('change', align);
window.addEventListener('resize', align);
window.addEventListener('pageshow', event => {
    if (event.persisted) align();
});

sizeSprite();
const initial = destinations.find(({ link }) => link.hash === location.hash);
if (initial && scrollY === 0) {
    pendingLink = initial.link;
    settleAfter(1600);
}
select(pendingLink || sectionAtScroll());
document.fonts.ready.then(() => {
    // Preserve the initial landing when the font metrics haven't changed.
    if (compact.matches) return;
    const rect = activeLink.getBoundingClientRect();
    if (Math.abs(rect.left + rect.width / 2 - lane.getBoundingClientRect().left - target) > .5) align();
});
