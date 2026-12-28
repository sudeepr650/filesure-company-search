import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDownUp,
  ChevronDown,
  CircleHelp,
  MapPin,
  CircleDot,
  Search,
  SearchX,
  X,
} from "lucide-react";
import { loadCompanies } from "./data";
import { createSearch, filterHits, MAX_LENGTH } from "./search";
import Skyline from "./Skyline";
import Results from "./Results";
import "@fontsource-variable/inter";
import "./styles.css";

function Header() {
  const help = useRef(null);
  return (
    <header>
      <div className="wrap flex items-center justify-between">
        <div className="brand">
          <img width="32" alt="" src="./mark.svg" />
          FileSure
        </div>
        <button
          className="flex gap-2 items-center hover:text-blue-700"
          onClick={() => help.current.showModal()}
        >
          <CircleHelp size={18} />
          Search tips
        </button>
        <dialog ref={help} aria-labelledby="tips">
          <div className="flex items-center justify-between mb-4">
            <h2 id="tips">Search tips</h2>
            <button
              aria-label="Close tips"
              onClick={() => help.current.close()}
            >
              <X />
            </button>
          </div>
          <p>
            Try part of a name like <b>Manthan Logistics</b>, or a previous name
            like <b>Everline Foods Pvt Ltd</b>.
          </p>
          <p>
            For one company, enter its full Corporate Identification Number
            (CIN). Verify the number on any close match.
          </p>
          <p>
            When names look alike, compare the CIN and incorporation date. Use
            state and status to narrow the list.
          </p>
        </dialog>
      </div>
    </header>
  );
}

function Select({ icon: Icon, label, value, options, update }) {
  return (
    <label className="pick">
      <Icon size={17} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => update(e.target.value)}
      >
        {label !== "Sort by" && (
          <option value="">
            All {label === "State" ? "states" : "statuses"}
          </option>
        )}
        {options.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  );
}

function Directory({ rows }) {
  const input = useRef(null);
  const heading = useRef(null);
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("Relevance");
  const [page, setPage] = useState(1);
  const search = useMemo(() => createSearch(rows), [rows]);
  const matches = useMemo(() => search(query), [search, query]);
  const hits = filterHits(matches, state, status);
  if (sort === "Name A–Z")
    hits.sort((a, b) => a.row.name.localeCompare(b.row.name));
  if (sort === "Newest first")
    hits.sort((a, b) => b.row.incorporated.localeCompare(a.row.incorporated));
  const options = (key) => [...new Set(rows.map((row) => row[key]))].sort();
  const update = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  function clearFilters() {
    setState("");
    setStatus("");
    setPage(1);
  }
  function reset() {
    clearFilters();
    setQuery("");
    setSort("Relevance");
    input.current.focus();
  }
  function jump(next) {
    setPage(next);
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: "start" });
  }
  const filtered = state || status;
  const long = query.length > MAX_LENGTH;
  const excluded = !hits.length && matches.length > 0;
  return (
    <main>
      <section className="hero">
        <div className="wrap relative">
          <Skyline />
          <div className="relative">
            <h1>Company search</h1>
            <p>Find a company by its registered name, previous name or CIN.</p>
          </div>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              jump(1);
            }}
          >
            <div className="searchfield">
              <Search size={21} />
              <input
                aria-label="Company name, previous name or CIN"
                ref={input}
                placeholder="Enter company name or CIN"
                value={query}
                onChange={(e) => update(setQuery)(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    update(setQuery)("");
                    input.current.focus();
                  }}
                >
                  <X size={18} />
                </button>
              )}
            </div>
            <Select
              icon={MapPin}
              label="State"
              options={options("state")}
              value={state}
              update={update(setState)}
            />
            <Select
              icon={CircleDot}
              label="Status"
              options={options("status")}
              value={status}
              update={update(setStatus)}
            />
            <button className="primary">Search</button>
          </form>
        </div>
      </section>
      <section className="wrap results">
        <div className="toolbar">
          <h2 ref={heading} tabIndex="-1" aria-live="polite">
            {query.trim() || filtered ? "Search results" : "All companies"}{" "}
            <span>{hits.length}</span>
          </h2>
          {filtered && (
            <button className="link" onClick={clearFilters}>
              Clear filters
            </button>
          )}
          {hits.length > 1 && (
            <Select
              icon={ArrowDownUp}
              label="Sort by"
              options={["Relevance", "Name A–Z", "Newest first"]}
              value={sort}
              update={update(setSort)}
            />
          )}
        </div>
        {hits.length > 0 ? (
          <Results hits={hits} page={page} changePage={jump} />
        ) : (
          <div className="empty">
            <SearchX size={34} className="mx-auto mb-4 text-blue-600" />
            <h2>
              {long
                ? "Search is too long"
                : excluded
                  ? "No companies match these filters"
                  : "No companies found"}
            </h2>
            <p>
              {long
                ? "Use up to 120 characters. Try just the distinctive part of the name."
                : excluded
                  ? "Keep your search and remove the state and status filters."
                  : "Check your spelling, try fewer words or enter a company number."}
            </p>
            <button
              className="primary"
              onClick={excluded ? clearFilters : reset}
            >
              {excluded ? "Remove filters" : "Reset search"}
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

function App() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    loadCompanies(controller.signal)
      .then(setRows)
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [attempt]);
  return (
    <>
      <Header />
      {rows ? (
        <Directory rows={rows} />
      ) : (
        <div role="status" className="empty wrap">
          {error ? (
            <>
              <p>
                Could not load company records. Check your connection and try
                again.
              </p>
              <button
                className="primary"
                onClick={() => {
                  setError(false);
                  retry(attempt + 1);
                }}
              >
                Retry
              </button>
            </>
          ) : (
            "Loading companies…"
          )}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
