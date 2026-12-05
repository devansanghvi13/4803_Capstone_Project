import { useId, useState } from 'react';
import {
  durationText,
  eventZone,
  formatMiles,
  formatUpdated,
  mapsLink,
  safeLink,
  shortDate,
  showtimeText,
  zoneLabel,
} from '../../helpers/calendar/eventFormat';
import type { NearbyEvent } from '../../helpers/calendar/eventsAPI';
import { fromKey } from '../../helpers/calendar/holidays';

const collapsedTimes = 2;
const longDescription = 220;

// One scraped event near the store. Collapsed it shows the name, where, how far and when; opened it shows
// everything the listing stated. Details the listing did not state are left out rather than shown empty.
export default function NearbyEventRow({ event, storeZone, open, onToggle }: {
  event: NearbyEvent;
  storeZone?: string;
  open: boolean;
  onToggle: () => void;
}) {
  const detailId = useId();
  const [fullText, setFullText] = useState(false);
  const zone = eventZone(event, storeZone);
  const zoneName = zoneLabel(event, storeZone);
  const link = safeLink(event.url);
  const maps = mapsLink(event);
  const sub = [event.venue, formatMiles(event.distanceMiles)].filter(Boolean).join(' · ');
  const extraTimes = event.showtimes.length - collapsedTimes;
  const address = event.address && event.address !== event.venue ? event.address : '';
  const updated = formatUpdated(event.lastSeen);
  const longText = (event.description?.length ?? 0) > longDescription;

  return (
    <li className="nearby" data-open={open} data-expanded={open || undefined}>
      <button type="button" className="nearby-head" aria-expanded={open} aria-controls={detailId} onClick={onToggle}>
        <span className="nearby-main">
          <strong>{event.name}</strong>
          {sub && <span className="nearby-sub">{sub}</span>}
          <span className="nearby-times">
            {event.showtimes.length === 0 && <span className="nearby-notime">Time not listed</span>}
            {event.showtimes.slice(0, collapsedTimes).map(show => (
              <span className="chip" key={show.start}>{showtimeText(show, zone)}</span>
            ))}
            {extraTimes > 0 && <span className="chip chip--more">+{extraTimes}</span>}
            {zoneName && event.showtimes.length > 0 && <span className="nearby-zone">{zoneName}</span>}
          </span>
        </span>
        <svg className="chevron" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" /></svg>
      </button>

      <div id={detailId} className="nearby-detail" hidden={!open}>
        <dl>
          <div>
            <dt>When</dt>
            <dd>
              <span>{shortDate.format(fromKey(event.local_date))}</span>
              {event.showtimes.length === 0 ? (
                <span className="nearby-notime">Time not listed</span>
              ) : (
                <ul className="showtimes">
                  {event.showtimes.map(show => {
                    const length = durationText(show);
                    return (
                      <li key={show.start}>
                        {show.end === undefined && 'Starts '}{showtimeText(show, zone)}
                        {length && <small>{length}</small>}
                      </li>
                    );
                  })}
                </ul>
              )}
              {zoneName && event.showtimes.length > 0 && <small>Times are in {zoneName}.</small>}
            </dd>
          </div>
          {(event.venue || address) && (
            <div>
              <dt>Where</dt>
              <dd>
                {event.venue && <strong>{event.venue}</strong>}
                {address && <span>{address}</span>}
                {event.distanceMiles !== undefined && <span>{formatMiles(event.distanceMiles)} from your store</span>}
                {maps && <a href={maps} target="_blank" rel="noopener noreferrer">Open in Maps</a>}
              </dd>
            </div>
          )}
          {event.price && (
            <div>
              <dt>Price</dt>
              <dd><span className="chip">{event.price}</span></dd>
            </div>
          )}
          {event.organizer && (
            <div>
              <dt>Hosted by</dt>
              <dd>{event.organizer}</dd>
            </div>
          )}
        </dl>
        {event.description && (
          <p className="nearby-description" data-clamped={(longText && !fullText) || undefined}>{event.description}</p>
        )}
        {longText && (
          <button type="button" className="nearby-more" aria-expanded={fullText} onClick={() => setFullText(value => !value)}>
            {fullText ? 'Show less' : 'Show more'}
          </button>
        )}
        {(link || updated) && (
          <p className="nearby-foot">
            {link && <a href={link.href} target="_blank" rel="noopener noreferrer">View event page · {link.host}</a>}
            {updated && <small>Listing updated {updated}</small>}
          </p>
        )}
      </div>
    </li>
  );
}
