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

  // Header elevation on scroll.
  const header = $('.site-header');
  const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  // Load the vertical hero video only on mobile, only when motion is allowed,
  // and only when the visitor has not enabled data saving.
  const mobileHeroVideo = $('#mobileHeroVideo');
  const mobileHeroQuery = window.matchMedia('(max-width: 760px)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const syncMobileHeroVideo = () => {
    if (!mobileHeroVideo) return;
    const saveData = navigator.connection?.saveData === true;
    const shouldPlay = mobileHeroQuery.matches && !reducedMotionQuery.matches && !saveData;
    if (shouldPlay) {
      if (!mobileHeroVideo.getAttribute('src')) {
        mobileHeroVideo.src = mobileHeroVideo.dataset.mobileSrc;
        mobileHeroVideo.load();
      }
      const playAttempt = mobileHeroVideo.play();
      if (playAttempt && typeof playAttempt.catch === 'function') {
        playAttempt.catch(() => mobileHeroVideo.classList.add('is-static'));
      }
    } else {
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
