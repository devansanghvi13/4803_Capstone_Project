import { dateKey, fromKey, holidaysFor } from '../../helpers/calendar/holidays';
import { longDate, monthTitle } from '../../helpers/calendar/eventFormat';

type NearbyPreview = { name: string; place: string; dist: string; time: string };

const weekdayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const settingsDayOffsetMs = 86_400_000;

function addDays(base: Date, offset: number) {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
}

// Weather badges & nearby counts around "today" (Saturday in the demo), staying 100% consistent with DailyPlanDemo.
function forecastForOffset(offset: number) {
  const table: Record<number, { icon: string; temp: string; summary: string }> = {
    0: { icon: '0', temp: '64°', summary: '64°F avg · Clear all day' },
    1: { icon: '1', temp: '61°', summary: '61°F avg · Mostly clear' },
    2: { icon: '2', temp: '59°', summary: '59°F avg · Partly cloudy' },
    3: { icon: '0', temp: '63°', summary: '63°F avg · Sunny' },
    4: { icon: '61', temp: '56°', summary: '56°F avg · Light rain possible' },
    5: { icon: '1', temp: '62°', summary: '62°F avg · Mostly sunny' },
    6: { icon: '0', temp: '66°', summary: '66°F avg · Clear and mild' },
  };
  return table[offset];
}

const nearbyByOffset: Record<number, NearbyPreview[]> = {
  0: [
    { name: 'GT Home Football', place: 'Bobby Dodd Stadium', dist: '0.8 mi', time: '3:30 PM' },
    { name: 'Midtown Farmers Market', place: 'Piedmont Ave', dist: '0.6 mi', time: '9:00 AM' },
    { name: 'Street Food Pop-up', place: 'Centennial Park', dist: '1.2 mi', time: '12:00 PM' },
  ],
  1: [
    { name: 'Sunday Jazz Matinee', place: 'Fox Theatre', dist: '1.1 mi', time: '2:00 PM' },
  ],
  4: [
    { name: 'Midtown Art Walk', place: 'Peachtree St', dist: '0.7 mi', time: '5:30 PM' },
    { name: 'Tech Square Night Market', place: '5th St NW', dist: '0.9 mi', time: '6:00 PM' },
  ],
  5: [
    { name: 'Westside Holiday Market', place: 'Howell Mill Rd', dist: '0.5 mi', time: '4:00 PM' },
    { name: 'First Friday Symphony', place: 'Symphony Hall', dist: '1.0 mi', time: '7:30 PM' },
    { name: 'Piedmont Lantern Walk', place: 'Piedmont Park', dist: '1.3 mi', time: '6:30 PM' },
    { name: 'College Basketball', place: 'McCamish Pavilion', dist: '0.8 mi', time: '7:00 PM' },
    { name: 'Evening Food Trucks', place: 'Midtown Plaza', dist: '0.4 mi', time: '5:00 PM' },
  ],
  [-2]: [
    { name: 'Evening Trivia Night', place: 'Monday Night Brewing', dist: '0.7 mi', time: '7:00 PM' },
  ],
};

function trafficLevel(count: number): 'high' | 'medium' | 'low' {
  if (count >= 5) return 'high';
  if (count >= 3) return 'medium';
  return 'low';
}

export default function DemoCalendar({
  active,
  today,
  selectedOffset,
  pickOffset,
}: {
  active: boolean;
  today: Date;
  selectedOffset: number;
  pickOffset: number;
}) {
  const year = today.getFullYear();
  const month = today.getMonth();
  const todayKey = dateKey(today);
  const selectedDate = addDays(today, selectedOffset);
  const selectedKey = dateKey(selectedDate);
  const tomorrowKey = dateKey(addDays(today, 1));

  // Build month grid cells for the demo's current month.
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: firstWeekday }, () => null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(dateKey(new Date(year, month, d)));
  while (cells.length % 7) cells.push(null);

  const monthHolidays = new Map<string, string>();
  for (const h of holidaysFor(year)) monthHolidays.set(h.date, h.name);

  // One sample owner event tomorrow (Sunday) so Next 3 days shows "4 nearby, 1 of your own".
  const ownEventByKey = new Map<string, { name: string; impact: 'high' }>([
    [tomorrowKey, { name: 'Catering order', impact: 'high' }],
  ]);

  const offsetOf = (key: string) => Math.round((fromKey(key).getTime() - today.getTime()) / settingsDayOffsetMs);
  const selectedNearby = nearbyByOffset[selectedOffset] ?? [];
  const selectedWeather = forecastForOffset(selectedOffset);
  const selectedOwn = ownEventByKey.get(selectedKey);
  const selectedHoliday = monthHolidays.get(selectedKey);

  return (
    <div className="demo-page" data-active={active} inert={!active}>
      <header className="plan-demo-header">
        <div>
          <h3>Calendar</h3>
          <time>{monthTitle.format(new Date(year, month, 1))}</time>
        </div>
        <div className="plan-demo-controls" aria-hidden="true">
          <div className="demo-cal-nav">
            <span className="demo-cal-today">Today</span>
            <span className="demo-cal-arrow"><svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
            <span className="demo-cal-arrow"><svg viewBox="0 0 24 24" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
          </div>
        </div>
      </header>

      <div className="plan-demo-band">
        <div>
          <p className="plan-demo-status"><i aria-hidden="true" />Next 3 days</p>
          <p className="plan-demo-headline"><em>4 nearby events</em> in the next 3 days.</p>
          <p className="demo-cal-drivers">4 nearby, 1 of your own. Choose a day below to see what is on it or add your own event.</p>
        </div>
        <dl className="plan-demo-figures">
          <div><dt>Nearby local events</dt><dd data-sign="up">4</dd></div>
          <div><dt>Your created events</dt><dd>1</dd></div>
        </dl>
      </div>

      <div className="demo-cal-columns">
        <section className="demo-cal-month" aria-label="Monthly events calendar">
          <div className="demo-cal-weekdays" aria-hidden="true">
            {weekdayShort.map(day => <span key={day}>{day}</span>)}
          </div>
          <div className="demo-cal-grid">
            {cells.map((key, index) => {
              if (!key) return <span key={`empty-${index}`} className="demo-cal-outside" aria-hidden="true" />;
              const date = fromKey(key);
              const offset = offsetOf(key);
              const nearby = nearbyByOffset[offset] ?? [];
              const holiday = monthHolidays.get(key);
              const own = ownEventByKey.get(key);
              const weather = forecastForOffset(offset);
              const closed = date.getDay() === 1;
              return (
                <button
                  type="button"
                  key={key}
                  className={`demo-cal-day${key === todayKey ? ' is-today' : ''}${closed ? ' is-closed' : ''}`}
                  data-past={key < todayKey || undefined}
                  data-tour={offset === pickOffset ? 'cal-day-pick' : offset === 0 ? 'cal-day-today' : undefined}
                  aria-pressed={key === selectedKey}
                >
                  <span className="demo-cal-day-top">
                    <span className="demo-cal-day-num">{date.getDate()}</span>
                    {weather && (
                      <span className="demo-cal-weather">
                        <img src={`/images/weather/${weather.icon}.png`} alt="" width="11" height="11" />
                        <span>{weather.temp}</span>
                      </span>
                    )}
                  </span>
                  <span className="demo-cal-marks" aria-hidden="true">
                    {holiday && <span className="demo-cal-mark holiday">{holiday}</span>}
                    {nearby.length > 0 && (
                      <span className="demo-cal-mark nearby" data-traffic={trafficLevel(nearby.length)}>
                        {nearby.length} nearby
                      </span>
                    )}
                    {own && <span className="demo-cal-mark event">{own.name}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          <ul className="demo-cal-legend" aria-hidden="true">
            <li><i className="holiday" />Holiday</li>
            <li><i className="event" />Your event</li>
            <li><i className="nearby" data-traffic="high" />Busy (5+)</li>
            <li><i className="nearby" data-traffic="medium" />Moderate (3–4)</li>
            <li><i className="nearby" data-traffic="low" />Low (1–2)</li>
            <li><i className="closed" />Closed</li>
          </ul>
        </section>

        <section className="demo-day-panel" aria-live="polite" aria-atomic="true">
          <header className="demo-day-head">
            <div className="demo-day-title">
              <h4>{longDate.format(selectedDate)}</h4>
              {selectedKey === todayKey && <span className="demo-day-badge">Today</span>}
            </div>
            <p className="demo-day-weather">
              {selectedWeather && <img src={`/images/weather/${selectedWeather.icon}.png`} alt="" width="14" height="14" />}
              <span>{selectedWeather?.summary ?? 'Forecast updates 7 days ahead.'}</span>
            </p>
          </header>

          <div className="demo-day-body">
            {selectedNearby.length > 0 && (
              <div className="demo-disclosure">
                <div className="demo-disclosure-head">
                  <span>Near you</span>
                  <span className="demo-disclosure-count">{selectedNearby.length}</span>
                </div>
                <ul className="demo-nearby-list">
                  {selectedNearby.slice(0, 2).map(item => (
                    <li key={item.name} className="demo-nearby">
                      <strong>{item.name}</strong>
                      <span>{item.place} · {item.dist}</span>
                      <span className="demo-nearby-chip">{item.time}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {selectedOwn && (
              <div className="demo-disclosure">
                <div className="demo-disclosure-head">
                  <span>Your events</span>
                  <span className="demo-disclosure-count">1</span>
                </div>
                <div className="demo-own-event">
                  <strong>{selectedOwn.name}</strong>
                  <span>High impact</span>
                </div>
              </div>
            )}
            {selectedHoliday && !selectedOwn && (
              <div className="demo-disclosure">
                <div className="demo-disclosure-head">
                  <span>Holidays</span>
                  <span className="demo-disclosure-count">1</span>
                </div>
                <div className="demo-holiday-item">
                  <strong>{selectedHoliday}</strong>
                  <span>Holiday</span>
                </div>
              </div>
            )}
          </div>

          <div className="demo-day-foot" aria-hidden="true">
            <span className="demo-add-event">+ Add event</span>
          </div>
        </section>
      </div>
    </div>
  );
}
