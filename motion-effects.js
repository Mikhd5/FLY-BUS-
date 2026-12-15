(() => {
  const root = document.documentElement;
  root.classList.add('motion-enabled');
  const progress = document.createElement('div');
  progress.className = 'motion-progress';
  progress.setAttribute('aria-hidden','true');
  document.body.append(progress);
  let ticking = false;
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const value = max > 0 ? window.scrollY / max : 0;
    progress.style.transform = 'scaleX(' + Math.min(1,Math.max(0,value)) + ')';
    ticking = false;
  };
  const requestProgress = () => {
    if (!ticking) { ticking = true; window.requestAnimationFrame(updateProgress); }
  };
  window.addEventListener('scroll',requestProgress,{passive:true});
  window.addEventListener('resize',requestProgress,{passive:true});
  updateProgress();

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;
  const groups = [
    '.service-card', '.route-country', '.booking-card', '.booking-aside',
    '.video-gallery', '.comfort-copy', '.about-title', '.about-content',
    '.faq-heading', '.faq-list details', '.final-cta-inner'
  ];
  // app.js already observes elements carrying .reveal. Do not animate those twice.
  const targets = [...new Set(groups.flatMap(selector => [...document.querySelectorAll(selector)]))]
    .filter(element => !element.classList.contains('reveal'));
  targets.forEach((element,index) => {
    element.classList.add('motion-reveal');
    element.style.setProperty('--motion-delay', (index % 3) * 65 + 'ms');
  });
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    });
  }, { threshold: .12, rootMargin: '0px 0px -35px 0px' });
  targets.forEach(target => observer.observe(target));

  // Gentle pointer tilt only on larger screens; never on touch devices.
  if (window.matchMedia('(hover:hover) and (pointer:fine) and (min-width:1025px)').matches) {
    document.querySelectorAll('.service-card').forEach(card => {
      card.addEventListener('pointermove',event => {
        const rect=card.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width-.5;
        const y=(event.clientY-rect.top)/rect.height-.5;
        card.style.transform='translateY(-8px) perspective(900px) rotateX('+(-y*1.6)+'deg) rotateY('+(x*1.8)+'deg)';
      });
      card.addEventListener('pointerleave',()=>{ card.style.transform=''; });
    });
  }
})();