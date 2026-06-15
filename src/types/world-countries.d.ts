declare module "world-countries" {
  type WorldCountry = {
    name: { common: string };
    cca2: string;
    latlng?: [number, number];
  };

  const countries: WorldCountry[];
  export default countries;
}
