import worldCountries from "world-countries";

export type Country = {
  name: string;
  code: string;
  lat: number;
  lng: number;
};

export const COUNTRIES: Country[] = worldCountries
  .map((country) => ({
    name: country.name.common,
    code: country.cca2,
    lat: country.latlng?.[0] ?? 0,
    lng: country.latlng?.[1] ?? 0,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

export const COUNTRY_NAMES = COUNTRIES.map((c) => c.name);

export function findCountry(name: string): Country | undefined {
  const trimmed = name.trim();
  return (
    COUNTRIES.find((c) => c.name === trimmed) ||
    COUNTRIES.find((c) => c.name.toLowerCase() === trimmed.toLowerCase()) ||
    COUNTRIES.find((c) => c.code.toLowerCase() === trimmed.toLowerCase())
  );
}
