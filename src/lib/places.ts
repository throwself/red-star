export type Place = {
  id: string;
  name: string;
  ns: number;
  ew: number;
  acronym: string;
  industryHours: string;
  specialty?: string;
  menu?: string;
};

export type DayKey =
  | "Sunday"
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday";

export const DAYS: DayKey[] = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const SHORT: Record<DayKey, string> = {
  Sunday: "Sun",
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
};

export const DEFAULT_PLACES: Place[] = [
  {
    id: "gsi",
    name: "Gale Street Inn",
    ns: 4914,
    ew: -5400,
    acronym: "GSI",
    industryHours: "Mondays 11:00 PM – 1:00 AM",
    specialty: "Ribs",
    menu: "Half slab, full slab",
  },
  {
    id: "tot",
    name: "Timothy O'Toole's",
    ns: 622,
    ew: 250,
    acronym: "TOT",
    industryHours: "Sundays & Mondays 9:00 PM – Close",
    specialty: "Irish bar",
    menu: "Pint, burger",
  },
  {
    id: "mep",
    name: "Moretti's (Edison Park)",
    ns: 6727,
    ew: -7400,
    acronym: "MEP",
    industryHours: "Tuesdays 8:00 PM – Close",
    specialty: "Italian",
    menu: "Pasta, pizza",
  },
  {
    id: "sco",
    name: "Scofflaw",
    ns: 2000,
    ew: -3200,
    acronym: "SCO",
    industryHours: "Wednesdays 10:00 PM – Close",
    specialty: "Cocktails",
    menu: "Whiskey, rye",
  },
  {
    id: "bct",
    name: "Big City Tap",
    ns: 3200,
    ew: -1010,
    acronym: "BCT",
    industryHours: "Thursdays 9:00 PM – Close",
    specialty: "Tap beer",
    menu: "Draft, shot",
  },
];

const STORAGE_KEY = "chicago-industry-places-v1";

export function loadPlaces(): Place[] {
  if (typeof window === "undefined") return DEFAULT_PLACES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PLACES;
    const parsed = JSON.parse(raw) as Place[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_PLACES;
    return parsed
      .filter(
        (p) =>
          p &&
          typeof p.id === "string" &&
          typeof p.name === "string" &&
          typeof p.ns === "number" &&
          typeof p.ew === "number",
      )
      .map(withSeed);
  } catch {
    return DEFAULT_PLACES;
  }
}

export function savePlaces(places: Place[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(places));
}

export function placesOnDay(places: Place[], day: DayKey): Place[] {
  return places.filter((place) => matchesDay(place.industryHours, day));
}

export function dayCodes(places: Place[], day: DayKey): string {
  return placesOnDay(places, day)
    .map((place) => place.acronym)
    .filter(Boolean)
    .join(" ");
}

function withSeed(place: Place): Place {
  const seed = DEFAULT_PLACES.find((item) => item.id === place.id);
  if (!seed) return place;
  return {
    ...seed,
    ...place,
    specialty: place.specialty || seed.specialty,
    menu: place.menu || seed.menu,
    acronym: place.acronym || seed.acronym,
    industryHours: place.industryHours || seed.industryHours,
  };
}

export function matchesDay(industryHours: string, day: DayKey): boolean {
  const short = SHORT[day];
  return (
    industryHours.toLowerCase().includes(day.toLowerCase()) ||
    industryHours.toLowerCase().includes(short.toLowerCase())
  );
}

export function todayKey(date = new Date()): DayKey {
  return DAYS[date.getDay()] ?? "Monday";
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

export function formatGrid(ns: number, ew: number): string {
  const nsLabel = ns >= 0 ? `${ns} N` : `${Math.abs(ns)} S`;
  const ewLabel = ew >= 0 ? `${ew} E` : `${Math.abs(ew)} W`;
  return `${nsLabel} · ${ewLabel}`;
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}
