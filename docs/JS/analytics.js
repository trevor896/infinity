(() => {
  const measurementId = window.PORTFOLIO_GA_MEASUREMENT_ID?.trim();
  if (!measurementId || !/^G-[A-Z0-9]+$/i.test(measurementId)) return;

  const consentKey = 'infinity-portfolio-analytics-consent';
  let storedConsent = null;

  try {
    storedConsent = window.localStorage.getItem(consentKey);
  } catch {
    storedConsent = null;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments);
  };

  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    analytics_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });

  let tagLoaded = false;
  let banner;
  let preferencesButton;

  function loadGoogleTag() {
    if (tagLoaded) return;
    tagLoaded = true;

    window.gtag('js', new Date());
    window.gtag('config', measurementId);

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    script.dataset.googleAnalytics = 'true';
    document.head.append(script);
  }

  function updateConsent(granted) {
    window.gtag('consent', 'update', {
      analytics_storage: granted ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    if (granted) loadGoogleTag();
  }

  function setConsent(granted) {
    try {
      window.localStorage.setItem(consentKey, granted ? 'granted' : 'denied');
    } catch {
      // Consent remains in effect for this page even when storage is unavailable.
    }

    updateConsent(granted);
    banner.hidden = true;
    preferencesButton.hidden = false;
    preferencesButton.focus();
  }

  function createButton(label, className, onClick) {
    const button = document.createElement('button');
    button.className = className;
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
  }

  function showBanner(moveFocus = false) {
    banner.hidden = false;
    preferencesButton.hidden = true;
    if (moveFocus) banner.querySelector('.analytics-consent__accept').focus();
  }

  function createConsentControls() {
    banner = document.createElement('section');
    banner.className = 'analytics-consent';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-labelledby', 'analytics-consent-title');

    const copy = document.createElement('div');
    copy.className = 'analytics-consent__copy';

    const title = document.createElement('h2');
    title.id = 'analytics-consent-title';
    title.textContent = 'Your privacy choices';

    const description = document.createElement('p');
    description.textContent = 'Allow Google Analytics to collect usage data about visits to this portfolio. Analytics stays off unless you choose to allow it.';
    copy.append(title, description);

    const actions = document.createElement('div');
    actions.className = 'analytics-consent__actions';
    actions.append(
      createButton('Decline', 'analytics-consent__decline', () => setConsent(false)),
      createButton('Allow analytics', 'analytics-consent__accept', () => setConsent(true)),
    );

    banner.append(copy, actions);
    document.body.append(banner);

    preferencesButton = createButton('Privacy settings', 'analytics-preferences-trigger', () => showBanner(true));
    preferencesButton.hidden = true;
    document.body.append(preferencesButton);
  }

  createConsentControls();

  if (storedConsent === 'granted') {
    updateConsent(true);
    banner.hidden = true;
    preferencesButton.hidden = false;
  } else if (storedConsent === 'denied') {
    updateConsent(false);
    preferencesButton.hidden = false;
    banner.hidden = true;
  } else {
    showBanner();
  }
})();