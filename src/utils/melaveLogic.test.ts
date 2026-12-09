import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCalendarDays,
  addCalendarMonths,
  buildTimestampsFromRange,
  calculateHoursSummary,
  formatCompactBadgeDuration,
  formatHoursCompact,
  formatMinutesHebrew,
  formatMinutesHHMM,
  formatRelativeHebrewDate,
  formatShortDotDate,
  formatStopwatch,
  getEffectiveMelaveStartDate,
  getMelaveDatePreview,
  getMelaveStatus,
  isNightTime,
  splitDayNightMinutes,
} from './melaveLogic';
import type { DriveLog, UserSettings } from '../types/driving';

const baseSettings: UserSettings = {
  testPassDate: '2026-01-15',
  dateAnchorMode: 'license_issue',
  phase1EndOverride: null,
  phase2EndOverride: null,
  theme: 'dark',
  savedEscorts: [],
  onboardingDismissed: true,
};

test('addCalendarDays and addCalendarMonths handle month and year boundaries cleanly', () => {
  assert.equal(addCalendarDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addCalendarDays('2026-02-28', 1), '2026-03-01');
  assert.equal(addCalendarMonths('2026-11-30', 3), '2027-02-28');
  assert.equal(addCalendarMonths('2026-01-31', 3), '2026-04-30');
  assert.equal(addCalendarMonths('2026-01-15', 6), '2026-07-15');
});

test('getEffectiveMelaveStartDate and getMelaveDatePreview apply +1 day for test_pass and +0 for license_issue', () => {
  assert.equal(getEffectiveMelaveStartDate('2026-12-07', 'test_pass'), '2026-12-08');
  assert.equal(getEffectiveMelaveStartDate('2026-12-07', 'license_issue'), '2026-12-07');

  const testPreview = getMelaveDatePreview('2026-12-07', 'test_pass');
  assert.equal(testPreview.effectiveStartDate, '2026-12-08');
  assert.equal(testPreview.dayEndDate, '2027-03-08');
  assert.equal(testPreview.nightEndDate, '2027-06-08');

  const permitPreview = getMelaveDatePreview('2026-12-07', 'license_issue');
  assert.equal(permitPreview.effectiveStartDate, '2026-12-07');
  assert.equal(permitPreview.dayEndDate, '2027-03-07');
  assert.equal(permitPreview.nightEndDate, '2027-06-07');
});

test('isNightTime enforces 21:00 to 06:00 boundary accurately', () => {
  assert.equal(isNightTime(new Date(2026, 5, 1, 20, 59)), false);
  assert.equal(isNightTime(new Date(2026, 5, 1, 21, 0)), true);
  assert.equal(isNightTime(new Date(2026, 5, 1, 2, 30)), true);
  assert.equal(isNightTime(new Date(2026, 5, 1, 5, 59)), true);
  assert.equal(isNightTime(new Date(2026, 5, 1, 6, 0)), false);
});

test('splitDayNightMinutes splits day-only, night-only, boundary crossing, and midnight crossing', () => {
  const dayOnly = buildTimestampsFromRange('2026-06-01', '14:00', '15:30');
  const dayRes = splitDayNightMinutes(dayOnly.startTimestamp, dayOnly.endTimestamp);
  assert.equal(dayRes.totalMinutes, 90);
  assert.equal(dayRes.dayMinutes, 90);
  assert.equal(dayRes.nightMinutes, 0);
  assert.equal(dayRes.classification, 'day');

  const eveningCross = buildTimestampsFromRange('2026-06-01', '20:30', '21:30');
  const eveningRes = splitDayNightMinutes(eveningCross.startTimestamp, eveningCross.endTimestamp);
  assert.equal(eveningRes.totalMinutes, 60);
  assert.equal(eveningRes.dayMinutes, 30);
  assert.equal(eveningRes.nightMinutes, 30);
  assert.equal(eveningRes.classification, 'mixed');

  const midnightCross = buildTimestampsFromRange('2026-06-01', '23:30', '06:30');
  assert.equal(midnightCross.crossesMidnight, true);
  const midRes = splitDayNightMinutes(midnightCross.startTimestamp, midnightCross.endTimestamp);
  assert.equal(midRes.totalMinutes, 420);
  assert.equal(midRes.nightMinutes, 390);
  assert.equal(midRes.dayMinutes, 30);
  assert.equal(midRes.classification, 'mixed');
});

test('getMelaveStatus tracks separate dayMelave and nightMelave rings accurately and handles test_pass pre_start', () => {
  // Same day as passing test -> starts tomorrow (pre_start)
  const testToday = getMelaveStatus(
    { ...baseSettings, testPassDate: '2026-12-07', dateAnchorMode: 'test_pass' },
    new Date(2026, 11, 7, 14, 0)
  );
  assert.equal(testToday.phase, 'pre_start');
  assert.equal(testToday.effectiveStartDate, '2026-12-08');
  assert.equal(testToday.dayMelave.progressPercent, 0);
  assert.equal(testToday.dayMelave.daysRemaining, testToday.dayMelave.totalDays);

  // Phase 1: both day & night active
  const p1 = getMelaveStatus(baseSettings, new Date(2026, 1, 10, 12, 0));
  assert.equal(p1.phase, 'full');
  assert.equal(p1.escortRequiredNow, true);
  assert.equal(p1.dayMelave.completed, false);
  assert.equal(p1.nightMelave.completed, false);
  assert.ok(p1.dayMelave.daysRemaining < p1.nightMelave.daysRemaining);
  assert.ok(p1.dayMelave.progressPercent > p1.nightMelave.progressPercent);

  // Phase 2 during daytime: dayMelave completed (100%), nightMelave still counting down, no escort needed now
  const p2Day = getMelaveStatus(baseSettings, new Date(2026, 4, 10, 15, 0));
  assert.equal(p2Day.phase, 'night_only');
  assert.equal(p2Day.dayMelave.completed, true);
  assert.equal(p2Day.dayMelave.progressPercent, 100);
  assert.equal(p2Day.dayMelave.daysRemaining, 0);
  assert.equal(p2Day.nightMelave.completed, false);
  assert.equal(p2Day.escortRequiredNow, false);

  // Phase 2 during nighttime: escort required now
  const p2Night = getMelaveStatus(baseSettings, new Date(2026, 4, 10, 22, 15));
  assert.equal(p2Night.escortRequiredNow, true);

  // Phase 3 completed: both day & night completed
  const p3 = getMelaveStatus(baseSettings, new Date(2026, 7, 1, 23, 0));
  assert.equal(p3.phase, 'completed');
  assert.equal(p3.dayMelave.completed, true);
  assert.equal(p3.nightMelave.completed, true);
  assert.equal(p3.nightMelave.progressPercent, 100);
  assert.equal(p3.escortRequiredNow, false);
});

test('calculateHoursSummary computes totals, remaining minutes, and 50h/35h/15h percentages', () => {
  const drives: DriveLog[] = [
    {
      id: '1',
      date: '2026-02-01',
      startTimestamp: 0,
      endTimestamp: 3600000,
      startTimeLabel: '10:00',
      endTimeLabel: '11:00',
      totalMinutes: 600,
      dayMinutes: 600,
      nightMinutes: 0,
      classification: 'day',
      entryMode: 'manual_range',
      escortName: 'אבא',
      notes: '',
      createdAt: 1,
    },
    {
      id: '2',
      date: '2026-02-02',
      startTimestamp: 0,
      endTimestamp: 3600000,
      startTimeLabel: '22:00',
      endTimeLabel: '01:00',
      totalMinutes: 450,
      dayMinutes: 0,
      nightMinutes: 450,
      classification: 'night',
      entryMode: 'manual_range',
      escortName: 'אמא',
      notes: '',
      createdAt: 2,
    },
  ];

  const summary = calculateHoursSummary(drives);
  assert.equal(summary.totalMinutes, 1050);
  assert.equal(summary.remainingTotalMinutes, 1950);
  assert.equal(summary.remainingDayMinutes, 1500);
  assert.equal(summary.remainingNightMinutes, 450);
  assert.equal(summary.goalTotalPercent, 35);
  assert.equal(summary.goalNightPercent, 50);
  assert.equal(summary.goalDayPercent, 29);
});

test('formatters output clean Hebrew strings and HH:MM:SS', () => {
  assert.equal(formatMinutesHebrew(1455), '24 שעות ו-15 דק׳');
  assert.equal(formatMinutesHebrew(61), 'שעה ודקה');
  assert.equal(formatMinutesHebrew(1), 'דקה אחת');
  assert.equal(formatHoursCompact(90), '1.5 ש׳');
  assert.equal(formatStopwatch(3661000), '01:01:01');
  assert.equal(formatMinutesHHMM(1470), '24:30');
  assert.equal(formatMinutesHHMM(45), '00:45');
  assert.equal(formatCompactBadgeDuration(75), '01:15 ש׳');
  assert.equal(formatCompactBadgeDuration(45), '00:45 דק׳');
  assert.equal(formatShortDotDate('2027-03-14'), '14.03.27');
  assert.equal(formatRelativeHebrewDate('2026-12-09', new Date(2026, 11, 9, 12, 0)), 'היום');
  assert.equal(formatRelativeHebrewDate('2026-12-08', new Date(2026, 11, 9, 12, 0)), 'אתמול');
});
