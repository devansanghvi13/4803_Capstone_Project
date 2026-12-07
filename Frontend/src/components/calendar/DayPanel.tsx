import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react';
import {
  addEvent,
  impactLabel,
  maxEventName,
  removeEvent,
  setEventImpact,
  type CustomEvent,
  type Impact,
} from '../../helpers/calendar/customEvents';
import { longDate, shortDate } from '../../helpers/calendar/eventFormat';
import type { NearbyEvent } from '../../helpers/calendar/eventsAPI';
import { fromKey, type Holiday } from '../../helpers/calendar/holidays';
import { readLocal, writeLocal } from '../../helpers/shared/localStore';
import { dayNames } from '../../helpers/settings/storeProfile';
import Disclosure from './Disclosure';
import ImpactPicker from './ImpactPicker';
import NearbyEventRow from './NearbyEventRow';

export type UpcomingItem = {
  id: string;
  date: string;
  label: string;
  detail?: string;
  kind: 'holiday' | 'own' | 'nearby';
  distanceMiles?: number;
  impact?: Impact;
  eventId?: string; // a nearby event, so choosing it can open its details
};

const impactLevel: Record<Impact, number> = { low: 1, medium: 2, high: 3 };
const pageSize = 10; // events shown at first, and how many more each Load more adds

// Which sections the owner left open, remembered in this browser like the rest of the calendar.
type Sections = { nearby: boolean; holidays: boolean; own: boolean; upcoming: boolean };
const sectionsKey = 'stocksavvy:calendar-sections';
const defaultSections: Sections = { nearby: true, holidays: true, own: true, upcoming: false };
function readSections(value: unknown): Sections {
  const saved = value && typeof value === 'object' ? (value as Partial<Sections>) : {};
  return {
    nearby: typeof saved.nearby === 'boolean' ? saved.nearby : defaultSections.nearby,
    holidays: typeof saved.holidays === 'boolean' ? saved.holidays : defaultSections.holidays,
    own: typeof saved.own === 'boolean' ? saved.own : defaultSections.own,
    upcoming: typeof saved.upcoming === 'boolean' ? saved.upcoming : defaultSections.upcoming,
  };
}

export default function DayPanel({
  selected, todayKey, holidays, nearby, nearbyError, customEvents, storeZone,
  usuallyClosed, weather, weatherIcon, forecastLoading, upcoming, expandedId, onExpand, onSelectDate,
  expanded, onToggleExpanded,
}: {
  selected: string;
  todayKey: string;
  holidays: Holiday[];
  nearby: NearbyEvent[]; // this day's events, nearest first
  nearbyError: boolean;
  customEvents: CustomEvent[];
  storeZone?: string;
  usuallyClosed: boolean;
  weather: string;
  weatherIcon?: { src: string; alt: string };
  forecastLoading: boolean;
  upcoming: UpcomingItem[];
  expandedId: string | null;
  onExpand: (id: string | null) => void;
  onSelectDate: (date: string, eventId?: string) => void;
  expanded: boolean; // the panel fills the page over a blurred backdrop, with the events in columns
  onToggleExpanded: () => void;
}) {
  const date = fromKey(selected);
  const body = useRef<HTMLDivElement>(null);
  const nearbyListRef = useRef<HTMLUListElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const wasExpanded = useRef(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const [sections, setSections] = useState(() => readLocal(sectionsKey, readSections));
  const [nearbyCols, setNearbyCols] = useState(1);
  const [nearbyShown, setNearbyShown] = useState({ date: selected, count: pageSize }); // resets on another day
  const [upcomingShown, setUpcomingShown] = useState(pageSize);
  const [formOpen, setFormOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftImpact, setDraftImpact] = useState<Impact>('medium');
  const [status, setStatus] = useState({ date: selected, text: '' });

  // An event opened from "Coming up" has to be visible, so its section and the rows above it open too.
  const expandedIndex = nearby.findIndex(event => event.id === expandedId);
  const nearbyOpen = sections.nearby || expandedIndex >= 0;
  const nearbyCount = Math.max(nearbyShown.date === selected ? nearbyShown.count : pageSize, expandedIndex + 1);
  const shownNearby = nearby.slice(0, nearbyCount);
  const shownUpcoming = upcoming.slice(0, upcomingShown);
  const openRow = expanded && expandedIndex >= 0 && nearbyCols > 1
    ? Math.floor(expandedIndex / nearbyCols) + 1
    : undefined;

  function toggleSection(name: keyof Sections) {
    const next = { ...sections, [name]: !(name === 'nearby' ? nearbyOpen : sections[name]) };
    setSections(next);
    writeLocal(sectionsKey, next);
    if (name === 'nearby') onExpand(null);
  }

  useEffect(() => {
    const list = nearbyListRef.current;
    if (!expanded || !nearbyOpen || !list) {
      setNearbyCols(1);
      return;
    }
    const measure = () => {
      const template = getComputedStyle(list).gridTemplateColumns;
      const tracks = template && template !== 'none' && !template.includes('(')
        ? template.trim().split(/\s+/).length
        : 1;
      setNearbyCols(Math.max(1, tracks));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [expanded, nearbyOpen]);

  useEffect(() => {
    if (!expandedId) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    body.current?.querySelector('[data-expanded]')?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, [expandedId]);

  useEffect(() => {
    if (formOpen) nameInput.current?.focus();
  }, [formOpen]);

  // While expanded, the page behind the blur cannot be reached with Tab or a screen reader, and the view
  // closes by itself if the window shrinks to where the panel is not beside the month any more.
  useEffect(() => {
    if (!expanded) {
      if (wasExpanded.current) expandButton.current?.focus();
      wasExpanded.current = false;
      return;
    }
    wasExpanded.current = true;
    const behind = document.querySelectorAll('.workspace-nav, .plan-toolbar, .plan-answer, .calendar-month');
    behind.forEach(element => element.setAttribute('inert', ''));
    const wide = window.matchMedia('(min-width: 851px)');
    const closeIfNarrow = () => { if (!wide.matches) onToggleExpanded(); };
    closeIfNarrow();
    wide.addEventListener('change', closeIfNarrow);
    return () => {
      behind.forEach(element => element.removeAttribute('inert'));
      wide.removeEventListener('change', closeIfNarrow);
    };
  }, [expanded, onToggleExpanded]);

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draftName.trim();
    if (!name) return;
    const saved = addEvent(selected, name, draftImpact);
    setDraftName('');
    setFormOpen(false);
    setStatus({
      date: selected,
      text: saved
        ? `Added ${name} to ${shortDate.format(date)}.`
        : `Added ${name}, but this browser would not save it, so it will be gone after a reload.`,
    });
  }

  function handleFormKey(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== 'Escape') return;
    event.stopPropagation(); // closes the form, not the whole panel
    setFormOpen(false);
  }

  function handlePanelKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape' && expanded) onToggleExpanded();
  }

  const empty = holidays.length + customEvents.length + nearby.length === 0;

  return (
    <>
    {expanded && <div className="panel-backdrop" aria-hidden="true" onClick={onToggleExpanded} />}
    <section className="app-card day-panel" data-expanded={expanded || undefined} aria-labelledby="day-title"
      role={expanded ? 'dialog' : undefined} aria-modal={expanded || undefined} onKeyDown={handlePanelKey}>
      <header className="day-head">
        <div className="day-head-main">
          <div className="day-head-title">
            <h2 id="day-title">{longDate.format(date)}</h2>
            {selected === todayKey && <span className="day-badge">Today</span>}
            {usuallyClosed && (
              <span className="day-badge" data-quiet title={`Your store is usually closed on ${dayNames[date.getDay()]}s.`}>
                Usually closed
              </span>
            )}
          </div>
          <p className="day-weather">
            {weather && weatherIcon && <img src={weatherIcon.src} alt={weatherIcon.alt} />}
            <span>{weather || (forecastLoading ? 'Loading forecast…' : 'No forecast available for this day.')}</span>
          </p>
        </div>
        <button type="button" ref={expandButton} className="panel-expand" data-on={expanded || undefined} onClick={onToggleExpanded}
          aria-label={expanded ? 'Close the expanded view' : 'Expand the events panel'} title={expanded ? 'Close (Esc)' : 'Expand'}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            {expanded ? <path d="M9.5 2.5v4h4M6.5 13.5v-4h-4M9.5 6.5l4-4M6.5 9.5l-4 4" /> : <path d="M10 2h4v4M6 14H2v-4M14 2l-4.5 4.5M2 14l4.5-4.5" />}
          </svg>
        </button>
      </header>

      <div className="day-body" ref={body}>
        {nearbyError && <p className="day-note" role="status">Nearby events could not be loaded.</p>}
        {empty && !nearbyError && <p className="empty-note">No events on this day.</p>}

        {nearby.length > 0 && (
          <Disclosure title="Near you" count={nearby.length} open={nearbyOpen} onToggle={() => toggleSection('nearby')}>
            <ul
              className="nearby-list"
              ref={nearbyListRef}
              style={openRow ? ({ '--open-row': openRow } as CSSProperties) : undefined}
            >
              {shownNearby.map(event => (
                <NearbyEventRow key={event.id} event={event} storeZone={storeZone}
                  open={expandedId === event.id} onToggle={() => onExpand(expandedId === event.id ? null : event.id)} />
              ))}
            </ul>
            {nearby.length > pageSize && (
              <button type="button" className="show-more"
                onClick={() => setNearbyShown({ date: selected, count: nearbyCount < nearby.length ? nearbyCount + pageSize : pageSize })}>
                {nearbyCount < nearby.length ? `Load ${Math.min(pageSize, nearby.length - nearbyCount)} more` : 'Show fewer'}
              </button>
            )}
          </Disclosure>
        )}

        {holidays.length > 0 && (
          <Disclosure title="Holidays" count={holidays.length} open={sections.holidays} onToggle={() => toggleSection('holidays')}>
            <ul className="day-items">
              {holidays.map(holiday => (
                <li key={holiday.name} className="holiday">
                  <div>
                    <strong>{holiday.name}</strong>
                    <span>Holiday</span>
                  </div>
                </li>
              ))}
            </ul>
          </Disclosure>
        )}

        {customEvents.length > 0 && (
          <Disclosure title="Your events" count={customEvents.length} open={sections.own} onToggle={() => toggleSection('own')}>
            <ul className="day-items">
              {customEvents.map(event => (
                <li key={event.id} className="event" data-impact={event.impact}>
                  <div>
                    <strong>{event.name}</strong>
                    <span>
                      <span className="prep-meter" data-level={impactLevel[event.impact]} aria-hidden="true"><i /><i /><i /></span>
                      {impactLabel[event.impact]} impact
                    </span>
                  </div>
                  <button type="button" className="event-remove" aria-label={`Remove ${event.name}`}
                    onClick={() => { removeEvent(event.id); setStatus({ date: selected, text: `Removed ${event.name}.` }); }}>
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                  </button>
                  <ImpactPicker value={event.impact} label={`Impact of ${event.name}`} onChange={(impact) => setEventImpact(event.id, impact)} />
                </li>
              ))}
            </ul>
          </Disclosure>
        )}

        <Disclosure title="Coming up" count={upcoming.length} open={sections.upcoming} onToggle={() => toggleSection('upcoming')}>
          {upcoming.length > 0 ? (
            <ul className="upcoming">
              {shownUpcoming.map(item => (
                <li key={item.id}>
                  <button type="button" onClick={() => onSelectDate(item.date, item.eventId)}>
                    <time dateTime={item.date}>{shortDate.format(fromKey(item.date))}</time>
                    <span className={item.kind === 'holiday' ? 'holiday' : 'event'}>
                      {item.label}
                      {item.detail && <small>{item.detail}</small>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">Nothing in the next four weeks.</p>
          )}
          {upcoming.length > pageSize && (
            <button type="button" className="show-more"
              onClick={() => setUpcomingShown(count => count < upcoming.length ? count + pageSize : pageSize)}>
              {upcomingShown < upcoming.length ? `Load ${Math.min(pageSize, upcoming.length - upcomingShown)} more` : 'Show fewer'}
            </button>
          )}
          <small className="storage-note">Holidays are U.S. dates. Your events are saved in this browser.</small>
        </Disclosure>
      </div>

      <footer className="day-foot">
        <p className="app-status" role="status">{status.date === selected ? status.text : ''}</p>
        {formOpen ? (
          <form className="event-form" aria-label="Add an event" onSubmit={handleAdd} onKeyDown={handleFormKey}>
            <label>
              Event name
              <input ref={nameInput} value={draftName} maxLength={maxEventName} placeholder="e.g. Farmers market next door"
                onChange={(e) => setDraftName(e.target.value)} />
            </label>
            <div className="event-form-impact">
              <span aria-hidden="true">Expected impact</span>
              <ImpactPicker value={draftImpact} label="Expected impact" onChange={setDraftImpact} />
            </div>
            <div className="event-form-actions">
              <button className="btn btn--primary btn--sm" disabled={!draftName.trim()}>
                Add to {shortDate.format(date)}
              </button>
              <button type="button" className="plan-secondary" onClick={() => setFormOpen(false)}>Cancel</button>
            </div>
          </form>
        ) : (
          <button type="button" className="plan-secondary add-event-toggle" onClick={() => setFormOpen(true)}>
            <span aria-hidden="true">+</span> Add event
          </button>
        )}
      </footer>
    </section>
    </>
  );
}
