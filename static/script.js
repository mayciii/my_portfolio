

document.addEventListener('DOMContentLoaded', () => {

    /* ─── JS READY FLAG (enables CSS reveal hiding) ─── */
    document.body.classList.add('js-ready');

    /* ─── HERO: always visible on load ─── */
    document.querySelectorAll('.hero.reveal').forEach(el => el.classList.add('visible'));


    /* ══════════════════════════════════════
       TYPING ANIMATION
       ══════════════════════════════════════ */
    const typingEl = document.querySelector('.typing');
    if (typingEl) {
        const fullText = typingEl.textContent.trim();
        typingEl.textContent = '';
        let i = 0;
        const type = () => {
            if (i < fullText.length) {
                typingEl.textContent += fullText.charAt(i++);
                setTimeout(type, 75 + Math.random() * 45);
            }
        };
        setTimeout(type, 700);
    }

    /* ══════════════════════════════════════
       INTERSECTION OBSERVER — REVEAL
       ══════════════════════════════════════ */
    if (!('IntersectionObserver' in window)) {
        document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
    }

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });

    document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

    /* ══════════════════════════════════════
       STAGGER CHILDREN (skills, projects, certs)
       ══════════════════════════════════════ */
    const staggerObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const children = entry.target.querySelectorAll(
                '.skill-card, .project-card, .timeline-item'
            );
            children.forEach((child, i) => {
                child.style.opacity = '0';
                child.style.transform = 'translateY(28px)';
                setTimeout(() => {
                    child.style.transition = `opacity 520ms cubic-bezier(.25,.46,.45,.94) ${i * 70}ms, transform 520ms cubic-bezier(.25,.46,.45,.94) ${i * 70}ms`;
                    child.style.opacity = '1';
                    child.style.transform = 'none';
                }, 60);
            });
            staggerObserver.unobserve(entry.target);
        });
    }, { threshold: 0.04 });

    document.querySelectorAll('.skills-grid, .projects-grid, .experience-timeline')
        .forEach(g => staggerObserver.observe(g));

    const track = document.getElementById('experience-track');
    if (track) {
        const controls = document.querySelector('.experience-controls');
        const [previous, next] = controls.querySelectorAll('button');
        const updateControls = () => {
            const max = track.scrollWidth - track.clientWidth;
            controls.hidden = max <= 1;
            previous.disabled = track.scrollLeft <= 1;
            next.disabled = track.scrollLeft >= max - 1;
        };
        const move = direction => {
            const step = track.firstElementChild.getBoundingClientRect().width
                + parseFloat(getComputedStyle(track).columnGap);
            track.scrollBy({
                left: direction * step,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
            });
        };
        previous.addEventListener('click', () => move(-1));
        next.addEventListener('click', () => move(1));
        track.addEventListener('keydown', event => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                move(event.key === 'ArrowRight' ? 1 : -1);
            }
        });
        track.addEventListener('scroll', updateControls, { passive: true });
        new ResizeObserver(updateControls).observe(track);
        updateControls();
    }

    /* ══════════════════════════════════════
       SKILL BAR ANIMATION
       Animate width when bars enter viewport
       ══════════════════════════════════════ */
    const barObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.querySelectorAll('.skill-bar-fill').forEach((bar, i) => {
                const targetWidth = bar.style.getPropertyValue('--level') || '0%';
                // Reset to 0, then animate to target after a small delay
                bar.style.setProperty('--level', '0%');
                setTimeout(() => {
                    bar.style.transition = `width 1.1s cubic-bezier(.25,.46,.45,.94) ${i * 80}ms`;
                    bar.style.setProperty('--level', targetWidth);
                }, 100 + i * 80);
            });
            barObserver.unobserve(entry.target);
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.skills-grid').forEach(g => barObserver.observe(g));

    // Navigation
    const navbar = document.getElementById('navbar');
    const navToggle = navbar.querySelector('.nav-toggle');
    const navMenu = document.getElementById('navMenu');
    const root = document.documentElement;
    const compactNav = matchMedia('(max-width: 980px)');

    function setMenu(open) {
        navMenu.classList.toggle('open', open);
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    }

    navToggle.addEventListener('click', () => setMenu(!navMenu.classList.contains('open')));
    compactNav.addEventListener('change', () => setMenu(false));
    document.addEventListener('click', event => {
        if (navMenu.classList.contains('open') && !navToggle.contains(event.target)) setMenu(false);
    });
    document.addEventListener('focusin', event => {
        if (navMenu.classList.contains('open') && !navbar.querySelector('nav').contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && navMenu.classList.contains('open')) {
            setMenu(false);
            navToggle.focus();
        }
    });

    const destinations = [...navbar.querySelectorAll('.nav-menu a, .nav-cta')].map(link => ({
        link, section: document.querySelector(link.hash)
    }));
    let currentLink;

    function updateNavigation(resized = false) {
        const atEnd = window.scrollY + innerHeight >= root.scrollHeight - 2;
        const marker = Math.max(110, innerHeight * .28);
        const active = destinations.findLast(({ section }) => atEnd || section.getBoundingClientRect().top <= marker);
        const link = (active || destinations[0]).link;
        if (!resized && link === currentLink) return;
        if (link !== currentLink) {
            currentLink?.removeAttribute('aria-current');
            link.setAttribute('aria-current', 'location');
            currentLink = link;
        }
        if (!compactNav.matches) {
            const inMenu = navMenu.contains(link);
            navMenu.style.setProperty('--line-width', (inMenu ? link.offsetWidth : 0) + 'px');
            if (inMenu) navMenu.style.setProperty('--line-x', link.offsetLeft + 'px');
        }
    }

    window.addEventListener('scroll', () => updateNavigation(), { passive: true });
    window.addEventListener('resize', () => updateNavigation(true));
    document.fonts.ready.then(() => updateNavigation(true));
    updateNavigation();

    /* ══════════════════════════════════════
       SKILL CARD 3D TILT
       ══════════════════════════════════════ */
    document.querySelectorAll('.skill-card').forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width  - 0.5;
            const y = (e.clientY - rect.top)  / rect.height - 0.5;
            card.style.transform = `perspective(420px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateY(-5px)`;
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
        });
    });

    /* ══════════════════════════════════════
       PROJECT CARD PARALLAX MEDIA
       ══════════════════════════════════════ */
    document.querySelectorAll('.project-card').forEach(card => {
        const media = card.querySelector('.project-media');
        if (!media) return;
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width;
            const y = (e.clientY - rect.top)  / rect.height;
            media.style.backgroundPosition = `${x * 20}% ${y * 20}%`;
        });
        card.addEventListener('mouseleave', () => {
            media.style.backgroundPosition = '';
        });
    });

    // Certificate gallery
    const dialog = document.getElementById('cert-dialog');
    const cards = [...document.querySelectorAll('#cert-grid .cert-card')];
    if (dialog && cards.length) {
        const toggle = document.querySelector('.cert-toggle');
        const stage = dialog.querySelector('.cert-stage');
        const fallback = stage.querySelector('.cert-fallback');
        const verify = dialog.querySelector('.cert-verify');
        const count = dialog.querySelector('.cert-count');
        const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
        let index = 0;
        let galleryScroll = 0;
        let closing = false;

        for (const logo of document.querySelectorAll('.cert-logo img')) {
            logo.addEventListener('error', () => logo.remove(), { once: true });
            if (logo.complete && !logo.naturalWidth) logo.remove();
        }

        toggle?.addEventListener('click', () => {
            const expanded = toggle.getAttribute('aria-expanded') !== 'true';
            toggle.setAttribute('aria-expanded', String(expanded));
            toggle.querySelector('span').textContent = expanded ? 'Show Less' : 'View All Certificates';
            cards.forEach((card, i) => card.hidden = !expanded && i >= 6);
        });

        // Reuse in-flight downloads as well as images already decoded by the browser.
        const previews = new Map();
        function getPreview(card, priority = 'low') {
            const src = card.dataset.image;
            if (!src) return;
            let img = previews.get(src);
            if (!img) {
                img = new Image();
                img.decoding = 'async';
                img.fetchPriority = priority;
                previews.set(src, img);
                img.addEventListener('error', () => previews.delete(src), { once: true });
                img.src = src;
            }
            if (priority === 'high') img.fetchPriority = 'high';
            return img;
        }

        if (!navigator.connection?.saveData) {
            const warmup = new IntersectionObserver(entries => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    warmup.unobserve(entry.target);
                    getPreview(entry.target);
                }
            }, { rootMargin: '900px 0px' });
            cards.forEach(card => warmup.observe(card));
        }

        function previewPDF(url, title) {
            if (!url) {
                fallback.hidden = false;
                return;
            }
            const pdf = document.createElement('object');
            pdf.type = 'application/pdf';
            pdf.data = url + '#view=Fit&navpanes=0';
            pdf.setAttribute('aria-label', title);
            const open = document.createElement('a');
            open.href = url;
            open.target = '_blank';
            open.rel = 'noopener';
            open.textContent = 'Open certificate PDF ↗';
            open.className = 'cert-fallback';
            pdf.append(open);
            stage.append(pdf);
        }

        function showCertificate(next) {
            index = (next + cards.length) % cards.length;
            const card = cards[index];
            const { pdf, url } = card.dataset;
            const title = card.querySelector('.cert-title').textContent;
            const issuer = card.querySelector('.cert-issuer').textContent;
            const date = card.querySelector('.cert-date').textContent;
            dialog.querySelector('#cert-name').textContent = title;
            dialog.querySelector('#cert-detail').textContent = issuer + ' · ' + date;
            if (count) count.textContent = (index + 1) + ' / ' + cards.length;
            verify.hidden = !url;
            verify.href = url;
            fallback.querySelector('span').hidden = !url;
            stage.replaceChildren(fallback);
            fallback.hidden = true;
            const img = getPreview(card, 'high');
            stage.removeAttribute('aria-busy');
            if (img) {
                img.alt = title + ' — ' + issuer;
                if (!img.complete) stage.setAttribute('aria-busy', 'true');
                img.onload = () => {
                    if (stage.contains(img)) stage.removeAttribute('aria-busy');
                };
                img.onerror = () => {
                    if (!stage.contains(img)) return;
                    stage.removeAttribute('aria-busy');
                    img.remove();
                    previewPDF(pdf, title);
                };
                stage.append(img);
            } else {
                previewPDF(pdf, title);
            }
            dialog.scrollTop = 0;
        }

        const enter = [{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'scale(1)' }];
        cards.forEach((card, i) => card.addEventListener('click', () => {
            galleryScroll = window.scrollY;
            showCertificate(i);
            dialog.showModal();
            if (motion.matches) dialog.animate(enter, { duration: 200, easing: 'ease-out' });
        }));

        async function closePreview() {
            if (closing) return;
            closing = true;
            if (motion.matches) {
                await dialog.animate(enter, { duration: 150, direction: 'reverse' }).finished;
            }
            dialog.close();
            stage.replaceChildren(fallback);
            stage.removeAttribute('aria-busy');
            window.scrollTo({ top: galleryScroll, behavior: 'instant' });
            closing = false;
        }

        dialog.querySelector('.cert-close').addEventListener('click', closePreview);
        dialog.addEventListener('click', event => {
            if (event.target === dialog) closePreview();
        });
        dialog.addEventListener('cancel', event => {
            event.preventDefault();
            closePreview();
        });
        dialog.querySelector('.cert-prev')?.addEventListener('click', () => showCertificate(index - 1));
        dialog.querySelector('.cert-next')?.addEventListener('click', () => showCertificate(index + 1));
        dialog.addEventListener('keydown', event => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                showCertificate(index + (event.key === 'ArrowRight' ? 1 : -1));
            }
        });

        let touchStart;
        stage.addEventListener('touchstart', event => {
            touchStart = event.touches.length === 1 ? event.touches[0] : null;
        }, { passive: true });
        stage.addEventListener('touchend', event => {
            if (!touchStart) return;
            const dx = event.changedTouches[0].clientX - touchStart.clientX;
            const dy = event.changedTouches[0].clientY - touchStart.clientY;
            touchStart = null;
            if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                showCertificate(index + (dx < 0 ? 1 : -1));
            }
        });
    }


    /* ══════════════════════════════════════
       CURSOR GLOW (desktop / pointer devices only)
       ══════════════════════════════════════ */
    if (window.matchMedia('(pointer: fine)').matches) {
        const glow = document.createElement('div');
        glow.style.cssText = `
            position: fixed;
            width: 340px; height: 340px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(108,99,255,0.065) 0%, transparent 70%);
            pointer-events: none;
            z-index: 0;
            transform: translate(-50%, -50%);
            transition: left 130ms linear, top 130ms linear;
            will-change: left, top;
        `;
        document.body.appendChild(glow);
        window.addEventListener('mousemove', (e) => {
            glow.style.left = e.clientX + 'px';
            glow.style.top  = e.clientY + 'px';
        }, { passive: true });
    }

});

const contactForm = document.querySelector('.contact-form');
contactForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = contactForm.querySelector('button');
    if (button.disabled) return;

    const label = button.querySelector('span');
    const status = contactForm.querySelector('.contact-status');
    const fields = contactForm.querySelectorAll('[required]');
    const data = new FormData(contactForm);
    button.disabled = true;
    fields.forEach(field => field.readOnly = true);
    label.textContent = 'Sending…';
    status.textContent = '';
    status.classList.remove('error');

    try {
        const response = await fetch(contactForm.action, {
            method: 'POST',
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
            body: data
        });
        const result = await response.json();
        if (response.ok && result.success) {
            contactForm.reset();
            status.textContent = 'Thanks! Your message has been sent.';
        } else {
            status.classList.add('error');
            status.textContent = result.error || 'Unable to send. Please try again later.';
        }
    } catch {
        status.classList.add('error');
        status.textContent = 'Could not confirm delivery. Check your connection or use the email link.';
    } finally {
        fields.forEach(field => field.readOnly = false);
        button.disabled = false;
        label.textContent = 'Send Message';
    }
});
