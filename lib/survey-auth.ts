import { createHash, createHmac, timingSafeEqual } from 'crypto';

export const SURVEY_ANALYTICS_COOKIE = 'survey_analytics_access';

const TOKEN_MESSAGE = 'bilimtube-survey-analytics-v1';

function getSurveyAnalyticsPassword(): string | null {
  const password = process.env.SURVEY_ANALYTICS_PASSWORD?.trim();
  return password ? password : null;
}

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(digest(a), digest(b));
}

/**
 * The access cookie carries an HMAC of a fixed message keyed by the
 * analytics password, so it cannot be forged by simply setting the
 * cookie to a known value (the previous value was the literal 'granted').
 */
export function createSurveyAnalyticsToken(password: string): string {
  return createHmac('sha256', password).update(TOKEN_MESSAGE).digest('hex');
}

export function isValidSurveyAnalyticsPassword(candidate: string): boolean {
  const password = getSurveyAnalyticsPassword();
  if (!password || !candidate) return false;
  return safeEqual(candidate, password);
}

export function surveyAnalyticsCookieValue(): string | null {
  const password = getSurveyAnalyticsPassword();
  return password ? createSurveyAnalyticsToken(password) : null;
}

export function hasSurveyAnalyticsAccess(cookieValue: string | undefined | null): boolean {
  const expected = surveyAnalyticsCookieValue();
  if (!expected || !cookieValue) return false;
  return safeEqual(cookieValue, expected);
}
