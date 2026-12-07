import {
  breakdown,
  confidenceLevel,
  confidenceOn,
  recommended,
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
  onSelect: (name: string) => void;
};

export default function DailyPlanTable({
  items,
  day,
  plan,
  settings,
  selectedName,
  biggestLift,
  maxRecommended,
  onSelect,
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
              <tr
                key={item.name}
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
                    data-level={confidenceLevel[confidenceOn(item, day)]}
                    aria-hidden="true"
                  >
                    <i />
                    <i />
                    <i />
                  </span>
                  {confidenceOn(item, day)}
                </td>
              </tr>
          );
        })}
      </tbody>
    </table>
  );
}
