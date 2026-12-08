import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BookOpen, ChevronRight, Copy, Map, Plus, RotateCcw, Trash2, List } from "lucide-react";
import { MapCanvas } from "@/components/map-canvas";
import {
  DAYS,
  DEFAULT_PLACES,
  dayCodes,
  formatGrid,
  loadPlaces,
  newId,
  placesOnDay,
  savePlaces,
  startOfWeek,
  todayKey,
  type DayKey,
  type Place,
} from "@/lib/places";

type Book = "red" | "black" | "blue" | "yellow" | "white" | null;

const WORKERS = [
  ["Marcus Vance", "Bartender at Gale Street Inn"],
  ["Sarah Jenkins", "Manager at Timothy O'Toole's"],
  ["Alex Rivera", "Barback at Scofflaw"],
  ["Chloe Bennett", "Server at Big City Tap"],
];

const BLACK_STAFF = [
  ["Alex Rivera", "Bartender at Scofflaw"],
  ["Chloe Bennett", "Server at Big City Tap"],
  ["Liam O'Connor", "Bartender at Moretti's"],
];

const BLUE_GROUPS = [
  ["Chicago Hospitality Group", "Heading to Gale Street Inn at 11 PM"],
  ["Distrib Co. sales crew", "Heading to Timothy O'Toole's at 9 PM"],
  ["River North bartenders", "Heading to Scofflaw at 10 PM"],
];

const BOOKS: { id: Exclude<Book, null>; label: string; tone: string }[] = [
  { id: "red", label: "Red Book", tone: "bg-oxblood text-paper" },
  { id: "black", label: "Black Book", tone: "bg-night text-paper" },
  { id: "blue", label: "Blue Book", tone: "bg-navy text-paper" },
  { id: "yellow", label: "Yellow Book", tone: "bg-gold text-ink" },
  { id: "white", label: "White Book", tone: "bg-paper text-ink" },
];

export function IndustryApp() {
  const [places, setPlaces] = useState<Place[]>(DEFAULT_PLACES);
  const [selectedDay, setSelectedDay] = useState<DayKey>("Monday");
  const [today, setToday] = useState<DayKey>("Monday");
  const [tab, setTab] = useState<"map" | "list">("map");
  const [book, setBook] = useState<Book>(null);
  const [detail, setDetail] = useState<Place | null>(null);
  const [plotting, setPlotting] = useState(false);
  const [monthOpen, setMonthOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [hover, setHover] = useState<Place | null>(null);

  useEffect(() => {
    setPlaces(loadPlaces());
    const date = new Date();
    setNow(date);
    const day = todayKey(date);
    setToday(day);
    setSelectedDay(day);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(""), 1800);
    return () => window.clearTimeout(id);
  }, [notice]);

  const persist = (next: Place[]) => {
    setPlaces(next);
    savePlaces(next);
  };

  const week = useMemo(() => {
    const base = startOfWeek(now ?? new Date(2026, 11, 7));
    return DAYS.map((day, index) => {
      const date = new Date(base);
      date.setDate(base.getDate() + index);
      return { day, date };
    });
  }, [now]);

  const night = useMemo(() => placesOnDay(places, selectedDay), [places, selectedDay]);
  const blurb = hover ? [hover] : night;

  const monthLabel = (now ?? new Date(2026, 11, 7)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <main className="flex h-dvh flex-col bg-night text-ink">
      <header className="flex items-center justify-between gap-3 border-b border-ink-soft/40 bg-ink px-4 py-3 text-paper">
        <div>
          <p className="font-display text-lg leading-none">
            {tab === "map" ? "Chicago Bar Map" : "Bars and restaurants"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPlotting(true)}
          className="inline-flex min-h-11 items-center gap-1 rounded-full bg-oxblood px-3 text-sm font-semibold text-paper"
        >
          <Plus className="size-4" aria-hidden />
          Add
        </button>
      </header>

      {tab === "map" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <WeekBar
            week={week}
            places={places}
            selectedDay={selectedDay}
            today={today}
            monthLabel={monthLabel}
            onSelect={setSelectedDay}
            onMonth={() => setMonthOpen(true)}
          />
          <div className="relative min-h-0 flex-1 bg-parchment">
            <MapCanvas
              places={places}
              selectedDay={selectedDay}
              today={today}
              onPlace={setDetail}
              onHover={setHover}
            />
            {blurb.length > 0 ? (
              <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-ink/90 px-3 py-2 text-paper shadow">
                {blurb.map((place) => (
                  <p key={place.id} className="text-sm font-semibold leading-tight">
                    {place.acronym} {place.name}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
          <div className="flex justify-end gap-2 border-t border-ink-soft/20 bg-parchment px-3 py-2">
            {BOOKS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                title={item.label}
                onClick={() => setBook(item.id)}
                className={`grid size-11 place-items-center rounded-full shadow-sm ring-1 ring-ink/20 ${item.tone}`}
              >
                <BookOpen className="size-5" aria-hidden />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <Directory
          places={places}
          onOpen={setDetail}
          onDelete={(id) => persist(places.filter((place) => place.id !== id))}
          onReset={() => {
            persist(DEFAULT_PLACES);
            setNotice("Reset");
          }}
          onCopy={async () => {
            const payload = places.map(({ name, acronym, industryHours, specialty, menu, ns, ew }) => ({
              name,
              acronym,
              industryHours,
              specialty,
              menu,
              ns,
              ew,
            }));
            await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
            setNotice("Copied");
          }}
        />
      )}

      <nav className="grid grid-cols-2 border-t border-ink-soft/30 bg-ink text-paper">
        <NavButton active={tab === "map"} onClick={() => setTab("map")} label="Map" icon={<Map className="size-4" />} />
        <NavButton active={tab === "list"} onClick={() => setTab("list")} label="List" icon={<List className="size-4" />} />
      </nav>

      {notice ? (
        <p className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm text-paper">
          {notice}
        </p>
      ) : null}

      {book ? (
        <Sheet title={bookTitle(book)} onClose={() => setBook(null)}>
          <BookBody
            book={book}
            places={places}
            onPlace={(place) => {
              setBook(null);
              setDetail(place);
            }}
          />
        </Sheet>
      ) : null}

      {detail ? (
        <Sheet title={detail.name} onClose={() => setDetail(null)}>
          <p className="text-sm font-semibold text-oxblood">[{detail.acronym}]</p>
          <p className="mt-1 text-sm text-ink-soft">{formatGrid(detail.ns, detail.ew)}</p>
          {detail.specialty ? (
            <>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-soft">Specialty</p>
              <p className="font-display text-xl">{detail.specialty}</p>
            </>
          ) : null}
          {detail.menu ? (
            <>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-soft">Menu</p>
              <p>{detail.menu}</p>
            </>
          ) : null}
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-soft">Hours</p>
          <p className="font-display text-xl text-oxblood">{detail.industryHours}</p>
        </Sheet>
      ) : null}

      {plotting ? (
        <PlotDialog
          onClose={() => setPlotting(false)}
          onAdd={(place) => {
            persist([place, ...places]);
            setPlotting(false);
            setNotice("Added");
          }}
        />
      ) : null}

      {monthOpen ? (
        <Sheet title={`${monthLabel} calendar`} onClose={() => setMonthOpen(false)}>
          <MonthGrid
            anchor={now ?? new Date(2026, 11, 7)}
            places={places}
            selectedDay={selectedDay}
            onPick={(day) => {
              setSelectedDay(day);
              setMonthOpen(false);
            }}
          />
        </Sheet>
      ) : null}
    </main>
  );
}

function bookTitle(book: Exclude<Book, null>) {
  if (book === "red") return "The Red Book";
  if (book === "black") return "The Black Book";
  if (book === "blue") return "The Blue Book";
  if (book === "yellow") return "The Yellow Book";
  return "The White Book";
}

function WeekBar({
  week,
  places,
  selectedDay,
  today,
  monthLabel,
  onSelect,
  onMonth,
}: {
  week: { day: DayKey; date: Date }[];
  places: Place[];
  selectedDay: DayKey;
  today: DayKey;
  monthLabel: string;
  onSelect: (day: DayKey) => void;
  onMonth: () => void;
}) {
  return (
    <section className="border-b border-ink-soft/20 bg-parchment px-3 py-2">
      <div className="mb-2 flex items-center justify-between">
        <p className="font-display text-sm">{monthLabel}</p>
        <button type="button" onClick={onMonth} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-oxblood">
          Month
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {week.map(({ day, date }) => {
          const selected = day === selectedDay;
          return (
            <button
              key={day}
              type="button"
              onClick={() => onSelect(day)}
              className={`min-h-11 rounded-lg px-1 py-1 text-center ${
                selected ? "bg-oxblood text-paper" : "bg-paper text-ink"
              }`}
            >
              <span className="block text-[11px] font-semibold uppercase tracking-wide">
                {day.slice(0, 3)}
              </span>
              <span className="block text-sm font-semibold">{date.getDate()}</span>
              <span className="block min-h-3 text-[9px] font-bold leading-tight">{dayCodes(places, day)}</span>
              {day === today ? <span className="block text-[10px]">today</span> : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function NavButton({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-semibold ${
        active ? "text-gold" : "text-parchment"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function Directory({
  places,
  onOpen,
  onDelete,
  onReset,
  onCopy,
}: {
  places: Place[];
  onOpen: (place: Place) => void;
  onDelete: (id: string) => void;
  onReset: () => void;
  onCopy: () => void;
}) {
  return (
    <section className="min-h-0 flex-1 overflow-auto bg-parchment px-4 py-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-xl">Bars and restaurants ({places.length})</h2>
        <div className="flex gap-2">
          <button type="button" onClick={onCopy} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-ink-soft px-3 text-sm font-semibold">
            <Copy className="size-4" aria-hidden />
            Copy
          </button>
          <button type="button" onClick={onReset} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-ink-soft px-3 text-sm font-semibold">
            <RotateCcw className="size-4" aria-hidden />
            Reset
          </button>
        </div>
      </div>
      <ul className="space-y-2">
        {places.map((place) => (
          <li key={place.id} className="flex items-stretch gap-2 rounded-card bg-paper p-3 shadow-sm">
            <button type="button" onClick={() => onOpen(place)} className="min-w-0 flex-1 text-left">
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-display text-lg">{place.name}</span>
                <span className="text-sm font-bold text-oxblood">[{place.acronym}]</span>
              </span>
              <span className="mt-1 block text-sm text-ink-soft">{place.industryHours}</span>
              <span className="block text-xs text-ink-soft">{formatGrid(place.ns, place.ew)}</span>
            </button>
            <button
              type="button"
              aria-label={`Remove ${place.name}`}
              onClick={() => onDelete(place.id)}
              className="grid size-11 place-items-center self-center rounded-full text-oxblood"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-night/50 sm:items-center" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[86dvh] w-full max-w-lg flex-col rounded-t-2xl bg-paper p-4 shadow-xl sm:rounded-2xl"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="font-display text-2xl">{title}</h2>
          <button type="button" onClick={onClose} className="min-h-11 rounded-full px-3 text-sm font-semibold text-oxblood">
            Close
          </button>
        </div>
        <div className="min-h-0 overflow-auto">{children}</div>
      </div>
    </div>
  );
}

function BookBody({
  book,
  places,
  onPlace,
}: {
  book: Exclude<Book, null>;
  places: Place[];
  onPlace: (place: Place) => void;
}) {
  if (book === "red") return <RedBook places={places} onPlace={onPlace} />;
  if (book === "black") return <PairList rows={BLACK_STAFF} />;
  if (book === "blue") return <PairList rows={BLUE_GROUPS} />;
  if (book === "yellow") return <Rolodex places={places} />;
  return <Rolodex places={places} />;
}

function RedBook({ places, onPlace }: { places: Place[]; onPlace: (place: Place) => void }) {
  const [tab, setTab] = useState<"venues" | "workers">("venues");
  return (
    <div>
      <div className="mb-3 grid grid-cols-2 rounded-full bg-parchment p-1">
        <button type="button" onClick={() => setTab("venues")} className={`min-h-11 rounded-full text-sm font-semibold ${tab === "venues" ? "bg-oxblood text-paper" : ""}`}>
          Bars ({places.length})
        </button>
        <button type="button" onClick={() => setTab("workers")} className={`min-h-11 rounded-full text-sm font-semibold ${tab === "workers" ? "bg-oxblood text-paper" : ""}`}>
          Workers ({WORKERS.length})
        </button>
      </div>
      {tab === "venues" ? (
        <ul className="space-y-2">
          {places.map((place) => (
            <li key={place.id}>
              <button type="button" onClick={() => onPlace(place)} className="w-full rounded-card bg-parchment p-3 text-left">
                <span className="flex justify-between font-semibold">
                  {place.name}
                  <span className="text-oxblood">[{place.acronym}]</span>
                </span>
                <span className="mt-1 block text-sm text-ink-soft">{place.industryHours}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <PairList rows={WORKERS} />
      )}
    </div>
  );
}

function PairList({ rows }: { rows: string[][] }) {
  return (
    <ul className="space-y-2">
      {rows.map(([name, detail]) => (
        <li key={name} className="rounded-card bg-parchment p-3">
          <p className="font-semibold">{name}</p>
          <p className="text-sm text-ink-soft">{detail}</p>
        </li>
      ))}
    </ul>
  );
}

function Rolodex({ places }: { places: Place[] }) {
  const [query, setQuery] = useState("");
  const filtered = places.filter((place) => place.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div>
      <label className="mb-3 block text-sm font-semibold">
        Search
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mt-1 w-full rounded-lg border border-ink-soft/40 bg-paper px-3 py-2"
        />
      </label>
      <ul className="space-y-2">
        {filtered.map((place) => (
          <li key={place.id} className="rounded-card bg-parchment p-3">
            <p className="font-semibold">{place.name}</p>
            <p className="text-sm text-ink-soft">{formatGrid(place.ns, place.ew)}</p>
          </li>
        ))}
        {filtered.length === 0 ? <li className="text-sm text-ink-soft">None</li> : null}
      </ul>
    </div>
  );
}

function PlotDialog({ onClose, onAdd }: { onClose: () => void; onAdd: (place: Place) => void }) {
  const [name, setName] = useState("");
  const [acronym, setAcronym] = useState("");
  const [hours, setHours] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [menu, setMenu] = useState("");
  const [ns, setNs] = useState("");
  const [ew, setEw] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    const north = Number(ns);
    const east = Number(ew);
    if (!name.trim() || !hours.trim() || !Number.isFinite(north) || !Number.isFinite(east)) {
      setError("Required");
      return;
    }
    onAdd({
      id: newId(),
      name: name.trim(),
      acronym: (acronym.trim() || name.trim().slice(0, 3)).toUpperCase(),
      industryHours: hours.trim(),
      specialty: specialty.trim(),
      menu: menu.trim(),
      ns: north,
      ew: east,
    });
  };

  return (
    <Sheet title="Add a bar or restaurant" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field label="Name of bar or restaurant" value={name} onChange={setName} />
        <Field label="Short name" value={acronym} onChange={setAcronym} placeholder="GSI" />
        <Field label="Hours" value={hours} onChange={setHours} placeholder="Fridays 10:00 PM – Close" />
        <Field label="Specialty" value={specialty} onChange={setSpecialty} />
        <Field label="Menu" value={menu} onChange={setMenu} />
        <Field label="North or south" value={ns} onChange={setNs} placeholder="4914" />
        <Field label="East or west" value={ew} onChange={setEw} placeholder="-5400" />
        {error ? <p className="text-sm text-oxblood">{error}</p> : null}
        <button type="submit" className="min-h-11 w-full rounded-full bg-oxblood font-semibold text-paper">
          Add to the map
        </button>
      </form>
    </Sheet>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-lg border border-ink-soft/40 bg-paper px-3 py-2 font-normal"
      />
    </label>
  );
}

function MonthGrid({
  anchor,
  places,
  selectedDay,
  onPick,
}: {
  anchor: Date;
  places: Place[];
  selectedDay: DayKey;
  onPick: (day: DayKey) => void;
}) {
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const first = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const cells: Array<number | null> = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  return (
    <div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-ink-soft">
        {DAYS.map((day) => (
          <span key={day}>{day.slice(0, 1)}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((dayNumber, index) => {
          if (!dayNumber) return <span key={`e-${index}`} />;
          const date = new Date(year, month, dayNumber);
          const key = DAYS[date.getDay()] ?? "Monday";
          const codes = dayCodes(places, key);
          const hot = codes.length > 0;
          const selected = key === selectedDay;
          return (
            <button
              key={dayNumber}
              type="button"
              onClick={() => onPick(key)}
              className={`min-h-14 rounded-lg px-0.5 py-1 text-sm font-semibold ${
                selected ? "bg-oxblood text-paper" : hot ? "bg-gold/30 text-ink" : "bg-parchment text-ink"
              }`}
            >
              <span className="block">{dayNumber}</span>
              <span className="block text-[9px] font-bold leading-tight">{codes}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
