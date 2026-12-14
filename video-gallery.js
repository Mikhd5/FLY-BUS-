(() => {
  const root = document.getElementById('flybusGallery');
  if (!root) return;
  const video = document.getElementById('flybusGalleryVideo');
  const frame = root.querySelector('.video-gallery__frame');
  const title = document.getElementById('flybusGalleryTitle');
  const description = document.getElementById('flybusGalleryDescription');
  const count = document.getElementById('flybusGalleryCount');
  const prev = root.querySelector('.video-gallery__arrow--prev');
  const next = root.querySelector('.video-gallery__arrow--next');
  const dots = [...root.querySelectorAll('[data-gallery-index]')];
  const items = [
    { src: './flybus-gallery-01.mp4', title: 'Про нас', description: 'FlyBus — твій комфортний шлях до Польщі 🇵🇱', poster: './flybus-interior.webp' },
    { src: './flybus-gallery-02.mp4', title: 'Ідеальна поїздка', description: 'Ідеальна поїздка — це коли дорога проходить легко, а замість втоми залишаються лише гарні емоції. 💙', poster: './flybus-interior.webp' },
    { src: './flybus-gallery-03.mp4', title: 'Дорога без турбот', description: 'Fly Bus — це комфортно, швидко та без зайвого стресу.', poster: './flybus-exterior.webp' }
  ];
  let active = 0;
  let switching = false;
  const setActive = async (index, autoplay = true) => {
    if (switching || index < 0 || index >= items.length || index === active) return;
    switching = true;
    const wasPlaying = !video.paused;
    video.pause();
    frame.classList.add('is-changing');
    const item = items[index];
    title.textContent = item.title;
    description.textContent = item.description;
    count.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
    video.setAttribute('aria-label', 'Відео ' + (index + 1) + ' з ' + items.length + ' — ' + item.title);
    video.poster = item.poster;
    video.src = item.src;
    video.load();
    active = index;
    prev.disabled = active === 0;
    next.disabled = active === items.length - 1;
    dots.forEach((dot, i) => {
      const selected = i === active;
      dot.classList.toggle('is-active', selected);
      dot.setAttribute('aria-pressed', String(selected));
    });
    try {
      await new Promise(resolve => {
        if (video.readyState >= 2) return resolve();
        const done = () => { cleanup(); resolve(); };
        const cleanup = () => {
          video.removeEventListener('loadeddata', done);
          video.removeEventListener('error', done);
        };
        video.addEventListener('loadeddata', done, { once:true });
        video.addEventListener('error', done, { once:true });
      });
      frame.classList.remove('is-changing');
      if (autoplay && (wasPlaying || !window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        const play = video.play();
        if (play && play.catch) play.catch(() => {});
      }
    } finally {
      switching = false;
      frame.classList.remove('is-changing');
    }
  };
  prev.addEventListener('click', () => setActive(active - 1));
  next.addEventListener('click', () => setActive(active + 1));
  dots.forEach(dot => dot.addEventListener('click', () => setActive(Number(dot.dataset.galleryIndex))));
  root.addEventListener('keydown', event => {
    if (event.target.closest('video, button')) {
      if (event.target.tagName === 'VIDEO' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        setActive(active + (event.key === 'ArrowRight' ? 1 : -1), false);
      }
      return;
    }
  });
})();