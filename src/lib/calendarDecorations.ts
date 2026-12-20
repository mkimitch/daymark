import { normalizeTitle } from './calendarMerge';
import type { CalEvent } from './config/types';

export const decorationIds = [
	'halloween',
	'diwali',
	'thanksgiving',
	'christmas-eve',
	'christmas-day',
	'birthday'
] as const;
export type CalendarDecoration = (typeof decorationIds)[number];
export type DiwaliIntensity = 'subtle' | 'full' | 'moderate';

export type DiwaliFestival = {
	// Inclusive, zero-padded local civil dates. Each entry explicitly includes its year.
	startDate: string;
	mainDate: string;
	endDate: string;
};

export const diwaliFestivals: readonly DiwaliFestival[] = [
	// Shared calendar's Deepavali entry: Nov 6–11 exclusive. Main day: Nov 8.
	{ startDate: '2026-11-06', mainDate: '2026-11-08', endDate: '2026-11-10' }
];

export const getCalendarCivilDateKey = (date: Date): string =>
	`${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const getDiwaliIntensity = (
	date: Date,
	festivals: readonly DiwaliFestival[] = diwaliFestivals
): DiwaliIntensity | null => {
	if (!Number.isFinite(date.getTime())) return null;
	const civilDate = getCalendarCivilDateKey(date);
	const festival = festivals.find(
		({ startDate, endDate }) => startDate <= civilDate && civilDate <= endDate
	);
	if (!festival) return null;
	if (civilDate === festival.mainDate) return 'full';
	return civilDate < festival.mainDate ? 'subtle' : 'moderate';
};

const calendarDecorations: ReadonlyArray<{
	year?: number;
	month: number;
	day: number;
	decoration: CalendarDecoration;
}> = [
	{ month: 10, day: 31, decoration: 'halloween' },
	{ month: 12, day: 24, decoration: 'christmas-eve' },
	{ month: 12, day: 25, decoration: 'christmas-day' }
];

// Calendar columns are local civil dates, also used for their day/month headings.
// Do not convert them to UTC (or reinterpret them in the feed's timezone).
export const getCalendarDecoration = (
	date: Date,
	{ hasBirthday = false }: { hasBirthday?: boolean } = {}
): CalendarDecoration | null => {
	if (!Number.isFinite(date.getTime())) return null;
	// US Thanksgiving is the fourth Thursday in November.
	if (date.getMonth() === 10 && date.getDay() === 4 && Math.ceil(date.getDate() / 7) === 4)
		return 'thanksgiving';
	return (
		calendarDecorations.find(
			({ year, month, day }) =>
				(year === undefined || year === date.getFullYear()) &&
				month === date.getMonth() + 1 &&
				day === date.getDate()
		)?.decoration ??
		(getDiwaliIntensity(date) ? 'diwali' : null) ??
		(hasBirthday ? 'birthday' : null)
	);
};

export const parseCalendarPreviewDate = (value: string | null): Date | null => {
	if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
	const [year, month, day] = value.split('-').map(Number);
	const date = new Date(year, month - 1, day);
	return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
		? date
		: null;
};

const normalizeBirthdayTitle = (title: string) =>
	normalizeTitle(title.replace(/[\uFE0E\uFE0F\u200D]/g, '')).replaceAll('’', "'");

export const isBirthdayOccurrence = ({
	title,
	allDay,
	eventType,
	status
}: {
	title: string;
	allDay: boolean;
	eventType?: unknown;
	status?: unknown;
}): boolean => {
	if (typeof title !== 'string') return false;
	const normalized = normalizeBirthdayTitle(title);
	if (
		(typeof status === 'string' && status.trim().toLowerCase() === 'cancelled') ||
		/^cancelled\s*:/.test(normalized)
	)
		return false;
	if (eventType === 'birthday') return true;
	if (eventType != null && eventType !== 'default') return false;
	return allDay && /\p{L}(?:'s|s') birthday$/u.test(normalized);
};

export type BirthdayFilters = {
	calendarIds?: readonly string[];
	eventTitles?: readonly string[];
};

export const getBirthdayDateKeys = (
	events: readonly CalEvent[],
	formatInstantDateKey: (date: Date) => string,
	filters?: BirthdayFilters
): ReadonlySet<string> => {
	const dates = new Set<string>();
	const titles = filters?.eventTitles?.map(normalizeBirthdayTitle);
	for (const event of events) {
		if (!event.isBirthday || !(event.start instanceof Date) || !Number.isFinite(+event.start))
			continue;
		if (filters?.calendarIds && !filters.calendarIds.includes(event.calendarId ?? '')) continue;
		if (titles && !titles.includes(normalizeBirthdayTitle(event.title))) continue;
		if (event.rawStartYMD) {
			if (parseCalendarPreviewDate(event.rawStartYMD)) dates.add(event.rawStartYMD);
		} else {
			dates.add(formatInstantDateKey(event.start));
		}
	}
	return dates;
};

export const getAnimatedBirthdayDateKey = (
	visibleDays: readonly Date[],
	birthdayDateKeys: ReadonlySet<string>,
	todayKey: string
): string | undefined => {
	const eligible = visibleDays
		.map((date) => ({ date, key: getCalendarCivilDateKey(date) }))
		.filter(({ date, key }) =>
			birthdayDateKeys.has(key) && getCalendarDecoration(date, { hasBirthday: true }) === 'birthday'
		);
	return (eligible.find(({ key }) => key >= todayKey) ?? eligible.at(-1))?.key;
};
