// Cookie roziligi (Google Consent Mode v2). Tanlov localStorage'da saqlanadi.
export const CONSENT_KEY = "cookie-consent";
export const CONSENT_EVENT = "open-cookie-settings";
export type Consent = "granted" | "denied";

// <head> ichida, reklama skriptidan OLDIN ishlaydi: standart holat – rad etilgan
export const consentInitScript = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});try{if(localStorage.getItem('${CONSENT_KEY}')==='granted')gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'})}catch(e){}`;

export function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(value: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    /* saqlab bo‘lmasa ham joriy sessiyada amal qiladi */
  }
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  gtag?.("consent", "update", {
    ad_storage: value,
    ad_user_data: value,
    ad_personalization: value,
  });
}
