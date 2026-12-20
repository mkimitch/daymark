// Deliberately fictional. These fixtures are never imported by production code.
export const scenes = {
	halloween: {
		date: '2026-10-31',
		anchor: '2026-10-29',
		offset: '-05:00',
		title: 'Halloween',
		caption: 'October 31, 2026',
		events: [
			['09:00', 'Pumpkin Decorating'],
			['11:30', 'Fall Festival'],
			['15:00', 'Costume Parade'],
			['17:30', 'Trick-or-Treating'],
			['19:30', 'Halloween Movie Night']
		]
	},
	diwali: {
		date: '2026-11-08',
		anchor: '2026-11-03',
		offset: '-06:00',
		title: 'Diwali / Deepavali',
		caption: 'November 8, 2026',
		// Four events trigger the real component's crowded-cell treatment, hiding
		// the lantern. Keep three here; preparations are on the preceding day.
		events: [
			['16:00', 'Family Celebration'],
			['18:00', 'Diya Lighting'],
			['19:30', 'Diwali Dinner']
		]
	}
};

export const selectScenes = (args) => {
	if (!args.length || (args.length === 1 && args[0] === 'all')) return Object.keys(scenes);
	if (args.some((name) => !Object.hasOwn(scenes, name))) {
		throw new Error('Choose halloween, diwali, or all.');
	}
	return [...new Set(args)];
};

export const fixtureFor = (name, scene = scenes[name]) => {
	if (!scene) throw new Error(`Unknown demo scene: ${name}`);
	const events = [];
	const add = (date, time, title, calendarId = 'demo-celebrations') => {
		// These 2026 fixtures straddle Chicago's November 1 DST boundary.
		const offset = date < '2026-11-01' ? '-05:00' : '-06:00';
		const start = `${date}T${time}:00${offset}`;
		events.push({
			id: `demo-${events.length}`,
			title,
			calendarId,
			start,
			end: new Date(Date.parse(start) + 45 * 60 * 1000).toISOString()
		});
	};
	scene.events.forEach(([time, title]) => add(scene.date, time, title));
	for (let day = 0; day < 7; day++) {
		// UTC arithmetic here generates ISO civil dates only, never UI instants.
		const date = new Date(Date.parse(`${scene.anchor}T12:00:00Z`) + day * 86400000)
			.toISOString()
			.slice(0, 10);
		if (date === scene.date) continue;
		add(date, '09:00', 'Morning Walk', 'demo-plans');
		add(date, '17:00', 'Library Visit', 'demo-plans');
		if (day === 0) {
			[
				'Market Visit',
				'Craft Workshop',
				'Garden Time',
				'Reading Time',
				'Pick up Supplies',
				'Bake Cookies'
			].forEach((title, i) => add(date, `${10 + i}:30`, title, 'demo-plans'));
		}
		if (name === 'diwali' && date === '2026-11-07') {
			add(date, '11:00', 'Rangoli Decorating');
		}
	}
	return {
		'/api/calendars': [
			{ id: 'demo-celebrations', name: 'Celebrations', color: '#dcad63' },
			{ id: 'demo-plans', name: 'Everyday Plans', color: '#88aed4' }
		],
		'/api/calendar-config': {
			calendars: [],
			calendarDisplay: { weeks: 1, anchor: 'rolling' },
			calendarSuppressions: []
		},
		'/api/calendar': { events, zone: 'America/Chicago' },
		'/api/calendar-overlays': [],
		'/api/tasks': [],
		'/api/photos': { files: [] },
		'/api/weather': null,
		'/api/server-sysinfo': {}
	};
};

export const birthdayPreviewDate = '2026-11-23';

export const birthdayFixture = (weeks = 1) => {
	const fixture = fixtureFor('birthday', {
		date: birthdayPreviewDate,
		anchor: birthdayPreviewDate,
		events: []
	});
	fixture['/api/calendar-config'].calendarDisplay.weeks = weeks;
	fixture['/api/calendar-config'].calendarSuppressions = [{ calendarId: 'demo-paused' }];
	fixture['/api/calendars'].push(
		{ id: 'demo-family', name: 'Family', color: '#c6a0ff' },
		{ id: 'demo-paused', name: 'Paused calendar', color: '#93bdb0' }
	);
	const events = [];
	const add = (title, start, end, options = {}) =>
		events.push({
			id: `demo-birthday-${events.length}`,
			calendarId: 'demo-celebrations',
			title,
			start,
			end,
			...options
		});
	const allDay = (title, day, next, options) => add(title, day, next, { allDay: true, ...options });
	const timed = (title, day, time, options) => {
		const start = `${day}T${time}:00-06:00`;
		add(title, start, new Date(Date.parse(start) + 45 * 60_000).toISOString(), options);
	};
	allDay('🎂 Morgan’s Birthday', '2026-11-24', '2026-11-25', { recurrence: { isRecurring: true } });
	allDay('Morgan’s Birthday', '2026-11-24', '2026-11-25', { calendarId: 'demo-family' });
	allDay("Parker's Birthday 🎈", '2026-11-24', '2026-11-25', { calendarId: 'demo-family' });
	allDay("Avery's Birthday", '2026-11-25T00:00:00-06:00', '2026-11-26T00:00:00-06:00');
	allDay("Jordan's Birthday", '2026-11-26', '2026-11-27');
	allDay("Casey's Birthday", '2026-11-27', '2026-11-28', { calendarId: 'demo-paused' });
	allDay("Drew's Birthday", '2026-11-23', '2026-11-24', { status: 'cancelled' });
	allDay("Riley's Birthday", '2026-11-31', '2026-12-02');
	add('Invalid start', 'invalid', undefined, { eventType: 'birthday' });
	add('Invalid timestamp', '2026-11-31T09:00:00-06:00', undefined, { eventType: 'birthday' });
	add('Remy', '2026-11-29T05:30:00Z', '2026-11-29T06:15:00Z', { eventType: 'birthday' });
	allDay("Quinn's Birthday", '2026-11-30T00:00:00-06:00');
	timed('Neighborhood walk', '2026-11-24', '09:15', { calendarId: 'demo-plans' });
	for (const [time, title] of [
		['07:30', 'Piano practice'],
		['09:15', 'Pick up groceries'],
		['11:30', 'Lunch with friends'],
		['14:00', 'Library visit'],
		['16:30', 'Swim lesson'],
		['18:45', 'Dinner at home']
	])
		timed(title, '2026-11-25', time, { calendarId: 'demo-plans' });
	timed('Put the pie in the oven', '2026-11-26', '10:00');
	timed('Thanksgiving lunch', '2026-11-26', '13:30');
	timed('Birthday party', '2026-11-29', '14:00');
	add("Taylor's Birthday", '2026-11-29T00:00:00-06:00', '2026-11-30T00:00:00-06:00', {
		allDay: false
	});
	fixture['/api/calendar'].events = events;
	return fixture;
};

export const christmasPreviewDate = '2026-12-21';

export const christmasFixture = ({ weeks = 1, crowded = false } = {}) => {
	const fixture = fixtureFor('christmas', {
		date: christmasPreviewDate,
		anchor: christmasPreviewDate,
		events: []
	});
	fixture['/api/calendar-config'].calendarDisplay.weeks = weeks;
	fixture['/api/calendars'].push({ id: 'demo-family', name: 'Family', color: '#c6a0ff' });
	const events = [];
	const add = (title, start, end, options = {}) =>
		events.push({
			id: `demo-christmas-${events.length}`,
			calendarId: 'demo-celebrations',
			title,
			start,
			end,
			...options
		});
	const allDay = (title, day, next, options) => add(title, day, next, { allDay: true, ...options });
	const timed = (title, day, time, options) => {
		const start = `${day}T${time}:00-06:00`;
		add(title, start, new Date(Date.parse(start) + 45 * 60_000).toISOString(), options);
	};
	if (weeks === 1 && !crowded) {
		for (const [time, title] of [
			['08:00', 'Drop off Mail'],
			['10:00', 'Grocery Run'],
			['12:30', 'Lunch with Neighbors'],
			['15:00', 'Pick up Packages'],
			['17:00', 'Winter Walk'],
			['19:00', 'Holiday Movie']
		])
			timed(title, '2026-12-21', time, { calendarId: 'demo-plans' });
	}
	timed('Morning Walk', '2026-12-23', '09:00', { calendarId: 'demo-plans' });
	timed('Wrap Last Gifts', '2026-12-23', '17:30', { calendarId: 'demo-plans' });
	allDay("Morgan's Birthday", '2026-12-24', '2026-12-25', { calendarId: 'demo-family' });
	timed('Bake Sugar Cookies', '2026-12-24', '14:00');
	timed('Candlelight Service', '2026-12-24', '19:00');
	allDay('Christmas Day', '2026-12-25', '2026-12-26');
	timed('Open Presents', '2026-12-25', '08:30');
	timed('Christmas Dinner', '2026-12-25', '17:00');
	if (crowded) {
		timed('Prep Hot Cocoa', '2026-12-24', '16:00', { calendarId: 'demo-plans' });
		timed('Holiday Lights Drive', '2026-12-24', '20:30', { calendarId: 'demo-plans' });
		timed('Family Video Call', '2026-12-25', '11:00', { calendarId: 'demo-plans' });
		timed('Board Games', '2026-12-25', '14:30', { calendarId: 'demo-plans' });
	}
	timed('Boxing Day Brunch', '2026-12-26', '10:30', { calendarId: 'demo-plans' });
	fixture['/api/calendar'].events = events;
	return fixture;
};
