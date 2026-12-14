(() => {
  'use strict';

  const WHATSAPP_NUMBER = '380971276927';
  const UA_CITIES = ['Костопіль', 'Березне', 'Рівне', 'Сарни', 'Луцьк', 'Ковель', 'Володимир'];
  const PL_CITIES = ['Люблін', 'Красник', 'Варка', 'Груєц', 'Варшава', 'Лодзь'];

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  // Short, accessible branded loader. It never blocks the page for long.
  const preloader = $('#preloader');
  const hidePreloader = () => {
    if (!preloader || preloader.classList.contains('is-hidden')) return;
    preloader.classList.add('is-hidden');
    window.setTimeout(() => preloader.remove(), 650);
  };
  window.addEventListener('load', () => window.setTimeout(hidePreloader, 300), { once: true });
  window.setTimeout(hidePreloader, 1800);

  // Mobile navigation.
  const menuToggle = $('#menuToggle');
  const mainNav = $('#mainNav');
  const closeMenu = () => {
    if (!menuToggle || !mainNav) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Відкрити меню');
    mainNav.classList.remove('is-open');
    document.body.classList.remove('menu-open');
  };
  menuToggle?.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Відкрити меню' : 'Закрити меню');
    mainNav?.classList.toggle('is-open', !isOpen);
    document.body.classList.toggle('menu-open', !isOpen);
  });
  $$('#mainNav a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });

  // Keep the floating WhatsApp control out of the way of the exact lower-right tap zone.
  const whatsappFloat = $('.whatsapp-float');
  const overlapTargets = $$('.service-card, .booking-grid, .route-panel, .video-frame, .faq-grid, .final-cta-inner');
  let overlapObserver = null;
  const observeWhatsAppOverlap = () => {
    if (!whatsappFloat || !overlapTargets.length || !('IntersectionObserver' in window)) return;
    overlapObserver?.disconnect();

    const buttonRect = whatsappFloat.getBoundingClientRect();
    const padding = 8;
    const top = Math.max(0, buttonRect.top - padding);
    const right = Math.max(0, window.innerWidth - buttonRect.right - padding);
    const bottom = Math.max(0, window.innerHeight - buttonRect.bottom - padding);
    const left = Math.max(0, buttonRect.left - padding);
    const visibleOverlapTargets = new Set();

    overlapObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) visibleOverlapTargets.add(entry.target);
        else visibleOverlapTargets.delete(entry.target);
      });
      whatsappFloat.classList.toggle('is-obscured', visibleOverlapTargets.size > 0);
    }, {
      rootMargin: `-${top}px -${right}px -${bottom}px -${left}px`,
      threshold: 0
    });

    overlapTargets.forEach(target => overlapObserver.observe(target));
  };
  observeWhatsAppOverlap();
  window.addEventListener('resize', observeWhatsAppOverlap, { passive: true });

  // Swap only the passenger card photo after its optimized generated WebP is assembled.
  // Keep the existing image as a visual fallback until the new asset is fully decoded.
  const generatedPassengerImage = $('img[data-generated-passenger-photo]');
  if (generatedPassengerImage) {
    let generatedPhotoRequested = false;
    const loadGeneratedPassengerPhoto = async () => {
      if (generatedPhotoRequested) return;
      generatedPhotoRequested = true;
      try {
        const partPaths = Array.from({ length: 13 }, (_, index) =>
          `./assets/passenger-photo-part-${String(index + 1).padStart(2, '0')}.txt`
        );
        const parts = await Promise.all(partPaths.map(async path => {
          const response = await fetch(path, { cache: 'force-cache' });
          if (!response.ok) throw new Error(`Photo segment unavailable: ${path}`);
          return response.text();
        }));
        const imageSource = `data:image/webp;base64,${parts.join('').trim()}`;
        const decodedImage = new Image();
        decodedImage.src = imageSource;
        await decodedImage.decode();
        generatedPassengerImage.src = imageSource;
      } catch {
        // Preserve the original real transport photo if any asset segment or decoder fails.
      }
    };

    if ('IntersectionObserver' in window) {
      const passengerPhotoObserver = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          passengerPhotoObserver.disconnect();
          loadGeneratedPassengerPhoto();
        }
      }, { rootMargin: '220px 0px', threshold: 0.01 });
      passengerPhotoObserver.observe(generatedPassengerImage);
    } else {
      loadGeneratedPassengerPhoto();
    }
  }

  // Header elevation on scroll.
  const header = $('.site-header');
  const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  // Mobile hero video: hide the hard loop cut behind a short poster fade.
  // The poster is used as a visual bridge while the video seeks back to its first frame.
  const mobileHeroVideo = $('#mobileHeroVideo');
  const mobileHeroQuery = window.matchMedia('(max-width: 760px)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const HERO_LOOP_FADE_MS = 420;
  let heroLoopCover = null;
  let heroLoopTransitioning = false;
  let heroLoopTimer = 0;

  const heroVideoAllowed = () => (
    mobileHeroQuery.matches &&
    !reducedMotionQuery.matches &&
    navigator.connection?.saveData !== true
  );

  const prepareHeroLoop = () => {
    if (!mobileHeroVideo || heroLoopCover) return;
    heroLoopCover = document.createElement('div');
    heroLoopCover.className = 'hero-loop-cover';
    heroLoopCover.setAttribute('aria-hidden', 'true');
    heroLoopCover.style.backgroundImage = `url("${mobileHeroVideo.poster}")`;
    mobileHeroVideo.parentElement?.insertBefore(heroLoopCover, mobileHeroVideo.nextSibling);

    // Disable the browser's instant native loop so we can mask the seek with the poster.
    mobileHeroVideo.loop = false;

    const revealNextPass = async () => {
      if (!heroLoopTransitioning || !heroVideoAllowed()) return;
      try {
        // Seek while the poster fully covers the video, then wait for playback to resume.
        mobileHeroVideo.currentTime = 0.04;
        await mobileHeroVideo.play();
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            heroLoopCover?.classList.remove('is-visible');
            window.setTimeout(() => { heroLoopTransitioning = false; }, HERO_LOOP_FADE_MS + 80);
          });
        });
      } catch {
        // If a browser refuses the scripted restart, restore its native loop as a safe fallback.
        mobileHeroVideo.loop = true;
        heroLoopCover?.classList.remove('is-visible');
        heroLoopTransitioning = false;
      }
    };

    const beginLoopBridge = () => {
      if (heroLoopTransitioning || !heroVideoAllowed()) return;
      heroLoopTransitioning = true;
      heroLoopCover?.classList.add('is-visible');
      window.clearTimeout(heroLoopTimer);
      heroLoopTimer = window.setTimeout(revealNextPass, HERO_LOOP_FADE_MS);
    };

    mobileHeroVideo.addEventListener('timeupdate', () => {
      const remaining = mobileHeroVideo.duration - mobileHeroVideo.currentTime;
      if (Number.isFinite(remaining) && remaining <= 0.72) beginLoopBridge();
    });
    // Safety net for a late timeupdate on slower devices.
    mobileHeroVideo.addEventListener('ended', beginLoopBridge);
  };

  const syncMobileHeroVideo = () => {
    if (!mobileHeroVideo) return;
    if (heroVideoAllowed()) {
      prepareHeroLoop();
      if (!mobileHeroVideo.getAttribute('src')) {
        mobileHeroVideo.src = mobileHeroVideo.dataset.mobileSrc;
        mobileHeroVideo.load();
      }
      mobileHeroVideo.loop = false;
      const playAttempt = mobileHeroVideo.play();
      if (playAttempt && typeof playAttempt.catch === 'function') {
        playAttempt.catch(() => mobileHeroVideo.classList.add('is-static'));
      }
    } else {
      window.clearTimeout(heroLoopTimer);
      heroLoopTransitioning = false;
      heroLoopCover?.classList.remove('is-visible');
      mobileHeroVideo.pause();
      if (mobileHeroVideo.hasAttribute('src')) {
        mobileHeroVideo.removeAttribute('src');
        mobileHeroVideo.load();
      }
    }
  };
  syncMobileHeroVideo();
  mobileHeroQuery.addEventListener?.('change', syncMobileHeroVideo);
  reducedMotionQuery.addEventListener?.('change', syncMobileHeroVideo);
  navigator.connection?.addEventListener?.('change', syncMobileHeroVideo);

  // Reveal sections only when they enter the viewport. Content stays visible without JS.
  const revealItems = $$('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('is-visible'));
  }

  // Set sensible date minimums using the visitor's local date.
  const now = new Date();
  const localToday = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  ['#passengerDate'].forEach(selector => {
    const input = $(selector);
    if (input) input.min = localToday;
  });

  function fillCityPair(direction, fromSelect, toSelect) {
    const fromCities = direction === 'Україна → Польща' ? UA_CITIES : PL_CITIES;
    const toCities = direction === 'Україна → Польща' ? PL_CITIES : UA_CITIES;
    const previousFrom = fromSelect.value;
    const previousTo = toSelect.value;
    const addOptions = (select, cities, preferred) => {
      select.replaceChildren();
      cities.forEach(city => {
        const option = document.createElement('option');
        option.value = city;
        option.textContent = city;
        select.append(option);
      });
      if (cities.includes(preferred)) select.value = preferred;
    };
    addOptions(fromSelect, fromCities, previousFrom || fromCities[0]);
    addOptions(toSelect, toCities, previousTo || toCities[0]);
  }

  // Keep the city lists consistent with the direction in both forms.
  const routePairs = [
    { direction: $('#passengerDirection'), from: $('#passengerFrom'), to: $('#passengerTo') },
    { direction: $('#parcelDirection'), from: $('#parcelFrom'), to: $('#parcelTo') }
  ];
  routePairs.forEach(pair => {
    if (!pair.direction || !pair.from || !pair.to) return;
    fillCityPair(pair.direction.value, pair.from, pair.to);
    pair.direction.addEventListener('change', () => fillCityPair(pair.direction.value, pair.from, pair.to));
  });

  // Switch between passenger and parcel request forms.
  const tabs = $$('[data-form-tab]');
  const panels = $$('[data-form-panel]');
  function activateForm(name) {
    tabs.forEach(tab => {
      const active = tab.dataset.formTab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach(panel => { panel.hidden = panel.dataset.formPanel !== name; });
  }
  activateForm('passenger');
  tabs.forEach(tab => tab.addEventListener('click', () => activateForm(tab.dataset.formTab)));
  $$('[data-booking-tab]').forEach(link => link.addEventListener('click', () => activateForm(link.dataset.bookingTab)));

  const line = (label, value) => value ? `${label}: ${value}` : null;
  const formatDate = value => value ? new Intl.DateTimeFormat('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(`${value}T00:00:00`)) : value;
  function openWhatsApp(message, feedback) {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    feedback.replaceChildren();
    feedback.classList.add('is-visible');

    const status = document.createElement('p');
    status.textContent = 'Повідомлення підготовлено. Завершіть надсилання у WhatsApp.';
    const openLink = document.createElement('a');
    openLink.href = url;
    openLink.target = '_blank';
    openLink.rel = 'noopener';
    openLink.textContent = 'Відкрити WhatsApp ще раз ↗';
    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'copy-request';
    copyButton.textContent = 'Скопіювати текст заявки';
    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(message);
        copyButton.textContent = 'Текст скопійовано ✓';
      } catch {
        copyButton.textContent = 'Скопіюйте текст із WhatsApp';
      }
    });
    feedback.append(status, openLink, copyButton);

    const newWindow = window.open(url, '_blank');
    if (newWindow) newWindow.opener = null;
  }

  // Passenger request: one clear WhatsApp message with all selected details.
  const passengerForm = $('#passengerForm');
  passengerForm?.addEventListener('submit', event => {
    event.preventDefault();
    if (!passengerForm.reportValidity()) return;
    const data = new FormData(passengerForm);
    const fields = [
      '🚐 НОВА ЗАЯВКА НА ПОЇЗДКУ — FLY BUS',
      '',
      line('Напрямок', data.get('direction')),
      line('Звідки', data.get('from')),
      line('Куди', data.get('to')),
      line('Бажана дата', formatDate(data.get('date'))),
      line('Кількість пасажирів', passengerForm.elements.passengers.selectedOptions[0]?.textContent || data.get('passengers')),
      line('Ім’я', data.get('name')),
      line('Телефон клієнта', data.get('phone')),
      line('Коментар', data.get('comment')),
      '',
      'Прошу підтвердити можливість поїздки та уточнити деталі.'
    ].filter(value => value !== null);
    openWhatsApp(fields.join('\n'), $('#passengerFeedback'));
  });

  // Parcel request: sender and recipient details are kept together.
  const parcelForm = $('#parcelForm');
  parcelForm?.addEventListener('submit', event => {
    event.preventDefault();
    if (!parcelForm.reportValidity()) return;
    const data = new FormData(parcelForm);
    const fields = [
      '📦 НОВА ЗАЯВКА НА ДОСТАВКУ ПОСИЛКИ — FLY BUS',
      '',
      line('Напрямок', data.get('direction')),
      line('Місто відправлення', data.get('from')),
      line('Місто отримання', data.get('to')),
      line('Орієнтовна вага', data.get('weight')),
      line('Вміст посилки', data.get('contents')),
      '',
      line('Відправник', data.get('sender')),
      line('Телефон відправника', data.get('senderPhone')),
      line('Отримувач', data.get('recipient')),
      line('Телефон отримувача', data.get('recipientPhone')),
      line('Додаткова інформація', data.get('comment')),
      '',
      'Прошу уточнити можливість, умови та вартість доставки.'
    ].filter(value => value !== null);
    openWhatsApp(fields.join('\n'), $('#parcelFeedback'));
  });

  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
