import type { GooglePlace } from "@/lib/types";

/** Google's required text mark: exact wording, never translated or wrapped. */
export function GoogleMark() {
  return <span translate="no" className="google-attr">Google Maps</span>;
}

/** Any other data providers Google names for a place, credited next to the mark. */
export function ThirdParty({ list }: { list: GooglePlace["attributions"] }) {
  return list.map((a) => (
    <span key={a.provider}>
      , {a.uri ? <a className="underline" href={a.uri} target="_blank" rel="noopener noreferrer">{a.provider}</a> : a.provider}
    </span>
  ));
}
