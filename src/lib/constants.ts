export const GENDERS = ["Woman", "Man", "Non-binary", "Other"] as const;

export const LOOKING_FOR = [
  "Women",
  "Men",
  "Everyone",
] as const;

export const INTERESTS = [
  "Travel",
  "Music",
  "Cooking",
  "Fitness",
  "Art",
  "Photography",
  "Movies",
  "Reading",
  "Gaming",
  "Dancing",
  "Hiking",
  "Yoga",
  "Coffee",
  "Wine",
  "Sports",
  "Fashion",
  "Technology",
  "Volunteering",
  "Pets",
  "Beach",
  "Mountains",
  "Foodie",
  "Nightlife",
  "Meditation",
] as const;

export const LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Portuguese",
  "Italian",
  "Japanese",
  "Korean",
  "Chinese",
  "Arabic",
  "Hindi",
  "Russian",
  "Dutch",
  "Swedish",
  "Turkish",
  "Polish",
  "Thai",
  "Vietnamese",
  "Indonesian",
  "Swahili",
] as const;

export { COUNTRIES, COUNTRY_NAMES, findCountry } from "./countries";
export type { Country } from "./countries";
