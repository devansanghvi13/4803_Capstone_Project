import { Fragment } from 'react';
import {
  breakdown,
  confidenceLevel,
  recommended,
  whyText,
} from '../../helpers/home/planData';
import type { Item, Plan, Settings } from '../../helpers/home/planData';
import { signedQuantity } from '../../helpers/home/signedQuantity';

type Props = {
  items: Item[];
  day: Date;
  plan: Plan;
  settings: Settings;
  selectedName: string;
  biggestLift: string;
  maxRecommended: number;
  expandedName: string;
  onSelect: (name: string) => void;
  onToggleDetails: (name: string) => void;
};

export default function DailyPlanTable({
  items,
  day,
  plan,
  settings,
  selectedName,
  biggestLift,
  maxRecommended,
  expandedName,
  onSelect,
  onToggleDetails,
}: Props) {
  return (
    <table className="prep-table">
      <thead>
        <tr>
          <th scope="col">Item</th>
          <th scope="col">
            Recommended<span className="prep-th-note">change vs usual</span>
          </th>
          <th scope="col" className="prep-confidence">
            Confidence
          </th>
          <th scope="col">Details</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const rec = recommended(item, day, settings);
          const quantity = plan.quantities[item.name] ?? String(rec);
          const isAdjusted = quantity !== '' && Number(quantity) !== rec;
          const change = rec - breakdown(item, day, settings).baseline;
          const isTop = item.name === biggestLift;
          return (
            <Fragment key={item.name}>
              <tr
                className="prep-row"
                data-top={isTop}
                data-selected={item.name === selectedName}
                onClick={(event) => {
                  if (
                    !(event.target as HTMLElement).closest('input, button, a')
                  )
                    onSelect(item.name);
                }}
              >
                <th scope="row">
                  <button
                    type="button"
                    className="prep-item-link"
                    aria-pressed={item.name === selectedName}
                    onClick={() => onSelect(item.name)}
                  >
                    {item.name}
                  </button>
                  <small>
                    {item.unit}
                    {isAdjusted && (
                      <span className="prep-adjusted"> · Adjusted</span>
                    )}
                    {isTop && <span className="prep-tag">Biggest lift</span>}
                  </small>
                </th>
                <td className="prep-number">
                  {rec}
                  <span
                    className="prep-delta"
                    data-sign={change > 0 ? 'up' : change < 0 ? 'down' : 'flat'}
                  >
                    {change === 0 ? 'usual' : signedQuantity(change)}
                  </span>
                  <span className="prep-bar" aria-hidden="true">
                    <i style={{ width: `${(rec / maxRecommended) * 100}%` }} />
                  </span>
                </td>
                <td className="prep-confidence">
                  <span
                    className="prep-meter"
                    data-level={confidenceLevel[item.confidence]}
                    aria-hidden="true"
                  >
                    <i />
                    <i />
                    <i />
                  </span>
                  {item.confidence}
                </td>
                <td>
                  <button
                    className="prep-why"
                    aria-label={'Why this quantity for ' + item.name + '?'}
                    aria-expanded={expandedName === item.name}
                    onClick={() => onToggleDetails(item.name)}
                  >
                    Why?
                    <span className="prep-chevron" aria-hidden="true" />
                  </button>
                </td>
              </tr>
              <tr
                className="prep-detail"
                data-open={expandedName === item.name}
              >
                <td colSpan={4}>
                  <div
                    className="prep-detail-body"
                    inert={expandedName !== item.name}
                  >
                    <div>
                      <p>
                        <strong>{item.confidence} confidence.</strong>{' '}
                        {whyText(item, settings)}
                      </p>
                    </div>
                  </div>
                </td>
              </tr>
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
