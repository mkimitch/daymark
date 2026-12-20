import { describe, expect, it } from 'vitest';
import {
	getAnimatedBirthdayDateKey,
	getBirthdayDateKeys,
	getCalendarCivilDateKey,
	getCalendarDecoration,
	getDiwaliIntensity,
	isBirthdayOccurrence,
	parseCalendarPreviewDate
} from './calendarDecorations';
import { resolveCalendarDisplayRange } from './calendarDisplay';
import { filterSuppressedEvents } from './calendarSuppressions';
import type { CalEvent } from './config/types';

it('intersects birthday calendar and title filters without filtering calendar events', () => {
	const start = new Date(2026, 11, 20);
	const events: CalEvent[] = [
		{ title: '🎂 Morgan’s Birthday 🎈', start, calendarId: 'family', isBirthday: true },
		{ title: "Morgan's Birthday", start, calendarId: 'other', isBirthday: true },
		{ title: "Avery's Birthday", start: new Date(2026, 11, 21), calendarId: 'family', isBirthday: true }
	];
	const birthdayKeys = (entries: CalEvent[]) =>
		getBirthdayDateKeys(entries, getCalendarCivilDateKey, {
			calendarIds: ['family'],
			eventTitles: ["Morgan's birthday"]
		});
	expect([...birthdayKeys(events)]).toEqual(['2026-12-20']);
	expect(birthdayKeys(events.slice(1)).size).toBe(0);
	expect(getBirthdayDateKeys(events, getCalendarCivilDateKey, { calendarIds: [] }).size).toBe(0);
});

it('animates one visible birthday, preferring today and skipping holidays', () => {
	const days = [25, 26, 27].map((day) => new Date(2026, 10, day));
	const keys = new Set(['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27']);
	expect(getAnimatedBirthdayDateKey(days, keys, '2026-11-24')).toBe('2026-11-25');
	expect(getAnimatedBirthdayDateKey(days, keys, '2026-11-25')).toBe('2026-11-25');
	expect(getAnimatedBirthdayDateKey(days, keys, '2026-11-26')).toBe('2026-11-27');
	expect(getAnimatedBirthdayDateKey(days, keys, '2026-11-28')).toBe('2026-11-27');
	expect(getAnimatedBirthdayDateKey([days[1]], keys, '2026-11-26')).toBeUndefined();
});

describe('calendar day decorations', () => {
	it.each([
		[2026, 26],
		[2027, 25],
		[2029, 22],
		[2030, 28]
	])('decorates only the fourth Thursday of November in %i', (year, thanksgiving) => {
		for (let day = 20; day <= 30; day++) {
			expect(getCalendarDecoration(new Date(year, 10, day, 23, 59))).toBe(
				day === thanksgiving ? 'thanksgiving' : null
			);
		}
	});

	it.each([
		[6, 'subtle'],
		[7, 'subtle'],
		[8, 'full'],
		[9, 'moderate'],
		[10, 'moderate']
	] as const)('decorates November %i with %s intensity', (day, intensity) => {
		for (const hour of [0, 12, 23]) {
			const date = new Date(2026, 10, day, hour, 59);
			expect(getCalendarDecoration(date)).toBe('diwali');
			expect(getDiwaliIntensity(date)).toBe(intensity);
		}
	});

	it('supports separately configured years, month boundaries, and a noncentral main day', () => {
		// Synthetic configuration verifies the mechanism; these are not festival dates.
		const festivals = [{ startDate: '2035-10-30', mainDate: '2035-11-02', endDate: '2035-11-03' }];
		for (const date of [new Date(2035, 9, 30), new Date(2035, 9, 31), new Date(2035, 10, 1)]) {
			expect(getDiwaliIntensity(date, festivals)).toBe('subtle');
		}
		expect(getDiwaliIntensity(new Date(2035, 10, 2), festivals)).toBe('full');
		expect(getDiwaliIntensity(new Date(2035, 10, 3), festivals)).toBe('moderate');
		for (const date of [new Date(2035, 9, 29), new Date(2035, 10, 4), new Date(2036, 10, 2)]) {
			expect(getDiwaliIntensity(date, festivals)).toBeNull();
		}
		expect(getDiwaliIntensity(new Date(2026, 10, 8), festivals)).toBeNull();
		expect(getDiwaliIntensity(new Date(2026, 10, 8), [])).toBeNull();
	});

	it.each([0, 12, 23])('matches Diwali on its local civil date at hour %i', (hour) => {
		expect(getCalendarDecoration(new Date(2026, 10, 8, hour, 59))).toBe('diwali');
	});

	it.each([
		new Date(2026, 10, 5),
		new Date(2026, 10, 11),
		new Date(2025, 10, 8),
		new Date(2027, 10, 8),
		new Date(2028, 10, 8)
	])('does not repeat Diwali on adjacent dates or unconfigured years (%s)', (date) => {
		expect(getCalendarDecoration(date)).toBeNull();
		expect(getDiwaliIntensity(date)).toBeNull();
	});

	it('decorates the visible Diwali date before the holiday, alongside Halloween', () => {
		const range = resolveCalendarDisplayRange(new Date(2026, 9, 30), {
			weeks: 3,
			anchor: 'rolling'
		});
		expect(range.days.map((date) => getCalendarDecoration(date)).filter(Boolean)).toEqual([
			'halloween',
			'diwali',
			'diwali',
			'diwali',
			'diwali',
			'diwali'
		]);
	});

	it.each([2026, 2027, 2028, 2035])('matches October 31 throughout %i', (year) => {
		for (const hour of [0, 12, 23]) {
			expect(getCalendarDecoration(new Date(year, 9, 31, hour, 59))).toBe('halloween');
		}
	});

	it.each([2026, 2027, 2028, 2035])(
		'matches Christmas Eve and Christmas Day throughout %i without decorating adjacent dates',
		(year) => {
			for (const hour of [0, 12, 23]) {
				expect(getCalendarDecoration(new Date(year, 11, 23, hour, 59))).toBeNull();
				expect(getCalendarDecoration(new Date(year, 11, 24, hour, 59))).toBe('christmas-eve');
				expect(getCalendarDecoration(new Date(year, 11, 25, hour, 59))).toBe('christmas-day');
				expect(getCalendarDecoration(new Date(year, 11, 26, hour, 59))).toBeNull();
			}
		}
	);

	it('decorates only December 24 and 25 in a week containing Christmas', () => {
		const range = resolveCalendarDisplayRange(new Date(2026, 11, 21), {
			weeks: 1,
			anchor: 'rolling'
		});
		expect(range.days.map((date) => getCalendarDecoration(date))).toEqual([
			null,
			null,
			null,
			'christmas-eve',
			'christmas-day',
			null,
			null
		]);
	});

	it('decorates only October 31 in a week crossing into November', () => {
		const range = resolveCalendarDisplayRange(new Date(2026, 9, 28), {
			weeks: 1,
			anchor: 'rolling'
		});
		expect(range.days.map((date) => getCalendarDecoration(date))).toEqual([
			null,
			null,
			null,
			'halloween',
			null,
			null,
			null
		]);
	});

	it.each([new Date(2026, 5, 1), new Date(2026, 11, 28)])(
		'leaves unrelated weeks and year boundaries undecorated (%s)',
		(start) => {
			const range = resolveCalendarDisplayRange(start, { weeks: 3, anchor: 'rolling' });
			expect(range.days.every((date) => getCalendarDecoration(date) === null)).toBe(true);
		}
	);

	it('rejects invalid dates', () => {
		expect(getCalendarDecoration(new Date(NaN))).toBeNull();
		expect(getDiwaliIntensity(new Date(NaN))).toBeNull();
	});
});

describe('calendar date preview', () => {
	it('parses a local civil date without a UTC conversion', () => {
		const date = parseCalendarPreviewDate('2027-10-31');
		expect(date).toEqual(new Date(2027, 9, 31));
		expect(getCalendarDecoration(date!)).toBe('halloween');
	});

	it.each([null, '', '2026-02-30', '2026-13-01', '2026-10-31T00:00:00Z', 'junk'])(
		'ignores invalid preview input %s',
		(value) => expect(parseCalendarPreviewDate(value)).toBeNull()
	);
});

describe('birthday occurrences', () => {
	it.each([
		{ title: "🎂 Morgan's Birthday", allDay: true },
		{ title: 'Morgan’s Birthday 🎂 🎈', allDay: true },
		{ title: '🎂️ Ana-María’s Birthday 🎉', allDay: true },
		{ title: 'James’ birthday', allDay: true },
		{ title: "Mo's Birthday", allDay: true, eventType: 'default' },
		{ title: 'Anniversary of birth', allDay: false, eventType: 'birthday' }
	])('classifies $title', (event) => {
		expect(isBirthdayOccurrence(event)).toBe(true);
	});

	it.each([
		{ title: 'Birthday party', allDay: true },
		{ title: "Morgan's birthday dinner", allDay: true },
		{ title: "Morgan's Birthday", allDay: false },
		{ title: "Morgan's Birthday", allDay: true, eventType: 'outOfOffice' },
		{ title: "Morgan's Birthday", allDay: true, eventType: 'birthday', status: 'cancelled' },
		{ title: "Cancelled: Morgan's Birthday", allDay: true }
	])('excludes $title', (event) => {
		expect(isBirthdayOccurrence(event)).toBe(false);
	});

	it('preserves civil dates, uses the calendar zone for instants, and deduplicates starts', () => {
		const format = new Intl.DateTimeFormat('en-CA', {
			timeZone: 'America/Chicago',
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		});
		const occurrence: CalEvent = {
			title: "Morgan's birthday",
			isBirthday: true,
			allDay: true,
			start: new Date('2026-11-01T00:00:00Z'),
			rawStartYMD: '2026-11-01',
			rawEndYMD: '2026-11-02'
		};
		const events: CalEvent[] = [
			occurrence,
			{ ...occurrence, calendarId: 'another-source' },
			{ title: 'Birthday', isBirthday: true, start: new Date('2026-11-01T05:30:00Z') },
			{ title: 'Birthday', isBirthday: true, start: new Date('2026-11-03T05:30:00Z') },
			{ ...occurrence, start: new Date(NaN), rawStartYMD: '2026-11-03' },
			{ ...occurrence, rawStartYMD: '2026-11-32' }
		];
		const keys = getBirthdayDateKeys(events, format.format);
		expect([...keys]).toEqual(['2026-11-01', '2026-11-02']);
		expect(keys.has(getCalendarCivilDateKey(new Date(2026, 10, 1)))).toBe(true);
		expect(getBirthdayDateKeys([occurrence], format.format).has('2026-11-02')).toBe(false);
	});

	it('counts only the sources that survive existing calendar suppression', () => {
		const hidden: CalEvent = {
			title: "Morgan's Birthday",
			start: new Date('2026-12-20T00:00:00Z'),
			rawStartYMD: '2026-12-20',
			isBirthday: true,
			allDay: true,
			calendarId: 'hidden'
		};
		const visible = { ...hidden, calendarId: 'visible' };
		const calendars = new Map([
			['hidden', { id: 'hidden' }],
			['visible', { id: 'visible' }]
		]);
		const suppressions = [{ calendarId: 'hidden' }];
		const keys = (events: CalEvent[]) =>
			getBirthdayDateKeys(
				filterSuppressedEvents(events, calendars, suppressions, new Date(), 'America/Chicago'),
				() => '2026-12-20'
			);
		expect(keys([hidden]).size).toBe(0);
		expect([...keys([hidden, visible])]).toEqual(['2026-12-20']);
	});

	it('resolves the birthday only on an eligible civil date without a holiday', () => {
		const range = resolveCalendarDisplayRange(new Date(2026, 10, 23), {
			weeks: 1,
			anchor: 'rolling'
		});
		const keys = new Set(['2026-11-24', '2026-11-26']);
		expect(
			range.days.map((date) =>
				getCalendarDecoration(date, {
					hasBirthday: keys.has(getCalendarCivilDateKey(date))
				})
			)
		).toEqual([null, 'birthday', null, 'thanksgiving', null, null, null]);
		expect(getCalendarDecoration(new Date(2026, 9, 31), { hasBirthday: true })).toBe('halloween');
		expect(getCalendarDecoration(new Date(2026, 10, 8), { hasBirthday: true })).toBe('diwali');
		expect(getCalendarDecoration(new Date(2026, 11, 24), { hasBirthday: true })).toBe(
			'christmas-eve'
		);
		expect(getCalendarDecoration(new Date(2026, 11, 25), { hasBirthday: true })).toBe(
			'christmas-day'
		);
		expect(getCalendarDecoration(new Date(NaN), { hasBirthday: true })).toBeNull();
	});
});
