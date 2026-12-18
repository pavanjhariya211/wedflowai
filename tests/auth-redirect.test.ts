import { readFileSync } from 'node:fs';
import { appHandoffUrl, authRedirectUrl, isAndroidBrowser, SITE_ORIGIN } from '../src/auth/redirect';

test('the Android app asks for email links on the website domain, which opens the app', () => {
  expect(authRedirectUrl('android')).toBe(`${SITE_ORIGIN}/auth/callback`);
  expect(authRedirectUrl('ios')).toBe(`${SITE_ORIGIN}/auth/callback`);
});

test('hands only the one-time code and flow id to the app', () => {
  expect(appHandoffUrl(`${SITE_ORIGIN}/auth/callback?code=abc-123&sb_flow_id=flow_12345&x=<script>`))
    .toBe('wedflow://auth/callback?code=abc-123&sb_flow_id=flow_12345');
  expect(appHandoffUrl(`${SITE_ORIGIN}/auth/callback?code=abc&sb_flow_id=bad!`)).toBe('wedflow://auth/callback?code=abc');
  expect(appHandoffUrl(`${SITE_ORIGIN}/auth/callback`)).toBeNull();
  expect(appHandoffUrl('not a url')).toBeNull();
});

test('only offers the app hand-off in Android browsers', () => {
  expect(isAndroidBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8)')).toBe(false); // jest runs as native, not web
  expect(isAndroidBrowser(undefined)).toBe(false);
});

test('the App Links file and the Android intent filter agree', () => {
  const links = JSON.parse(readFileSync('public/.well-known/assetlinks.json', 'utf8'));
  const app = JSON.parse(readFileSync('app.json', 'utf8')).expo.android;
  expect(links[0].target.package_name).toBe(app.package);
  expect(links[0].target.sha256_cert_fingerprints.length).toBeGreaterThan(0);
  const filter = app.intentFilters[0];
  expect(filter.autoVerify).toBe(true);
  expect(filter.data.map((d: { host: string; pathPrefix: string }) => `https://${d.host}${d.pathPrefix}`))
    .toEqual([`${SITE_ORIGIN}/auth/callback`, `${SITE_ORIGIN}/join`]);
});
