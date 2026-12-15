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

  // Accessible mobile navigation: one state controller for touch, keyboard and desktop breakpoints.
  const menuToggle = $('#menuToggle');
  const mainNav = $('#mainNav');
  const compactMenuQuery = window.matchMedia('(max-width: 980px)');
  let menuOpen = false;

  const menuLinks = () => mainNav
    ? [...mainNav.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter(element => !element.hidden)
    : [];

  const setMenuOpen = (nextOpen, restoreFocus = false) => {
    if (!menuToggle || !mainNav) return;
    const wasOpen = menuOpen;
    const isOpen = compactMenuQuery.matches && Boolean(nextOpen);
    menuOpen = isOpen;

    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Закрити меню' : 'Відкрити меню');
    mainNav.classList.toggle('is-open', isOpen);

    const navIsHidden = compactMenuQuery.matches && !isOpen;
    mainNav.toggleAttribute('inert', navIsHidden);
    mainNav.setAttribute('aria-hidden', String(navIsHidden));

    document.documentElement.classList.toggle('menu-open', isOpen);
    document.body.classList.toggle('menu-open', isOpen);

    if (isOpen && !wasOpen) {
      window.requestAnimationFrame(() => {
        if (menuOpen) menuLinks()[0]?.focus({ preventScroll: true });
      });
    } else if (!isOpen && wasOpen && restoreFocus) {
      menuToggle.focus({ preventScroll: true });
    }
  };

  if (menuToggle && mainNav) {
    setMenuOpen(false);
    menuToggle.addEventListener('click', () => setMenuOpen(!menuOpen));

    mainNav.querySelectorAll('a[href]').forEach(link => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('click', event => {
      if (!menuOpen) return;
      if (mainNav.contains(event.target) || menuToggle.contains(event.target)) return;
      setMenuOpen(false);
    });

    document.addEventListener('keydown', event => {
      if (!menuOpen) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false, true);
        return;
      }

      if (event.key !== 'Tab') return;
      const focusTargets = [menuToggle, ...menuLinks()];
      const first = focusTargets[0];
      const last = focusTargets[focusTargets.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus({ preventScroll: true });
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus({ preventScroll: true });
      } else if (!focusTargets.includes(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus({ preventScroll: true });
      }
    });

    const syncMenuForBreakpoint = () => {
      setMenuOpen(false);
      const navIsHidden = compactMenuQuery.matches;
      mainNav.toggleAttribute('inert', navIsHidden);
      mainNav.setAttribute('aria-hidden', String(navIsHidden));
    };
    compactMenuQuery.addEventListener?.('change', syncMenuForBreakpoint);
  }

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

  // Header elevation on scroll.
  const header = $('.site-header');
  const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  // Mobile hero video: autoplay first, then expose a reliable user-gesture recovery.
  const mobileHeroVideo = $('#mobileHeroVideo');
  const mobileHeroQuery = window.matchMedia('(max-width: 760px)');
  const mobileHeroRetry = $('#heroVideoRetry');
  let mobileHeroHasPlayed = false;
  let mobileHeroAttempt = 0;

  const setMobileHeroRetry = (message) => {
    if (!mobileHeroRetry) return;
    const label = mobileHeroRetry.querySelector('span');
    if (label && message) label.textContent = message;
    mobileHeroRetry.hidden = false;
  };
  const hideMobileHeroRetry = () => {
    if (mobileHeroRetry) mobileHeroRetry.hidden = true;
  };

  const playMobileHero = () => {
    if (!mobileHeroVideo || !mobileHeroQuery.matches || document.hidden) return;

    // Set both HTML attributes and DOM properties for iOS Safari.
    mobileHeroVideo.muted = true;
    mobileHeroVideo.defaultMuted = true;
    mobileHeroVideo.volume = 0;
    mobileHeroVideo.playsInline = true;
    mobileHeroVideo.loop = true;
    mobileHeroVideo.autoplay = true;
    mobileHeroVideo.setAttribute('muted', '');
    mobileHeroVideo.setAttribute('playsinline', '');
    mobileHeroVideo.setAttribute('webkit-playsinline', '');

    const attemptId = ++mobileHeroAttempt;
    try {
      const attempt = mobileHeroVideo.play();
      if (attempt && typeof attempt.catch === 'function') {
        attempt.catch(() => {
          // Autoplay can be blocked by iOS settings/power mode; offer a real tap action.
          setMobileHeroRetry('Торкніться, щоб запустити фонове відео');
        });
      }
    } catch (error) {
      setMobileHeroRetry('Торкніться, щоб запустити фонове відео');
    }

    // Do not infer playback from the play() promise. Confirm that video time advances.
    window.setTimeout(() => {
      if (attemptId !== mobileHeroAttempt || !mobileHeroVideo || document.hidden) return;
      const isActuallyPlaying = !mobileHeroVideo.paused &&
        mobileHeroVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        mobileHeroVideo.currentTime > 0.12;
      if (isActuallyPlaying) hideMobileHeroRetry();
      else setMobileHeroRetry('Торкніться, щоб запустити фонове відео');
    }, 3500);
  };

  if (mobileHeroVideo) {
    mobileHeroVideo.muted = true;
    mobileHeroVideo.defaultMuted = true;
    mobileHeroVideo.volume = 0;
    mobileHeroVideo.playsInline = true;
    mobileHeroVideo.loop = true;
    mobileHeroVideo.autoplay = true;

    mobileHeroVideo.addEventListener('playing', () => {
      mobileHeroHasPlayed = true;
      hideMobileHeroRetry();
    });
    mobileHeroVideo.addEventListener('timeupdate', () => {
      if (!mobileHeroVideo.paused && mobileHeroVideo.currentTime > 0.12) hideMobileHeroRetry();
    });
    mobileHeroVideo.addEventListener('pause', () => {
      if (mobileHeroHasPlayed && !document.hidden && mobileHeroQuery.matches) {
        setMobileHeroRetry('Торкніться, щоб відновити фонове відео');
      }
    });
    mobileHeroVideo.addEventListener('error', () => {
      setMobileHeroRetry('Відео не завантажилося. Торкніться, щоб повторити');
    });

    mobileHeroRetry?.addEventListener('click', () => {
      if (mobileHeroVideo.error) mobileHeroVideo.load();
      playMobileHero();
    });

    const heroSection = $('.hero');
    const startMobileHeroFromGesture = event => {
      if (event.target.closest('a, button, input, select, textarea')) return;
      if (mobileHeroVideo.paused) playMobileHero();
    };
    heroSection?.addEventListener('touchstart', startMobileHeroFromGesture, { passive: true });
    heroSection?.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch') startMobileHeroFromGesture(event);
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && mobileHeroQuery.matches && mobileHeroVideo.paused) playMobileHero();
    });
    window.addEventListener('pageshow', () => {
      if (mobileHeroQuery.matches && mobileHeroVideo.paused) playMobileHero();
    });
    mobileHeroQuery.addEventListener?.('change', () => {
      if (mobileHeroQuery.matches) playMobileHero();
      else {
        mobileHeroVideo.pause();
        hideMobileHeroRetry();
      }
    });
    playMobileHero();
  }

  // Desktop hero video is loaded only on desktop.
  const desktopHeroVideo = $('#desktopHeroVideo');
  const desktopHeroQuery = window.matchMedia('(min-width: 761px)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const syncDesktopHeroVideo = () => {
    if (!desktopHeroVideo) return;
    const shouldPlay = desktopHeroQuery.matches &&
      !reducedMotionQuery.matches &&
      navigator.connection?.saveData !== true;
    if (shouldPlay) {
      if (!desktopHeroVideo.getAttribute('src')) {
        desktopHeroVideo.src = desktopHeroVideo.dataset.desktopSrc;
        desktopHeroVideo.load();
      }
      const attempt = desktopHeroVideo.play();
      if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
    } else {
      desktopHeroVideo.pause();
      if (desktopHeroVideo.hasAttribute('src')) {
        desktopHeroVideo.removeAttribute('src');
        desktopHeroVideo.load();
      }
    }
  };
  syncDesktopHeroVideo();
  desktopHeroQuery.addEventListener?.('change', syncDesktopHeroVideo);
  reducedMotionQuery.addEventListener?.('change', syncDesktopHeroVideo);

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

  // Booking forms: local date limits, route selectors, accessible tabs and validation.
  const dateInputs = $$('input[type="date"]');
  const currentDate = new Date();
  const localToday = new Date(currentDate.getTime() - currentDate.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  dateInputs.forEach(input => {
    input.min = localToday;
  });

  function fillCityPair(direction, fromSelect, toSelect) {
    const fromCities = direction === 'Україна → Польща' ? UA_CITIES : PL_CITIES;
    const toCities = direction === 'Україна → Польща' ? PL_CITIES : UA_CITIES;
    const previousFrom = fromSelect.value;
    const previousTo = toSelect.value;
    const replaceOptions = (select, cities, preferred) => {
      select.replaceChildren();
      cities.forEach(city => {
        const option = document.createElement('option');
        option.value = city;
        option.textContent = city;
        select.append(option);
      });
      select.value = cities.includes(preferred) ? preferred : cities[0];
    };
    replaceOptions(fromSelect, fromCities, previousFrom);
    replaceOptions(toSelect, toCities, previousTo);
  }

  const routePairs = [
    { direction: $('#passengerDirection'), from: $('#passengerFrom'), to: $('#passengerTo') },
    { direction: $('#parcelDirection'), from: $('#parcelFrom'), to: $('#parcelTo') }
  ];
  routePairs.forEach(pair => {
    if (!pair.direction || !pair.from || !pair.to) return;
    fillCityPair(pair.direction.value, pair.from, pair.to);
    pair.direction.addEventListener('change', () => fillCityPair(pair.direction.value, pair.from, pair.to));
  });

  // Keep the tab controls usable by touch, mouse and keyboard.
  const tabs = $$('[data-form-tab]');
  const panels = $$('[data-form-panel]');
  const formStep = $('.form-step');
  const formNames = ['passenger', 'parcel'];

  function activateForm(name, focusTab = false) {
    if (!formNames.includes(name)) return;
    tabs.forEach(tab => {
      const active = tab.dataset.formTab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focusTab) tab.focus();
    });
    panels.forEach(panel => {
      panel.hidden = panel.dataset.formPanel !== name;
    });
    if (formStep) {
      formStep.innerHTML = name === 'passenger'
        ? 'ПОЇЗДКА <i aria-hidden="true">●</i>'
        : 'ПОСИЛКА <i aria-hidden="true">●</i>';
      formStep.setAttribute('aria-label', name === 'passenger' ? 'Заявка на поїздку' : 'Заявка на доставку посилки');
    }
  }

  activateForm('passenger');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => activateForm(tab.dataset.formTab));
    tab.addEventListener('keydown', event => {
      const currentIndex = formNames.indexOf(tab.dataset.formTab);
      let nextIndex = currentIndex;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % formNames.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (currentIndex + formNames.length - 1) % formNames.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = formNames.length - 1;
      else return;
      event.preventDefault();
      activateForm(formNames[nextIndex], true);
    });
  });
  $$('[data-booking-tab]').forEach(link => {
    link.addEventListener('click', () => activateForm(link.dataset.bookingTab));
  });

  const line = (label, value) => {
    const cleanValue = String(value ?? '').trim();
    return cleanValue ? label + ': ' + cleanValue : null;
  };
  const formatDate = value => value
    ? new Intl.DateTimeFormat('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' })
      .format(new Date(value + 'T12:00:00'))
    : '';

  // HTML's required attribute accepts whitespace. Phone numbers are additionally
  // checked for 7–15 digits while still allowing international formatting.
  const requiredTextFields = $$('[data-form-panel] input[required], [data-form-panel] textarea[required]');
  requiredTextFields.forEach(input => {
    const validate = () => {
      const value = input.value.trim();
      let error = '';
      if (!value) {
        error = 'Будь ласка, заповніть це поле.';
      } else if (input.type === 'tel') {
        const digits = value.replace(/\D/g, '');
        if (digits.length < 7 || digits.length > 15) {
          error = 'Вкажіть коректний номер: від 7 до 15 цифр.';
        }
      }
      input.setCustomValidity(error);
      input.setAttribute('aria-invalid', String(Boolean(error)));
    };
    input.addEventListener('input', validate);
    input.addEventListener('blur', validate);
  });

  function validateForm(form) {
    requiredTextFields
      .filter(input => form.contains(input))
      .forEach(input => input.dispatchEvent(new Event('input', { bubbles: true })));
    return form.reportValidity();
  }

  async function copyText(text) {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    helper.style.pointerEvents = 'none';
    document.body.append(helper);
    helper.select();
    const copied = document.execCommand('copy');
    helper.remove();
    if (!copied) throw new Error('Clipboard copy was not available');
  }

  function openWhatsApp(message, feedback) {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    feedback.replaceChildren();
    feedback.classList.add('is-visible');

    const status = document.createElement('p');
    status.className = 'form-feedback__status';
    status.textContent = 'Заявку підготовлено. Перевірте повідомлення та натисніть «Надіслати» у WhatsApp.';

    const openLink = document.createElement('a');
    openLink.href = url;
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';
    openLink.className = 'form-feedback__open';
    openLink.textContent = 'Відкрити WhatsApp ↗';

    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'copy-request';
    copyButton.textContent = 'Скопіювати текст заявки';
    copyButton.addEventListener('click', async () => {
      copyButton.disabled = true;
      try {
        await copyText(message);
        copyButton.textContent = 'Текст заявки скопійовано ✓';
      } catch {
        copyButton.textContent = 'Не вдалося скопіювати. Відкрийте WhatsApp.';
      } finally {
        copyButton.disabled = false;
      }
    });
    feedback.append(status, openLink, copyButton);

    // Keep an explicit link as a reliable fallback if Safari blocks a new tab.
    const newWindow = window.open(url, '_blank');
    if (newWindow) {
      try { newWindow.opener = null; } catch { /* Cross-browser safety fallback. */ }
    } else {
      status.textContent = 'Safari не відкрив нову вкладку автоматично. Натисніть «Відкрити WhatsApp» нижче.';
    }
  }

  const passengerForm = $('#passengerForm');
  passengerForm?.addEventListener('submit', event => {
    event.preventDefault();
    if (!validateForm(passengerForm)) return;
    const data = new FormData(passengerForm);
    const passengerCount = passengerForm.elements.passengers.selectedOptions[0]?.textContent || data.get('passengers');
    const fields = [
      'Вітаю! Хочу забронювати поїздку з FLY BUS.',
      '',
      'ДЕТАЛІ ПОЇЗДКИ',
      line('Маршрут', data.get('from') + ' → ' + data.get('to')),
      line('Напрямок', data.get('direction')),
      line('Дата виїзду', formatDate(data.get('date'))),
      line('Пасажири', passengerCount),
      '',
      'КОНТАКТНІ ДАНІ',
      line('Ім’я', data.get('name')),
      line('Телефон', data.get('phone')),
      line('Коментар', data.get('comment')),
      '',
      'Будь ласка, повідомте про наявність вільних місць і підтвердіть деталі поїздки. Дякую!'
    ].filter(value => value !== null);
    openWhatsApp(fields.join('\n'), $('#passengerFeedback'));
  });

  const parcelForm = $('#parcelForm');
  parcelForm?.addEventListener('submit', event => {
    event.preventDefault();
    if (!validateForm(parcelForm)) return;
    const data = new FormData(parcelForm);
    const fields = [
      'Вітаю! Хочу оформити доставку посилки через FLY BUS.',
      '',
      'ДЕТАЛІ ДОСТАВКИ',
      line('Маршрут', data.get('from') + ' → ' + data.get('to')),
      line('Напрямок', data.get('direction')),
      line('Вага', data.get('weight')),
      line('Вміст посилки', data.get('contents')),
      '',
      'ВІДПРАВНИК',
      line('Ім’я', data.get('sender')),
      line('Телефон', data.get('senderPhone')),
      '',
      'ОТРИМУВАЧ',
      line('Ім’я', data.get('recipient')),
      line('Телефон', data.get('recipientPhone')),
      line('Додаткова інформація', data.get('comment')),
      '',
      'Будь ласка, повідомте про можливість доставки, її вартість та умови. Дякую!'
    ].filter(value => value !== null);
    openWhatsApp(fields.join('\n'), $('#parcelFeedback'));
  });

  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
