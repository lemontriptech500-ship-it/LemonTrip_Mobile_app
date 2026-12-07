// Android "Choose a phone number" bottom sheet (Google Phone Number Hint API, no permissions needed).
// It lists the SIM numbers on the device, so a dual-SIM phone shows both. Other platforms do nothing.
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';

export type PickedPhone = { callingCode: string; national: string };

/**
 * Play Services can return "+919876543210", "919876543210" (country code, no plus) or "9876543210".
 * Try the forms that carry a country code first, so "91…" is never mistaken for a national number.
 */
export function parseHint(hint: { number: string; e164: string | null; regionCode: string | null }): { callingCode: string; national: string } | null {
  const raw = String(hint?.number ?? hint?.e164 ?? '');
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  const safe = (value: string | null | undefined, region?: string) => {
    try { return value ? parsePhoneNumberFromString(value, region as CountryCode | undefined) : undefined; } catch { return undefined; }
  };
  const region = hint.regionCode ?? 'IN';
  const asNational = [safe(raw, region), safe(raw, 'IN')];
  // "916380085913" -> +91 6380085913. Some devices prepend a wrong country code ("+1916380085913"), so also
  // retry with up to 3 leading digits dropped until a valid number appears.
  const stripped = digits.length > 10 ? [1, 2, 3].map((drop) => safe(`+${digits.slice(drop)}`)) : [];
  const withCountryCode = [safe(hint.e164), raw.trim().startsWith('+') ? safe(raw.trim()) : undefined, safe(`+${digits}`), ...stripped];
  // 10 digits or fewer cannot hold a country code plus a number, so read them as a national number first.
  const candidates = digits.length <= 10 ? [...asNational, ...withCountryCode] : [...withCountryCode, ...asNational];
  const found = candidates.find((candidate) => candidate?.isValid());
  if (found) return { callingCode: `+${found.countryCallingCode}`, national: found.nationalNumber };
  // Last resort so the field is never left empty: the last 10 digits are the mobile number (this app is India-first, so +91).
  return { callingCode: '+91', national: digits.slice(-10) };
}

async function pickPhoneNumber(): Promise<PickedPhone | null> {
  if (Platform.OS !== 'android') return null;
  try {
    // Loaded lazily so a build without the native module (Expo Go, old APK) just skips the feature.
    const hint = require('expo-phone-number-hint') as typeof import('expo-phone-number-hint');
    if (!(await hint.isAvailableAsync())) return null;
    const result = await hint.showPhoneNumberHintAsync();
    if (result.canceled) return null;
    if (__DEV__) console.log('[phone hint] raw', JSON.stringify(result.hint));
    return parseHint(result.hint);
  } catch (error) {
    if (__DEV__) console.warn('[phone hint] failed', error);
    return null; // dismissed, no SIM, or Play services missing: the person can still type the number
  }
}

/**
 * Returns `request()` which opens the phone-number sheet. When `autoOpen` is true the sheet also opens once,
 * shortly after the screen appears. `onPick` receives the chosen number split into calling code and national number.
 */
export function usePhoneNumberHint(onPick: (phone: PickedPhone) => void, autoOpen: boolean) {
  const inFlight = useRef(false);
  const latest = useRef(onPick);
  latest.current = onPick;

  const request = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const picked = await pickPhoneNumber();
      if (picked) latest.current(picked);
    } finally {
      inFlight.current = false;
    }
  }, []);

  const opened = useRef(false);
  useEffect(() => {
    if (!autoOpen || opened.current) return undefined; // once per screen visit, even if the field is cleared later
    const timer = setTimeout(() => { opened.current = true; void request(); }, 500); // let the screen finish drawing first
    return () => clearTimeout(timer);
  }, [autoOpen, request]);

  return request;
}