import Papa from "papaparse";

export function parseCSV(text) {
  const { data, errors } = Papa.parse(text, {
    header: true,
    skipEmptyLines: "greedy",
  });
  const ids = new Set();
  if (errors.length || !data.length) throw Error("Unreadable company list");
  for (const row of data) {
    if (
      !row.name ||
      !row.state ||
      !row.status ||
      row.old_name == null ||
      !row.company_number ||
      ids.has(row.company_number) ||
      !/^\d+$/.test(row.paid_up_capital_inr) ||
      !Number.isFinite(Date.parse(row.incorporated))
    ) {
      throw Error("Invalid or duplicate company record");
    }
    ids.add(row.company_number);
  }
  return data;
}

export async function loadCompanies(signal) {
  const response = await fetch(import.meta.env.BASE_URL + "companies.csv", {
    signal,
  });
  if (!response.ok) throw Error("Company list unavailable");
  return parseCSV(await response.text());
}
