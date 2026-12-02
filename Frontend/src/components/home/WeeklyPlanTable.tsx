import type { Item, Plan } from '../../helpers/home/planData';

type Props = {
  days: Date[];
  items: Item[];
  plans: Record<string, Plan>;
  now: Date;
  plannedQuantity: (item: Item, day: Date) => number;
};

export default function WeeklyPlanTable({
  days,
  items,
  plans,
  now,
  plannedQuantity,
}: Props) {
  const todayKey = now.toDateString();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();

  return (
    <div className="prep-scroll">
      <table className="prep-table prep-week">
        <thead>
          <tr>
            <th scope="col">Item</th>
            {days.map((day) => (
              <th
                scope="col"
                key={day.toDateString()}
                data-selected={day.toDateString() === todayKey}
                data-past={day.getTime() < todayStart || undefined}
              >
                <div className="week-day">
                  <span>
                    {day.toLocaleDateString(undefined, { weekday: 'short' })}
                  </span>
                  <strong>{day.getDate()}</strong>
                  <small>
                    {plans[day.toDateString()]?.confirmed
                      ? 'Confirmed'
                      : 'Draft'}
                  </small>
                </div>
              </th>
            ))}
            <th scope="col" className="prep-total">
              Week total
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.name}>
              <th scope="row">
                {item.name}
                <small>{item.unit}</small>
              </th>
              {days.map((day) => (
                <td
                  className="prep-number"
                  key={day.toDateString()}
                  data-selected={day.toDateString() === todayKey}
                  data-past={day.getTime() < todayStart || undefined}
                >
                  {plannedQuantity(item, day)}
                </td>
              ))}
              <td className="prep-number prep-total">
                {days.reduce((sum, day) => sum + plannedQuantity(item, day), 0)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
