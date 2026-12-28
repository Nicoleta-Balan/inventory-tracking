import { formatMoney } from '../utils/format';

/** The three numbers above the table. They describe the items on screen, so they follow the search. */
const Summary = ({ items, totalValue }) => {
  const figures = [
    ['Total value', formatMoney(totalValue)],
    ['Items', items.length],
    ['Average value', formatMoney(totalValue / items.length)],
  ];

  return (
    <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {figures.map(([label, value]) => (
        <div key={label} className="card px-4 py-3 first:col-span-2 sm:first:col-span-1">
          <dt className="text-sm text-slate-600">{label}</dt>
          <dd className="mt-1 text-xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
};

export default Summary;
