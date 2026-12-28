import { Building2, ChevronLeft, ChevronRight } from "lucide-react";

const date = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function Company({ hit }) {
  const { row, former, close, match } = hit;
  return (
    <tr>
      <td className="identity">
        <div className="flex gap-3 items-start">
          <span className="building">
            <Building2 size={20} strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <h3>{row.name}</h3>
            <p className="cin">{row.company_number}</p>
            {row.old_name && (
              <p className={former ? "former matched" : "former"}>
                Formerly {row.old_name}
              </p>
            )}
            {(match || close) && (
              <p className="matched text-xs mt-1">
                {match || "Close"} match
                {former ? " by previous name" : ""}
              </p>
            )}
          </div>
        </div>
      </td>
      <td data-label="State">{row.state}</td>
      <td data-label="Incorporated">
        {date.format(new Date(row.incorporated))}
      </td>
      <td data-label="Paid-up capital" className="capital">
        {money.format(row.paid_up_capital_inr)}
      </td>
      <td className="status">
        <span className="badge" data-status={row.status}>
          {row.status}
        </span>
      </td>
    </tr>
  );
}

export default function Results({ hits, page, changePage }) {
  const size = 10;
  const pages = Math.ceil(hits.length / size);
  const start = (page - 1) * size;
  const first = Math.max(1, Math.min(page - 2, pages - 4));
  return (
    <>
      <div className="tablebox">
        <table aria-label="Company results">
          <thead>
            <tr>
              <th>Company name &amp; CIN</th>
              <th>State</th>
              <th>Incorporated</th>
              <th className="capital">Paid-up capital</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {hits.slice(start, start + size).map((hit) => (
              <Company key={hit.row.company_number} hit={hit} />
            ))}
          </tbody>
        </table>
      </div>
      <nav aria-label="Result pages">
        <span>
          Showing {start + 1}–{Math.min(start + size, hits.length)} of{" "}
          {hits.length}
        </span>
        {pages > 1 && (
          <div className="flex gap-1">
            <button
              aria-label="Previous page"
              disabled={page === 1}
              onClick={() => changePage(page - 1)}
            >
              <ChevronLeft size={17} />
            </button>
            {Array.from(
              { length: Math.min(pages, 5) },
              (_, i) => first + i,
            ).map((n) => (
              <button
                key={n}
                aria-current={n === page ? "page" : undefined}
                onClick={() => changePage(n)}
              >
                {n}
              </button>
            ))}
            <button
              aria-label="Next page"
              disabled={page === pages}
              onClick={() => changePage(page + 1)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        )}
      </nav>
    </>
  );
}
