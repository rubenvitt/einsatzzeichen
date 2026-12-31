import {
  Component,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { Einsatzzeichen } from '@einsatzzeichen/react';
import {
  PERSONNEL_COUNT_LABELS,
  PERSONNEL_MAX,
  draw,
  fromExact,
  parse,
  personnelRun,
  personnelSum,
  personnelSumMismatch,
  renderSvg,
  type Choice,
  type Drawn,
  type Omission,
} from '@einsatzzeichen/core';
import { SpecParseError } from '@einsatzzeichen/core/exact';
import { ORGANIZATION_COLORS, pictogramDrawing } from '@einsatzzeichen/core/blocks';
import {
  PALETTE,
  type BodySign,
  type ColorToken,
  type Drawing,
  type FreestandingKind,
  type FreestandingSpec,
  type PictogramId,
  type Sign,
  type SymbolKind,
} from '@einsatzzeichen/schema';
import { exactCodeSampleFor, signCodeSamplesFor, type CodeSamples } from '../../lib/code-samples.js';
import { matchesLine, searchCatalog } from '../../lib/builder-catalog.js';
import {
  FREESTANDING_FIELDS,
  defaultFreestandingSpec,
  probeFreestanding,
  reduceFreestanding,
} from '../../lib/builder-freestanding.js';
import {
  DEFAULT_SIGN,
  FIDELITY_HINTS,
  FIDELITY_LABELS,
  KIND_FAMILIES,
  OPEN_TEXT_ZONES,
  TEXT_ZONES,
  changeKind,
  choiceSearchable,
  choicesMatch,
  decodeSign,
  encodeSign,
  familyOf,
  groupChoices,
  isBodySign,
  kindLabel,
  omissionLine,
  omittedKeys,
  personnelInput,
  probeSign,
  probeTasks,
  renditionCount,
  renditionPreview,
  renditionRows,
  searchChoices,
  searchTasks,
  sectionVisible,
  setCenterSize,
  setPersonnelCount,
  setPersonnelSingleSeparator,
  setPersonnelTotal,
  setPersonnelTotalOnly,
  setRendition,
  setSingle,
  setText,
  setTopLeftLines,
  splitChoices,
  textOf,
  toggleList,
  valueLabel,
  type ProbedField,
  type SignProbe,
} from '../../lib/builder-sign.js';
import {
  ALL_STEPS_STORAGE_KEY,
  builderSteps,
  currentStep,
  STEP_LABELS,
  type StepId,
} from '../../lib/builder-steps.js';
import {
  addSaved,
  exportSaved,
  importLine,
  importSaved,
  MY_SIGNS_STORAGE_KEY,
  readSaved,
  removeSaved,
  renameSaved,
  restoreSaved,
  storageAvailable,
  uniqueFileBases,
  updateSaved,
  writeSaved,
  type SavedSign,
} from '../../lib/my-signs.js';
import { useSnapshot, type SnapshotSelect } from '../../lib/snapshot-island.js';
import type { BuilderTemplates, SymbolSummary, TemplateSummary } from '../../lib/snapshot.js';
import StatusPair from '../StatusPair.js';

/**
 * Der Baukasten (Route `/builder/`) auf der **Beschreibung** (ESZ-150). Er setzt eine `Sign`
 * zusammen, zeichnet sie mit `draw()` aus `core` und zeigt den Bauplan nur im Expertenteil.
 *
 * Aufbau von der Absicht zum Zeichen (Konzept ESZ-148, Abschnitt 4):
 *
 * 1. **Suche zuerst.** Treffer aus Rezepten, typischen Einsatzmitteln und freistehenden Zeichen;
 *    ein Treffer lädt die Beschreibung (`fromExact`), nicht den Bauplan.
 * 2. **Was ist es?** Die Familien aus `KIND_FAMILIES` statt 29 Arten und eines Modus-Schalters;
 *    innerhalb der Familie die Arten.
 * 3. **Nur passende Abschnitte.** Ein Abschnitt erscheint, wenn wenigstens ein Wert zur übrigen
 *    Beschreibung passt (`choices()`) oder einer gesetzt ist. Werte, die hier nicht passen, stehen
 *    eingeklappt mit Grund unter der Liste, statt jeden gesperrt in die Auswahl zu stellen.
 * 4. **Vorschau mit Status.** `draw()` zeichnet immer; `fidelity` sagt vermessen, abgeleitet oder
 *    vereinfacht, und was fehlt, steht mit Grund darunter.
 * 5. **Experte.** Die Beschreibung als JSON zum Bearbeiten (nimmt auch einen Bauplan an) und der
 *    aufgelöste Bauplan. Hier bleibt jede Möglichkeit des alten Baukastens erreichbar.
 * 6. **Schritt für Schritt** (ESZ-170). Die Abschnitte stehen als Schritte in einer Leiste (Art,
 *    Organisation, Aufgabe, Größe und Form, Zustand, Beschriftung, Fertig); gezeigt wird einer,
 *    gerendert werden alle, damit Suchfelder ihren Stand behalten. „Alles auf einer Seite“ zeigt
 *    sie untereinander wie bisher und gilt im Browser weiter.
 * 7. **Vorlagen** (ESZ-171). Über der Schrittleiste eine Schnellwahl häufiger Zeichen und alle
 *    Vorlagen des Katalogs nach Fachrichtung. Welche das sind, steht zur Bauzeit im Snapshot
 *    (`lib/builder-templates.ts`); eine Vorlage lädt ihr Zeichen wie ein Treffer der Suche.
 * 8. **Meine Zeichen** (ESZ-175). „Speichern“ legt das Zeichen im `localStorage` ab, in der Form
 *    des Links (`lib/my-signs.ts`). Die Reihe „Meine Zeichen“ steht vor der Schnellwahl; darunter
 *    Verwalten, Sichern als Datei, Laden aus Datei und alle auf einmal als ZIP.
 *
 * Gespeichert wird im Link die Absicht (`{"v":2,"sign":…}`); alte Links mit Bauplan
 * (`{"v":1,…}` und rohe Specs) liest `decodeSign` weiter.
 *
 * Der Katalog kommt zur Laufzeit (LFH-500): aus `lib/snapshot.js` stehen hier nur Typen, ein
 * Wertimport zöge 1,3 MB JSON ins Bündel.
 */

/** Was der Baukasten aus dem Snapshot braucht. */
interface BuilderData {
  symbols: SymbolSummary[];
  templates: BuilderTemplates;
}

/** Auf Modulebene: eine je Render neue Auswahl löste in `useSnapshot` einen neuen Abruf aus. */
const selectBuilderData: SnapshotSelect<BuilderData> = (snapshot) => ({
  symbols: snapshot.symbols,
  templates: snapshot.templates,
});

const SPEC_PARAM = 'spec';
/** Entprellung des URL-Schreibens; Safari wirft bei zu vielen `replaceState` in kurzer Zeit. */
const URL_WRITE_DELAY_MS = 250;
const CLEAN_PATH = '/builder/';
/** PNG-Größen zur Wahl (ESZ-173); die erste ist die Vorgabe. */
const PNG_SIZES = [512, 1024, 2048] as const;
type PngSize = (typeof PNG_SIZES)[number];
const CATALOG_MATCH_LIMIT = 12;
/** So viele Fachaufgaben stehen ohne „alle zeigen“ als Kachel da. */
const TASK_LIMIT = 24;

/* --- Ergebnis ---------------------------------------------------------------------------- */

type BuilderOutcome = { state: 'ok'; drawn: Drawn } | { state: 'crash'; error: Error };

/**
 * `draw` wirft nie wegen einer Regel oder einer Vermessungslücke. Was trotzdem fliegt, ist ein
 * Fehler im Programm; er bleibt sichtbar, statt eine leere Vorschau zu hinterlassen.
 */
function outcomeOf(sign: Sign): BuilderOutcome {
  try {
    return { state: 'ok', drawn: draw(sign) };
  } catch (error) {
    return { state: 'crash', error: error instanceof Error ? error : new Error(String(error)) };
  }
}

/* --- Miniaturen -------------------------------------------------------------------------- */

const kindPreviewCache = new Map<string, Drawing>();

/** Die nackte Art als Miniatur, einmal gezeichnet; freistehende Arten in ihrer Ausgangsauswahl. */
function kindPreview(kind: SymbolKind | FreestandingKind): Drawing {
  let drawing = kindPreviewCache.get(kind);
  if (drawing === undefined) {
    const freestanding = (FREESTANDING_FIELDS as Partial<Record<string, unknown>>)[kind] !== undefined;
    drawing = draw(freestanding ? defaultFreestandingSpec(kind as FreestandingKind) : { kind: kind as SymbolKind }).drawing;
    kindPreviewCache.set(kind, drawing);
  }
  return drawing;
}

const taskIconCache = new Map<string, Drawing | null>();

/** Das Piktogramm einer Fachaufgabe für die Kachel; `null`, wenn das Register keins führt. */
function taskIcon(task: string): Drawing | null {
  if (!taskIconCache.has(task)) {
    try {
      taskIconCache.set(task, pictogramDrawing(`capability.${task}` as PictogramId));
    } catch {
      taskIconCache.set(task, null);
    }
  }
  return taskIconCache.get(task) ?? null;
}

/** Farbe für den Farbfleck: Organisationsfarbe aus `core`, Farbe ohne Organisation aus der Palette. */
function swatchOf(field: 'organization' | 'color', id: string): string | undefined {
  if (field === 'color') return (PALETTE as Partial<Record<string, string>>)[id];
  const token = (ORGANIZATION_COLORS as Partial<Record<string, ColorToken>>)[id];
  return token === undefined ? undefined : PALETTE[token];
}

/* --- Auswahl über der aktuellen Beschreibung --------------------------------------------- */

/**
 * Die Probe läuft aufgeschoben (`useDeferredValue`) und kann für einen Render zur vorigen
 * Beschreibung gehören. Was gesetzt ist, kommt deshalb immer aus der aktuellen: ein gerade
 * gewählter Wert erscheint sofort gewählt, und der Befund der übrigen zieht einen Render später nach.
 */
function withSelection(entries: readonly Choice[] | undefined, current: readonly string[]): Choice[] {
  const known = new Set((entries ?? []).map((entry) => entry.value));
  const merged = (entries ?? []).map((entry) => ({ ...entry, selected: current.includes(entry.value) }));
  return merged.concat(
    current.filter((value) => !known.has(value)).map((value) => ({ value, label: value, selected: true, status: 'derived' as const })),
  );
}

function selectedOf(sign: BodySign, field: ProbedField | 'tasks'): string[] {
  const value = (sign as unknown as Record<string, unknown>)[field];
  if (Array.isArray(value)) return value as string[];
  return typeof value === 'string' ? [value] : [];
}

/* --- Bausteine --------------------------------------------------------------------------- */

/** Werte, die hier nicht passen: eingeklappt, mit Grund. */
function BlockedList({ entries }: { entries: readonly Choice[] }) {
  if (entries.length === 0) return null;
  return (
    <details className="ez-builder__blocked">
      <summary>
        {entries.length === 1
          ? 'Einer geht mit deiner Auswahl nicht'
          : `${entries.length} weitere gehen mit deiner Auswahl nicht`}
      </summary>
      <ul>
        {entries.map((entry) => (
          <li key={entry.value}>
            <strong>{entry.label}</strong> — {entry.why ?? 'Nicht zeichenbar.'}
          </li>
        ))}
      </ul>
    </details>
  );
}

interface ChoiceSearch {
  query: string;
  setQuery: (query: string) => void;
  /** Ob die Auswahl lang genug für ein Suchfeld ist. */
  searchable: boolean;
  /** Die Werte zur Suche, gesetzte immer dabei; ohne Suchfeld alle. */
  shown: readonly Choice[];
  /** Die Suche trifft keinen Wert, auch keinen gesetzten. */
  empty: boolean;
}

/**
 * Suche über einer langen Auswahl (ESZ-152), wie bei den Fachaufgaben: gefiltert werden die
 * passenden Werte und die eingeklappte Liste darunter gleichermaßen.
 */
function useChoiceSearch(entries: readonly Choice[]): ChoiceSearch {
  const [query, setQuery] = useState('');
  const searchable = choiceSearchable(entries);
  const shown = useMemo(() => (searchable ? searchChoices(entries, query) : entries), [searchable, entries, query]);
  const empty = searchable && !choicesMatch(entries, query);
  return { query, setQuery, searchable, shown, empty };
}

/**
 * Das Suchfeld zu `useChoiceSearch`; ohne lange Auswahl nichts. Die Beschriftung lässt eine
 * Quellenangabe in Klammern weg („Zustand (Kapitel 5.8)“ sucht als „Zustand suchen“). `quiet`
 * steht unter einer Knopfgruppe, die ihre Beschriftung schon trägt: dort nennt der Platzhalter das
 * Feld, und die Beschriftung bleibt für Screenreader.
 */
function ChoiceSearchField({ label, search, quiet = false }: { label: string; search: ChoiceSearch; quiet?: boolean }) {
  const id = useId();
  if (!search.searchable) return null;
  const name = `${label.replace(/\s*\(.*\)$/, '')} suchen`;
  return (
    <>
      <label className="ez-builder__field ez-builder__choice-search" htmlFor={id}>
        <span className={quiet ? 'ez-builder__field-label ez-builder__sr' : 'ez-builder__field-label'}>{name}</span>
        <input
          id={id}
          type="search"
          placeholder={quiet ? name : undefined}
          value={search.query}
          onChange={(event) => search.setQuery(event.target.value)}
        />
      </label>
      {/* Steht immer, damit ein Screenreader die Änderung ansagt und nicht einen neuen Knoten. */}
      <p className={search.empty ? 'ez-builder__field-hint' : 'ez-builder__field-hint ez-builder__sr'} role="status">
        {search.empty ? 'Nichts passt zu dieser Suche.' : null}
      </p>
    </>
  );
}

/** Kurze Marke an einem gesetzten Wert, den `draw` weglassen musste. */
function MissingMark({ show }: { show: boolean }) {
  return show ? <span className="ez-builder__missing">nicht im Bild</span> : null;
}

interface ChipsProps {
  label: string;
  entries: readonly Choice[];
  /** Mehrfachauswahl: ein Klick schaltet um. Sonst setzt ein Klick, ein zweiter nimmt zurück. */
  onPick: (value: string) => void;
  /** Eigene Taste „ohne“; fehlt sie, nimmt ein Klick auf den gesetzten Wert ihn zurück. */
  unset?: { label: string; onPick: () => void };
  missing: (value: string) => boolean;
  icon?: (value: string) => ReactNode;
  /** Abschnitte innerhalb der Gruppe (Zustandsgruppen, Kopfarten). */
  grouped?: boolean;
  variant?: 'chip' | 'segment';
}

/**
 * Eine Gruppe von Knöpfen über einer Auswahl aus `choices()`: oben was passt, darunter
 * eingeklappt, was hier nicht passt. Ein Knopf trägt `aria-pressed`; ein abgeleiteter Wert ist
 * wählbar und unterscheidet sich nur im Tooltip.
 */
function Chips({ label, entries, onPick, unset, missing, icon, grouped = false, variant = 'chip' }: ChipsProps) {
  const labelId = useId();
  const search = useChoiceSearch(entries);
  const { fitting, blocked } = splitChoices(search.shown);
  const anySelected = fitting.some((entry) => entry.selected);
  const button = (entry: Choice) => (
    <button
      key={entry.value}
      type="button"
      className={entry.selected ? `ez-builder__chip-option ez-builder__chip-option--on` : 'ez-builder__chip-option'}
      aria-pressed={entry.selected}
      title={entry.status === 'derived' ? 'Aus vermessenen Teilen abgeleitet' : undefined}
      onClick={() => onPick(entry.value)}
    >
      {icon?.(entry.value)}
      <span>{entry.label}</span>
      <MissingMark show={entry.selected && missing(entry.value)} />
    </button>
  );
  const rowClass = variant === 'segment' ? 'ez-builder__segments' : 'ez-builder__chip-row';
  return (
    <div className="ez-builder__chips-field">
      <span className="ez-builder__field-label" id={labelId}>
        {label}
      </span>
      <ChoiceSearchField label={label} search={search} quiet />
      {grouped ? (
        <div role="group" aria-labelledby={labelId} className="ez-builder__chip-groups">
          {unset === undefined ? null : (
            <div className={rowClass}>
              <button
                type="button"
                className={anySelected ? 'ez-builder__chip-option' : 'ez-builder__chip-option ez-builder__chip-option--on'}
                aria-pressed={!anySelected}
                onClick={unset.onPick}
              >
                {unset.label}
              </button>
            </div>
          )}
          {groupChoices(fitting).map(({ group, entries: inGroup }) => (
            <div key={group ?? '-'} className="ez-builder__chip-group">
              {group === undefined ? null : <span className="ez-builder__chip-group-label">{group}</span>}
              <div className={rowClass}>{inGroup.map(button)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div role="group" aria-labelledby={labelId} className={rowClass}>
          {unset === undefined ? null : (
            <button
              type="button"
              className={anySelected ? 'ez-builder__chip-option' : 'ez-builder__chip-option ez-builder__chip-option--on'}
              aria-pressed={!anySelected}
              onClick={unset.onPick}
            >
              {icon?.('')}
              <span>{unset.label}</span>
            </button>
          )}
          {fitting.map(button)}
        </div>
      )}
      <BlockedList entries={blocked} />
    </div>
  );
}

function Swatch({ color }: { color: string | undefined }) {
  return (
    <span
      className={color === undefined ? 'ez-builder__swatch ez-builder__swatch--none' : 'ez-builder__swatch'}
      style={color === undefined ? undefined : { background: color }}
      aria-hidden="true"
    />
  );
}

function Section({ title, children, summary }: { title: string; children: ReactNode; summary?: string }) {
  const headingId = useId();
  return (
    <section className="ez-builder__group" aria-labelledby={headingId}>
      <h2 className="ez-builder__group-title" id={headingId}>
        {title}
        {summary === undefined || summary === '' ? null : <span className="ez-builder__group-summary">{summary}</span>}
      </h2>
      {children}
    </section>
  );
}

function MiniDrawing({ drawing, size, prefix }: { drawing: Drawing | null; size: number; prefix: string }) {
  return (
    <span className="ez-canvas ez-canvas--light ez-builder__mini-canvas" style={{ width: size + 8, height: size + 8 }}>
      {drawing === null ? (
        <span className="ez-builder__tile-placeholder" aria-hidden="true" />
      ) : (
        <Einsatzzeichen drawing={drawing} size={size} idPrefix={prefix} />
      )}
    </span>
  );
}

/* --- Suche ------------------------------------------------------------------------------- */

/**
 * Wie viel Platz die Auswahl bekommt (ESZ-183): `start` zeigt alles, `closed` nur das Suchfeld,
 * sobald ein Zeichen in Arbeit ist, `open` ist von dort wieder aufgeklappt.
 */
type SearchMode = 'start' | 'open' | 'closed';

interface SearchProps {
  mode: SearchMode;
  onMode: (mode: SearchMode) => void;
  symbols: SymbolSummary[];
  templates: BuilderTemplates;
  query: string;
  onQuery: (query: string) => void;
  onLoad: (id: string) => void;
  onRandom: () => void;
  onReset: () => void;
  mine: MySigns;
  onOpenSaved: (entry: SavedSign) => void;
}

function SearchSection({ mode, onMode, symbols, templates, query, onQuery, onLoad, onRandom, onReset, mine, onOpenSaved }: SearchProps) {
  const matches = useMemo(() => searchCatalog(symbols, query, CATALOG_MATCH_LIMIT), [symbols, query]);
  const byId = useMemo(() => new Map(symbols.map((symbol) => [symbol.id, symbol])), [symbols]);
  const closed = mode === 'closed';
  return (
    <section
      className={`ez-builder__group ez-builder__search${closed ? ' ez-builder__search--closed' : ''}`}
      aria-labelledby="ez-builder-search-label"
    >
      <div className="ez-builder__search-bar">
        <label
          className={closed ? 'ez-builder__sr' : 'ez-builder__search-label'}
          id="ez-builder-search-label"
          htmlFor="ez-builder-search"
        >
          Was willst du zeichnen?
        </label>
        <input
          id="ez-builder-search"
          type="search"
          placeholder={closed ? 'Anderes Zeichen suchen' : 'z. B. RTW, Bergungsgruppe, Löschzug, E.1.1'}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
        {mode === 'start' ? null : (
          <button
            type="button"
            className="ez-builder__quiet ez-builder__search-toggle"
            aria-expanded={!closed}
            aria-controls="ez-builder-templates"
            onClick={() => onMode(closed ? 'open' : 'closed')}
          >
            <strong>{closed ? 'Vorlagen' : 'Einklappen'}</strong>
          </button>
        )}
        {closed ? (
          <button type="button" className="ez-builder__quiet ez-builder__search-reset" onClick={onReset}>
            <strong>Neu beginnen</strong>
          </button>
        ) : null}
      </div>
      {query.trim() === '' ? (
        <div className="ez-builder__search-body" id="ez-builder-templates" hidden={closed}>
          {mine.available === true && mine.list.length > 0 ? <MySignsRow list={mine.list} onOpen={onOpenSaved} /> : null}
          <div className="ez-builder__row ez-builder__row--quick">
            <div className="ez-builder__row-head">
              <p className="ez-builder__row-label">Häufig gebraucht</p>
              <button type="button" className="ez-builder__quiet" onClick={onRandom}>
                <strong>Beispiel laden</strong>
              </button>
              <button type="button" className="ez-builder__quiet" onClick={onReset}>
                <strong>Neu beginnen</strong>
              </button>
            </div>
            <TemplateRow
              label="Häufig gebraucht"
              templates={templates.quick}
              byId={byId}
              prefix="ez-quick"
              onLoad={onLoad}
            />
          </div>
          <div className="ez-builder__search-more">
            <TemplateBrowser templates={templates} byId={byId} onLoad={onLoad} />
            {mine.available === true ? <MySignsManager mine={mine} onOpen={onOpenSaved} /> : null}
          </div>
        </div>
      ) : (
        <>
          <ul className="ez-builder__matches">
            {matches.matches.map((symbol) => (
              <li key={symbol.id}>
                <button type="button" className="ez-builder__match" onClick={() => onLoad(symbol.id)}>
                  <MiniDrawing drawing={symbol.drawing} size={36} prefix={`ez-hit-${symbol.slug}`} />
                  <span className="ez-builder__match-title">{symbol.title}</span>
                  <span className="ez-id">{symbol.id}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="ez-builder__field-hint" role="status">
            {matchesLine(matches.total, matches.matches.length)}
          </p>
        </>
      )}
    </section>
  );
}

/* --- Vorlagen (ESZ-171) ----------------------------------------------------------------- */

interface TemplateRowProps {
  label: string;
  templates: TemplateSummary[];
  byId: ReadonlyMap<string, SymbolSummary>;
  prefix: string;
  onLoad: (id: string) => void;
}

/** Eine Reihe Kacheln: Zeichen, darunter die kurze Aufschrift; der volle Name steht im Tooltip. */
function TemplateRow({ label, templates, byId, prefix, onLoad }: TemplateRowProps) {
  return (
    <ul className="ez-builder__templates" aria-label={label}>
      {templates.map((template) => {
        const symbol = byId.get(template.symbolId);
        return (
          <li key={template.symbolId}>
            <button
              type="button"
              className="ez-builder__template"
              title={template.name === template.label ? undefined : template.name}
              onClick={() => onLoad(template.symbolId)}
            >
              <MiniDrawing
                drawing={symbol?.drawing ?? null}
                size={44}
                prefix={`${prefix}-${symbol?.slug ?? template.symbolId}`}
              />
              <span className="ez-builder__template-label">{template.label}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Alle Vorlagen nach Fachrichtung, eingeklappt. Die Kacheln entstehen erst beim Aufklappen: eine
 * Fachrichtung hat bis zu hundert Zeichen, und wer sucht, braucht keins davon.
 */
function TemplateBrowser({
  templates,
  byId,
  onLoad,
}: {
  templates: BuilderTemplates;
  byId: ReadonlyMap<string, SymbolSummary>;
  onLoad: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [groupId, setGroupId] = useState(templates.groups[0]?.id ?? '');
  const group = templates.groups.find((candidate) => candidate.id === groupId) ?? templates.groups[0];
  const total = templates.groups.reduce((sum, candidate) => sum + candidate.templates.length, 0);
  return (
    <details className="ez-builder__browser" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        Alle Vorlagen nach Fachrichtung <span className="ez-id">{total}</span>
      </summary>
      {open && group !== undefined ? (
        <div className="ez-builder__browser-body">
          <div className="ez-builder__chip-row" role="group" aria-label="Fachrichtung">
            {templates.groups.map((candidate) => {
              const on = candidate.id === group.id;
              return (
                <button
                  key={candidate.id}
                  type="button"
                  className={on ? 'ez-builder__chip-option ez-builder__chip-option--on' : 'ez-builder__chip-option'}
                  aria-pressed={on}
                  onClick={() => setGroupId(candidate.id)}
                >
                  <span>{candidate.title}</span>
                  <span className="ez-id">{candidate.templates.length}</span>
                </button>
              );
            })}
          </div>
          <TemplateRow
            label={group.title}
            templates={group.templates}
            byId={byId}
            prefix={`ez-tpl-${group.id}`}
            onLoad={onLoad}
          />
        </div>
      ) : null}
    </details>
  );
}

/* --- Meine Zeichen (ESZ-175) ------------------------------------------------------------- */

/** Wie viele gespeicherte Zeichen die Reihe über der Schnellwahl zeigt; der Rest steht unter „Verwalten“. */
const MY_SIGNS_ROW_LIMIT = 8;

/** PNG-Größe in der ZIP-Datei. */
const ZIP_PNG_SIZE = 1024;

const mySignDrawingCache = new Map<string, Drawing | null>();

/** Die Zeichnung eines gespeicherten Zeichens; `null`, wenn die Beschreibung nicht (mehr) zeichenbar ist. */
function drawingOfSpec(spec: string): Drawing | null {
  const cached = mySignDrawingCache.get(spec);
  if (cached !== undefined) return cached;
  let drawing: Drawing | null = null;
  try {
    const outcome = outcomeOf(decodeSign(spec));
    drawing = outcome.state === 'ok' ? outcome.drawn.drawing : null;
  } catch {
    drawing = null;
  }
  mySignDrawingCache.set(spec, drawing);
  return drawing;
}

function specReadable(spec: string): boolean {
  try {
    decodeSign(spec);
    return true;
  } catch {
    return false;
  }
}

function newSavedId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const STORAGE_REFUSED = 'Der Browser hat das Speichern abgelehnt. Der Speicher ist voll oder gesperrt.';

interface MySigns {
  /** `null` bis nach der Hydration: SSR und erster Render zeigen nichts davon. */
  available: boolean | null;
  list: SavedSign[];
  /** Schreibt die neue Liste; wirft mit verständlichem Satz, wenn der Browser ablehnt. */
  commit: (next: SavedSign[]) => void;
}

/** Die gespeicherten Zeichen, auch aus anderen Tabs nachgezogen (`storage`-Ereignis). */
function useMySigns(): MySigns {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [list, setList] = useState<SavedSign[]>([]);
  useEffect(() => {
    const ok = storageAvailable(() => window.localStorage);
    setAvailable(ok);
    if (!ok) return undefined;
    setList(readSaved(window.localStorage));
    const onStorage = (event: StorageEvent) => {
      if (event.key === MY_SIGNS_STORAGE_KEY || event.key === null) setList(readSaved(window.localStorage));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  function commit(next: SavedSign[]) {
    try {
      writeSaved(window.localStorage, next);
    } catch {
      throw new Error(STORAGE_REFUSED);
    }
    setList(next);
  }
  return { available, list, commit };
}

/** Die Reihe „Meine Zeichen“ über der Schnellwahl: Zeichen, darunter der Name. */
function MySignsRow({ list, onOpen }: { list: readonly SavedSign[]; onOpen: (entry: SavedSign) => void }) {
  return (
    <div className="ez-builder__row">
      <p className="ez-builder__row-label">Meine Zeichen</p>
      <ul className="ez-builder__templates ez-builder__my-row" aria-label="Meine Zeichen">
        {list.slice(0, MY_SIGNS_ROW_LIMIT).map((entry) => (
          <li key={entry.id}>
            <button type="button" className="ez-builder__template" onClick={() => onOpen(entry)}>
              <MiniDrawing drawing={drawingOfSpec(entry.spec)} size={44} prefix={`ez-my-${entry.id}`} />
              <span className="ez-builder__template-label">{entry.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ein Name, der erst beim Verlassen des Feldes oder mit Enter gespeichert wird. */
function NameField({ entry, onRename }: { entry: SavedSign; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState(entry.name);
  useEffect(() => setDraft(entry.name), [entry.name]);
  const commit = () => {
    if (draft !== entry.name) onRename(draft);
  };
  return (
    <input
      type="text"
      className="ez-builder__my-name"
      aria-label="Name"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commit();
        }
      }}
    />
  );
}

interface ManagerNote {
  tone: 'ok' | 'error';
  text: string;
  undo?: () => void;
}

const SAVED_DATE = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

function savedDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : SAVED_DATE.format(date);
}

/**
 * „Meine Zeichen verwalten“: umbenennen, öffnen, löschen (mit Rückgängig), als Datei sichern, aus
 * Datei laden und alle als ZIP. Eingeklappt; die Liste entsteht erst beim Aufklappen.
 */
function MySignsManager({ mine, onOpen }: { mine: MySigns; onOpen: (entry: SavedSign) => void }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<ManagerNote | null>(null);
  const [zipping, setZipping] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { list, commit } = mine;

  const fail = (error: unknown) => setNote({ tone: 'error', text: error instanceof Error ? error.message : String(error) });
  const attempt = (work: () => void) => {
    try {
      work();
    } catch (error) {
      fail(error);
    }
  };

  function remove(entry: SavedSign) {
    const index = list.findIndex((item) => item.id === entry.id);
    attempt(() => {
      commit(removeSaved(list, entry.id));
      setNote({
        tone: 'ok',
        text: `„${entry.name}“ gelöscht.`,
        undo: () =>
          attempt(() => {
            commit(restoreSaved(readSaved(window.localStorage), entry, index));
            setNote({ tone: 'ok', text: `„${entry.name}“ ist wieder da.` });
          }),
      });
    });
  }

  function backup() {
    attempt(() => {
      downloadBlob(new Blob([exportSaved(list)], { type: 'application/json' }), 'meine-zeichen.json');
      setNote({ tone: 'ok', text: 'meine-zeichen.json gespeichert.' });
    });
  }

  function restore(file: File) {
    file.text().then((text) => {
      attempt(() => {
        const result = importSaved(readSaved(window.localStorage), text, {
          valid: specReadable,
          newId: newSavedId,
          now: new Date().toISOString(),
        });
        if (result.added > 0) commit(result.list);
        setNote({ tone: result.added > 0 ? 'ok' : 'error', text: importLine(result) });
      });
    }, fail);
  }

  async function zipAll() {
    setZipping(true);
    setNote(null);
    try {
      const { zipSync, strToU8 } = await import('fflate');
      const drawable = list
        .map((entry) => ({ entry, drawing: drawingOfSpec(entry.spec) }))
        .filter((item): item is { entry: SavedSign; drawing: Drawing } => item.drawing !== null);
      const bases = uniqueFileBases(drawable.map((item) => item.entry.name));
      const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = {};
      for (const [index, { drawing }] of drawable.entries()) {
        const base = bases[index] ?? `zeichen-${index + 1}`;
        files[`${base}.svg`] = strToU8(renderSvg(drawing, { idPrefix: `ez-zip-${index}` }));
        const png = await rasterize(drawing, ZIP_PNG_SIZE, false, `ez-zip-png-${index}`);
        // PNG ist schon gepackt; noch einmal packen kostet Zeit und spart nichts.
        files[`${base}.png`] = [new Uint8Array(await png.arrayBuffer()), { level: 0 }];
      }
      downloadBlob(new Blob([zipSync(files, { level: 6 }) as Uint8Array<ArrayBuffer>], { type: 'application/zip' }), 'meine-zeichen.zip');
      const skipped = list.length - drawable.length;
      setNote({
        tone: 'ok',
        text: `meine-zeichen.zip gespeichert: ${drawable.length} Zeichen als SVG und PNG (${ZIP_PNG_SIZE} px)${
          skipped > 0 ? `, ${skipped} nicht zeichenbar` : ''
        }.`,
      });
    } catch (error) {
      fail(error);
    } finally {
      setZipping(false);
    }
  }

  return (
    <details className="ez-builder__browser ez-builder__my" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        Meine Zeichen verwalten <span className="ez-id">{list.length}</span>
      </summary>
      {open ? (
        <div className="ez-builder__browser-body">
          {list.length === 0 ? (
            <p className="ez-builder__field-hint">Noch keins gespeichert. Mit „Speichern“ unter der Vorschau landet ein Zeichen hier.</p>
          ) : (
            <ul className="ez-builder__my-list">
              {list.map((entry) => (
                <li key={entry.id} className="ez-builder__my-item">
                  <MiniDrawing drawing={drawingOfSpec(entry.spec)} size={36} prefix={`ez-my-list-${entry.id}`} />
                  <NameField entry={entry} onRename={(name) => attempt(() => commit(renameSaved(list, entry.id, name)))} />
                  <span className="ez-id ez-builder__my-date">{savedDate(entry.savedAt)}</span>
                  <span className="ez-builder__my-actions">
                    <button type="button" className="ez-action" onClick={() => onOpen(entry)}>
                      <strong>Öffnen</strong>
                    </button>
                    <button type="button" className="ez-action" onClick={() => remove(entry)}>
                      <strong>Löschen</strong>
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="ez-builder__group-actions">
            <button type="button" className="ez-action" disabled={list.length === 0 || zipping} onClick={() => void zipAll()}>
              <strong>{zipping ? 'ZIP wird gepackt …' : 'Alle als ZIP herunterladen'}</strong>
            </button>
            <button type="button" className="ez-action" disabled={list.length === 0} onClick={backup}>
              <strong>Als Datei sichern</strong>
            </button>
            <button type="button" className="ez-action" onClick={() => fileRef.current?.click()}>
              <strong>Aus Datei laden</strong>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file !== undefined) restore(file);
              }}
            />
          </div>
          {note === null ? null : (
            <p
              className={note.tone === 'error' ? 'ez-builder__panel-note ez-builder__panel-note--error' : 'ez-builder__panel-note'}
              role={note.tone === 'error' ? 'alert' : 'status'}
            >
              {note.text}{' '}
              {note.undo === undefined ? null : (
                <button type="button" className="ez-builder__undo" onClick={note.undo}>
                  Rückgängig
                </button>
              )}
            </p>
          )}
          <p className="ez-builder__field-hint">
            Deine Zeichen liegen nur in diesem Browser. Wer die Browserdaten löscht, löscht sie mit. „Als Datei sichern“
            nimmt sie mit auf einen anderen Rechner.
          </p>
        </div>
      ) : null}
    </details>
  );
}

/* --- Was ist es? ------------------------------------------------------------------------- */

function FamilySection({ sign, onKind }: { sign: Sign; onKind: (kind: SymbolKind | FreestandingKind) => void }) {
  const family = familyOf(sign);
  return (
    <Section title="Was ist es?">
      <div className="ez-builder__families" role="group" aria-label="Familie">
        {KIND_FAMILIES.map((candidate) => {
          const on = candidate.id === family.id;
          const first = candidate.kinds[0]!;
          return (
            <button
              key={candidate.id}
              type="button"
              className={on ? 'ez-builder__family ez-builder__family--on' : 'ez-builder__family'}
              aria-pressed={on}
              onClick={() => {
                if (!on) onKind(first);
              }}
            >
              <MiniDrawing drawing={kindPreview(first)} size={40} prefix={`ez-family-${candidate.id}`} />
              <span className="ez-builder__family-text">
                <span className="ez-builder__family-label">{candidate.label}</span>
                <span className="ez-builder__family-hint">{candidate.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
      {family.kinds.length > 1 ? (
        <div className="ez-builder__chip-row" role="group" aria-label={`Art: ${family.label}`}>
          {family.kinds.map((kind) => {
            const on = kind === sign.kind;
            return (
              <button
                key={kind}
                type="button"
                className={on ? 'ez-builder__chip-option ez-builder__chip-option--on' : 'ez-builder__chip-option'}
                aria-pressed={on}
                onClick={() => onKind(kind)}
              >
                <MiniDrawing drawing={kindPreview(kind)} size={24} prefix={`ez-kind-${kind}`} />
                <span>{kindLabel(kind)}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </Section>
  );
}

/* --- Fachaufgaben ------------------------------------------------------------------------ */

interface TaskSectionProps {
  sign: BodySign;
  /** Die Beschreibung der aufgeschobenen Probe. */
  probeTarget: BodySign;
  missing: (value: string) => boolean;
  onToggle: (task: string) => void;
}

/**
 * Fachaufgaben als Suche mit Piktogrammkacheln. Keine Wahl zwischen Box und randbündig: die
 * Fassung wählt `resolve` (vermessen vor abgeleitet, randbündig vor Box). Befragt werden nur die
 * sichtbaren Kacheln — alle rund 90 kosten beim ersten Mal je Art mehrere hundert Millisekunden.
 */
function TaskSection({ sign, probeTarget, missing, onToggle }: TaskSectionProps) {
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  // Über einen Schlüssel, nicht über das Feld: `sign.tasks ?? []` wäre in jedem Render eine neue
  // Liste, und die Probe der Kacheln liefe bei jedem Tastenanschlag in einem anderen Feld neu.
  const selectedKey = (sign.tasks ?? []).join('|');
  const selected = useMemo(() => (selectedKey === '' ? [] : selectedKey.split('|')), [selectedKey]);
  const results = useMemo(() => searchTasks(query).filter((option) => !selected.includes(option.value)), [query, selected]);
  const shown = useMemo(() => (all ? results : results.slice(0, TASK_LIMIT)), [all, results]);
  const candidates = useMemo(() => shown.map((option) => option.value), [shown]);
  const deferredCandidates = useDeferredValue(candidates);
  const probe = useMemo(() => probeTasks(probeTarget, deferredCandidates), [probeTarget, deferredCandidates]);
  const byValue = new Map(probe.map((entry) => [entry.value, entry]));
  const fitting = shown.filter((option) => byValue.get(option.value)?.status !== 'blocked');
  const blocked = shown
    .map((option) => byValue.get(option.value))
    .filter((entry): entry is Choice => entry !== undefined && entry.status === 'blocked');

  return (
    <Section title="Fachaufgaben" summary={selected.map((task) => valueLabel('tasks', task)).join(', ')}>
      {selected.length === 0 ? null : (
        <ul className="ez-builder__chips" aria-label="Gewählte Fachaufgaben">
          {selected.map((task) => (
            <li key={task}>
              <button type="button" className="ez-builder__chip" onClick={() => onToggle(task)}>
                <span>{valueLabel('tasks', task)}</span>
                <MissingMark show={missing(task)} />
                <span aria-hidden="true">×</span>
                <span className="ez-builder__sr">entfernen</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className="ez-builder__field" htmlFor="ez-builder-task-search">
        <span className="ez-builder__field-label">Fachaufgabe suchen</span>
        <input
          id="ez-builder-task-search"
          type="search"
          placeholder="z. B. Sanität, Bergung, Verpflegung"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div className="ez-builder__task-tiles" role="group" aria-label="Fachaufgabe hinzufügen">
        {fitting.map((option) => (
          <button
            key={option.value}
            type="button"
            className="ez-builder__task"
            title={byValue.get(option.value)?.status === 'derived' ? 'Aus vermessenen Teilen abgeleitet' : undefined}
            onClick={() => onToggle(option.value)}
          >
            <MiniDrawing drawing={taskIcon(option.value)} size={36} prefix={`ez-task-${option.value}`} />
            <span>{option.label}</span>
          </button>
        ))}
      </div>
      {results.length > TASK_LIMIT ? (
        <button type="button" className="ez-builder__more" onClick={() => setAll(!all)}>
          {all ? 'Weniger zeigen' : `Alle ${results.length} zeigen`}
        </button>
      ) : null}
      {results.length === 0 ? <p className="ez-builder__field-hint">Keine Fachaufgabe passt zu dieser Suche.</p> : null}
      <BlockedList entries={blocked} />
      {deferredCandidates === candidates ? null : <span hidden data-pending="" />}
    </Section>
  );
}

/* --- Text -------------------------------------------------------------------------------- */

function TextSection({ sign, onChange }: { sign: BodySign; onChange: (sign: BodySign) => void }) {
  const lines = sign.text?.topLeftLines;
  const extraSet = TEXT_ZONES.slice(OPEN_TEXT_ZONES).some(({ zone }) => textOf(sign, zone) !== '') || lines !== undefined;
  const field = ({ zone, label }: (typeof TEXT_ZONES)[number]) => (
    <div className="ez-builder__field" key={zone}>
      <label className="ez-builder__field-label" htmlFor={`ez-builder-text-${zone}`}>
        {label}
      </label>
      <input
        id={`ez-builder-text-${zone}`}
        type="text"
        value={textOf(sign, zone)}
        onChange={(event) => onChange(setText(sign, zone, event.target.value))}
      />
    </div>
  );
  return (
    <Section title="Text">
      <div className="ez-builder__group-grid">
        {TEXT_ZONES.slice(0, OPEN_TEXT_ZONES).map(field)}
        <div className="ez-builder__field">
          <label className="ez-builder__field-label" htmlFor="ez-builder-text-centerSize">
            Größe in der Mitte
          </label>
          <select
            id="ez-builder-text-centerSize"
            value={sign.text?.centerSize ?? 'normal'}
            disabled={textOf(sign, 'center') === ''}
            onChange={(event) => onChange(setCenterSize(sign, event.target.value === 'large' ? 'large' : 'normal'))}
          >
            <option value="normal">Normal</option>
            <option value="large">Groß</option>
          </select>
        </div>
      </div>
      <details className="ez-builder__details" open={extraSet}>
        <summary>Weitere Textstellen</summary>
        <div className="ez-builder__group-grid">
          {TEXT_ZONES.slice(OPEN_TEXT_ZONES).map(field)}
          <div className="ez-builder__field">
            <label className="ez-builder__field-label" htmlFor="ez-builder-text-topLeftLines-0">
              Oben links, erste Zeile
            </label>
            <input
              id="ez-builder-text-topLeftLines-0"
              type="text"
              value={lines?.[0] ?? ''}
              onChange={(event) => onChange(setTopLeftLines(sign, event.target.value, lines?.[1] ?? ''))}
            />
          </div>
          <div className="ez-builder__field">
            <label className="ez-builder__field-label" htmlFor="ez-builder-text-topLeftLines-1">
              Oben links, zweite Zeile
            </label>
            <input
              id="ez-builder-text-topLeftLines-1"
              type="text"
              value={lines?.[1] ?? ''}
              onChange={(event) => onChange(setTopLeftLines(sign, lines?.[0] ?? '', event.target.value))}
            />
          </div>
        </div>
      </details>
    </Section>
  );
}

/* --- Stärke (ESZ-174) ------------------------------------------------------------------- */

/**
 * Die Stärke als Zahlenreihe unter dem Zeichen, nur an der Formation. Vier Stellen und die
 * Gesamtstärke; die rechnet der Baukasten aus, bis jemand eine eigene einträgt.
 */
function PersonnelSection({ sign, onChange }: { sign: BodySign; onChange: (sign: BodySign) => void }) {
  const personnel = sign.personnel;
  const mismatch = personnel === undefined ? null : personnelSumMismatch(personnel);
  return (
    <Section title="Stärke" summary={personnel === undefined ? undefined : personnelRun(personnel).text}>
      <div className="ez-builder__personnel">
        {PERSONNEL_COUNT_LABELS.map((label, index) => (
          <div className="ez-builder__field" key={label}>
            <label className="ez-builder__field-label" htmlFor={`ez-builder-personnel-${index}`}>
              {label}
            </label>
            <input
              id={`ez-builder-personnel-${index}`}
              type="number"
              inputMode="numeric"
              min={0}
              max={PERSONNEL_MAX}
              step={1}
              value={personnel === undefined ? '' : String(personnel.counts[index])}
              onChange={(event) =>
                onChange(setPersonnelCount(sign, index as 0 | 1 | 2 | 3, personnelInput(event.target.value)))
              }
            />
          </div>
        ))}
        <div className="ez-builder__field">
          <label className="ez-builder__field-label" htmlFor="ez-builder-personnel-total">
            Gesamtstärke
          </label>
          <input
            id="ez-builder-personnel-total"
            type="number"
            inputMode="numeric"
            min={0}
            max={PERSONNEL_MAX}
            step={1}
            placeholder={personnel === undefined ? '' : String(personnelSum(personnel))}
            value={personnel?.total === undefined ? '' : String(personnel.total)}
            onChange={(event) => onChange(setPersonnelTotal(sign, personnelInput(event.target.value)))}
          />
        </div>
      </div>
      <div className="ez-builder__personnel-options">
        <label className="ez-builder__check">
          <input
            type="checkbox"
            checked={personnel?.totalOnly === true}
            disabled={personnel === undefined}
            onChange={(event) => onChange(setPersonnelTotalOnly(sign, event.target.checked))}
          />
          <span>Nur Gesamtstärke zeigen</span>
        </label>
        <label className="ez-builder__check">
          <input
            type="checkbox"
            checked={personnel?.singleSeparator === true}
            disabled={personnel === undefined || personnel.totalOnly === true}
            onChange={(event) => onChange(setPersonnelSingleSeparator(sign, event.target.checked))}
          />
          <span>Einfacher Schrägstrich vor der Gesamtstärke</span>
        </label>
      </div>
      {mismatch === null ? null : (
        <p className="ez-builder__field-hint" role="status">
          Gesamtstärke {mismatch.total}, die vier Stellen ergeben {mismatch.sum}.
        </p>
      )}
    </Section>
  );
}

/* --- Zeichen mit Körper ------------------------------------------------------------------ */

interface BodySectionsProps {
  sign: BodySign;
  probeTarget: BodySign;
  probe: SignProbe | undefined;
  omitted: readonly Omission[];
  onChange: (sign: BodySign) => void;
}

/** Ein Schritt des geführten Ablaufs mit seinem Inhalt (ESZ-170); die Ordnung steht in `lib/builder-steps.ts`. */
interface BuilderStep {
  id: StepId;
  label: string;
  /** Was in diesem Schritt gewählt ist, kurz; leer, solange nichts gewählt ist. */
  summary: string;
  content: ReactNode;
}

/**
 * Die Abschnitte eines Zeichens mit Körper, geordnet nach Schritten. Ohne Hooks: die Abschnitte
 * selbst sind Komponenten und halten ihren Zustand (Suchfelder) über den Schrittwechsel hinweg,
 * weil die Insel alle Schritte rendert und nur den aktiven zeigt.
 */
function bodySteps({ sign, probeTarget, probe, omitted, onChange }: BodySectionsProps): Omit<BuilderStep, 'label'>[] {
  const missingKeys = omittedKeys(omitted);
  const missingIn = (field: string) => (value: string) => missingKeys.has(`${field}:${value}`);
  const entries = (field: ProbedField) => withSelection(probe?.get(field), selectedOf(sign, field));
  const visible = (field: ProbedField) => sectionVisible(entries(field));
  const single = (field: Exclude<ProbedField, 'states'>) => (value: string) =>
    onChange(setSingle(sign, field, selectedOf(sign, field).includes(value) ? undefined : value));
  const summary = (field: ProbedField) => selectedOf(sign, field).map((value) => valueLabel(field, value)).join(', ');

  const colorEntries = entries('color');
  const formFields = (['head', 'role', 'chassis', 'variant'] as const).filter(visible);
  const steps: Omit<BuilderStep, 'label'>[] = [
    {
      id: 'wer',
      summary: summary('organization') || summary('color'),
      content: (
        <Section title="Organisation" summary={summary('organization') || summary('color')}>
          <Chips
            label="Organisation"
            entries={entries('organization')}
            onPick={(value) => onChange(setSingle(sign, 'organization', value))}
            unset={{
              label: 'ohne',
              onPick: () => onChange(setSingle(setSingle(sign, 'organization', undefined), 'color', undefined)),
            }}
            missing={missingIn('organization')}
            icon={(value) => <Swatch color={value === '' ? undefined : swatchOf('organization', value)} />}
          />
          {sectionVisible(colorEntries) ? (
            <details className="ez-builder__details" open={sign.color !== undefined}>
              <summary>Farbe ohne Organisation</summary>
              <Chips
                label="Farbe"
                entries={colorEntries}
                onPick={single('color')}
                missing={missingIn('color')}
                icon={(value) => <Swatch color={swatchOf('color', value)} />}
              />
            </details>
          ) : null}
        </Section>
      ),
    },
    {
      id: 'aufgabe',
      summary: selectedOf(sign, 'tasks')
        .map((task) => valueLabel('tasks', task))
        .join(', '),
      content: (
        <TaskSection
          sign={sign}
          probeTarget={probeTarget}
          missing={missingIn('tasks')}
          onToggle={(task) => onChange(toggleList(sign, 'tasks', task))}
        />
      ),
    },
  ];

  if (formFields.length > 0) {
    steps.push({
      id: 'form',
      summary: formFields
        .map(summary)
        .filter((part) => part !== '')
        .join(' · '),
      content: (
        <>
          {visible('head') ? (
            <Section title="Größe und Ebene" summary={summary('head')}>
              <Chips
                label="Kopf"
                entries={entries('head')}
                grouped
                variant="segment"
                onPick={(value) => onChange(setSingle(sign, 'head', value))}
                unset={{ label: 'ohne', onPick: () => onChange(setSingle(sign, 'head', undefined)) }}
                missing={missingIn('head')}
              />
            </Section>
          ) : null}

          {visible('role') ? (
            <Section title="Funktion" summary={summary('role')}>
              <RoleSelect sign={sign} entries={entries('role')} onChange={onChange} missing={missingIn('role')} />
            </Section>
          ) : null}

          {visible('chassis') ? (
            <Section title="Fahrwerk" summary={summary('chassis')}>
              <Chips label="Fahrwerk" entries={entries('chassis')} onPick={single('chassis')} missing={missingIn('chassis')} />
            </Section>
          ) : null}

          {visible('variant') ? (
            <Section title="Bauform" summary={summary('variant')}>
              <Chips
                label="Bauform"
                entries={entries('variant')}
                onPick={single('variant')}
                unset={{ label: 'Grundform', onPick: () => onChange(setSingle(sign, 'variant', undefined)) }}
                missing={missingIn('variant')}
              />
            </Section>
          ) : null}
        </>
      ),
    });
  }

  if (visible('states')) {
    steps.push({
      id: 'zustand',
      summary: summary('states'),
      content: (
        <Section title="Zustand" summary={summary('states')}>
          <Chips
            label="Zustand"
            entries={entries('states')}
            grouped
            onPick={(value) => onChange(toggleList(sign, 'states', value))}
            missing={missingIn('states')}
          />
        </Section>
      ),
    });
  }

  steps.push({
    id: 'text',
    summary: [textSummary(sign), sign.personnel === undefined ? '' : personnelRun(sign.personnel).text]
      .filter((part) => part !== '')
      .join(' · '),
    content: (
      <>
        <TextSection sign={sign} onChange={onChange} />
        {sign.kind === 'formation' ? <PersonnelSection sign={sign} onChange={onChange} /> : null}
      </>
    ),
  });
  return steps;
}

/** Die gesetzten Texte eines Zeichens, kurz, für die Schrittleiste. */
function textSummary(sign: BodySign): string {
  const parts = TEXT_ZONES.map(({ zone }) => textOf(sign, zone)).filter((value) => value !== '');
  const lines = sign.text?.topLeftLines?.filter((line) => line !== '') ?? [];
  return [...parts, ...lines].join(' · ');
}

/** Funktionsfassungen sind viele und lang benannt; eine Auswahlliste statt Knöpfen. */
function RoleSelect({
  sign,
  entries,
  onChange,
  missing,
}: {
  sign: BodySign;
  entries: readonly Choice[];
  onChange: (sign: BodySign) => void;
  missing: (value: string) => boolean;
}) {
  const search = useChoiceSearch(entries);
  const { fitting, blocked } = splitChoices(search.shown);
  return (
    <div className="ez-builder__field">
      <ChoiceSearchField label="Funktion" search={search} />
      <label className="ez-builder__field-label" htmlFor="ez-builder-role">
        Funktionsfassung
      </label>
      <select
        id="ez-builder-role"
        value={sign.role ?? ''}
        onChange={(event) => onChange(setSingle(sign, 'role', event.target.value === '' ? undefined : event.target.value))}
      >
        <option value="">ohne</option>
        {fitting.map((entry) => (
          <option key={entry.value} value={entry.value}>
            {entry.label}
          </option>
        ))}
      </select>
      {sign.role !== undefined && missing(sign.role) ? <MissingMark show /> : null}
      <BlockedList entries={blocked} />
    </div>
  );
}

/* --- Freistehende Zeichen ---------------------------------------------------------------- */

/**
 * Die Felder einer freistehenden Art aus `FREESTANDING_FIELDS`, über dieselben Bausteine. Ein
 * Feld mit vielen Werten (Piktogramm, Zustand) bekommt eine Auswahlliste, die übrigen Knöpfe.
 * Den Verlauf von Pfeil und Linie stellt der Baukasten nicht ein; ein Link behält einen eigenen.
 */
function FreestandingSections({ spec, onChange }: { spec: FreestandingSpec; onChange: (spec: FreestandingSpec) => void }) {
  const probes = useMemo(() => probeFreestanding(spec), [spec]);
  const current = spec as unknown as Record<string, unknown>;
  return (
    <>
      {FREESTANDING_FIELDS[spec.kind].map((definition) => {
        const entries = probes.get(definition.field) ?? [];
        const value = current[definition.field];
        if (definition.shape === 'list') {
          const values = Array.isArray(value) ? (value as string[]) : [];
          return (
            <Section key={definition.field} title={definition.label}>
              <Chips
                label={definition.label}
                entries={entries}
                grouped
                missing={() => false}
                onPick={(picked) => {
                  const next = values.includes(picked) ? values.filter((entry) => entry !== picked) : [...values, picked];
                  onChange(reduceFreestanding(spec, definition.field, next));
                }}
              />
            </Section>
          );
        }
        if (definition.options.length > 16) {
          return (
            <Section key={definition.field} title={definition.label}>
              <FreestandingSelect
                field={definition.field}
                label={definition.label}
                unsetLabel={definition.unsetLabel}
                entries={entries}
                value={typeof value === 'string' ? value : ''}
                onPick={(picked) => onChange(reduceFreestanding(spec, definition.field, picked))}
              />
            </Section>
          );
        }
        return (
          <Section key={definition.field} title={definition.label}>
            <Chips
              label={definition.label}
              entries={entries}
              missing={() => false}
              onPick={(picked) => {
                if (picked === value && definition.unsetLabel === undefined) return;
                onChange(reduceFreestanding(spec, definition.field, picked === value ? undefined : picked));
              }}
              {...(definition.unsetLabel === undefined
                ? {}
                : { unset: { label: definition.unsetLabel, onPick: () => onChange(reduceFreestanding(spec, definition.field, undefined)) } })}
            />
          </Section>
        );
      })}
    </>
  );
}

interface FreestandingSelectProps {
  field: string;
  label: string;
  unsetLabel: string | undefined;
  entries: readonly Choice[];
  value: string;
  onPick: (value: string | undefined) => void;
}

/** Ein Feld mit vielen Werten als Auswahlliste, in Gruppen, mit Suche darüber. */
function FreestandingSelect({ field, label, unsetLabel, entries, value, onPick }: FreestandingSelectProps) {
  const search = useChoiceSearch(entries);
  const { fitting, blocked } = splitChoices(search.shown);
  return (
    <div className="ez-builder__field">
      <ChoiceSearchField label={label} search={search} />
      <label className="ez-builder__field-label" htmlFor={`ez-builder-fs-${field}`}>
        {label}
      </label>
      <select
        id={`ez-builder-fs-${field}`}
        value={value}
        onChange={(event) => onPick(event.target.value === '' ? undefined : event.target.value)}
      >
        {unsetLabel === undefined ? null : <option value="">{unsetLabel}</option>}
        {groupChoices(fitting).map(({ group, entries: inGroup }) =>
          group === undefined ? (
            inGroup.map((entry) => (
              <option key={entry.value} value={entry.value}>
                {entry.label}
              </option>
            ))
          ) : (
            <optgroup key={group} label={group}>
              {inGroup.map((entry) => (
                <option key={entry.value} value={entry.value}>
                  {entry.label}
                </option>
              ))}
            </optgroup>
          ),
        )}
      </select>
      <BlockedList entries={blocked} />
    </div>
  );
}

/* --- Experte ----------------------------------------------------------------------------- */

/**
 * Der Bauplan im Expertenteil (Konzept 4.1, Punkt 5). Oben die Beschreibung als JSON zum
 * Bearbeiten — sie nimmt auch einen Bauplan an (`SymbolSpec`, `FreestandingSpec` oder eine Hülle
 * `{"v":1|2,…}`), den `parse` über `fromExact` zur Beschreibung macht. Technische Körpermarken,
 * Fassungen und Messwerte stehen dort unter `exact`. Darunter der aufgelöste Bauplan, wie `draw`
 * ihn gezeichnet hat.
 */
/**
 * Fassungen der Fachaufgaben (ESZ-113): je gewählte Fachaufgabe mit Zweitfassung eine Knopfreihe
 * „Grundfassung“ plus die Fassungen, jeder Knopf mit dem ganzen Zeichen in dieser Fassung. Die
 * Fassung ist Bauplan (ESZ-150) und steht deshalb im Expertenteil; sie schreibt
 * `exact.bodyMarkRenditions`. Ohne passende Fachaufgabe erscheint der Block nicht.
 */
function RenditionFields({ sign, missing, onChange }: { sign: BodySign; missing: boolean; onChange: (sign: Sign) => void }) {
  const rows = useMemo(() => renditionRows(sign), [sign]);
  const previews = useMemo(
    () =>
      new Map(
        rows.map(({ task, entries }) => [
          task,
          new Map<string, Drawing>([
            ['', renditionPreview(sign, task, undefined)],
            ...entries.map((entry) => [entry.value, renditionPreview(sign, task, entry.value)] as const),
          ]),
        ]),
      ),
    [sign, rows],
  );
  if (rows.length === 0) return null;
  return (
    <div className="ez-builder__field">
      <span className="ez-builder__field-label">Fassung der Fachaufgaben</span>
      {rows.map(({ task, entries }) => (
        <Chips
          key={task}
          label={valueLabel('tasks', task)}
          entries={entries}
          variant="segment"
          unset={{ label: 'Grundfassung', onPick: () => onChange(setRendition(sign, task, undefined)) }}
          onPick={(value) => onChange(setRendition(sign, task, value))}
          missing={() => missing}
          icon={(value) => (
            <MiniDrawing
              drawing={previews.get(task)?.get(value) ?? null}
              size={56}
              prefix={`ez-rendition-${task}-${value === '' ? 'grund' : value}`}
            />
          )}
        />
      ))}
    </div>
  );
}

function ExpertSection({ sign, drawn, onChange }: { sign: Sign; drawn: Drawn | null; onChange: (sign: Sign) => void }) {
  const signJson = useMemo(() => JSON.stringify(sign, null, 2), [sign]);
  const [draft, setDraft] = useState(signJson);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setDraft(signJson);
    setError(null);
  }, [signJson]);
  const exactJson = drawn === null ? '' : JSON.stringify(drawn.exact, null, 2);
  const renditions = renditionCount(sign);

  function apply() {
    let first: unknown;
    try {
      onChange(parse(`{"v":2,"sign":${draft}}`));
      return;
    } catch (caught) {
      first = caught;
    }
    try {
      onChange(parse(draft));
    } catch {
      setError(first instanceof SpecParseError ? `${first.path}: ${first.reason}` : String(first));
    }
  }

  return (
    <details className="ez-builder__expert">
      <summary>
        Bauplan (Experte)
        {renditions === 0 ? null : ` · ${renditions} ${renditions === 1 ? 'Fassung' : 'Fassungen'} gewählt`}
      </summary>
      <div className="ez-builder__expert-body">
        {isBodySign(sign) ? (
          <RenditionFields
            sign={sign}
            missing={drawn?.omitted.some((omission) => omission.field === 'exact.bodyMarkRenditions') ?? false}
            onChange={onChange}
          />
        ) : null}
        <div className="ez-builder__field">
          <label className="ez-builder__field-label" htmlFor="ez-builder-expert-sign">
            Beschreibung oder Bauplan als JSON
          </label>
          <textarea
            id="ez-builder-expert-sign"
            className="ez-builder__json"
            spellCheck={false}
            rows={Math.min(24, Math.max(6, draft.split('\n').length + 1))}
            value={draft}
            aria-describedby={error === null ? undefined : 'ez-builder-expert-error'}
            onChange={(event) => setDraft(event.target.value)}
          />
          {error === null ? null : (
            <p className="ez-builder__field-issue" id="ez-builder-expert-error" role="alert">
              {error}
            </p>
          )}
          <div className="ez-builder__group-actions">
            <button type="button" className="ez-action" disabled={draft === signJson} onClick={apply}>
              <strong>Übernehmen</strong>
            </button>
            <CopyButton text={signJson} label="Beschreibung kopieren" />
          </div>
        </div>
        {drawn === null ? null : (
          <div className="ez-builder__field">
            <span className="ez-builder__field-label">Aufgelöster Bauplan</span>
            <pre className="ez-builder__pre">
              <code>{exactCodeSampleFor(drawn.exact)}</code>
            </pre>
            <CopyButton text={exactJson} label="Bauplan kopieren" />
          </div>
        )}
      </div>
    </details>
  );
}

/* --- Kopieren und Codebeispiele ---------------------------------------------------------- */

interface CopyButtonProps {
  /** Als Funktion, wenn der Text erst im Browser entsteht (etwa aus `window.location`). */
  text: string | (() => string);
  label: string;
  /** Steht nach dem Kopieren kurz im Knopf, damit daneben nichts verrutscht. */
  done?: string;
  disabled?: boolean;
}

const COPY_NOTE_MS = 2000;

function CopyButton({ text, label, done = 'kopiert', disabled = false }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), COPY_NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <span className="ez-builder__copy">
      <button
        type="button"
        className="ez-action ez-builder__copy-button"
        disabled={disabled}
        onClick={() => {
          // `navigator.clipboard` fehlt in unsicheren Kontexten ganz und lehnt sonst ohne Recht ab;
          // beide Wege enden sichtbar am Knopf.
          const failed = (error: unknown) =>
            setProblem(`nicht kopiert: ${error instanceof Error ? error.message : String(error)}`);
          setProblem(null);
          try {
            const value = typeof text === 'function' ? text() : text;
            void navigator.clipboard.writeText(value).then(() => setCopied(true), failed);
          } catch (error) {
            failed(error);
          }
        }}
      >
        <strong>{copied ? done : label}</strong>
      </button>
      <span className="ez-builder__sr" role="status">
        {copied ? done : ''}
      </span>
      {problem === null ? null : (
        <span className="ez-builder__copy-note" role="alert">
          {problem}
        </span>
      )}
    </span>
  );
}

const CODE_TABS: { key: keyof CodeSamples; label: string }[] = [
  { key: 'typescript', label: 'TypeScript' },
  { key: 'react', label: 'React' },
  { key: 'webComponent', label: 'Web Component' },
  { key: 'maplibre', label: 'MapLibre' },
];

function CodeTabs({ samples }: { samples: CodeSamples }) {
  const [active, setActive] = useState<keyof CodeSamples>('typescript');
  return (
    <div className="ez-builder__code">
      <div className="ez-builder__tabs" role="tablist" aria-label="Codebeispiele">
        {CODE_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`ez-builder-tab-${tab.key}`}
            aria-selected={active === tab.key}
            aria-controls={`ez-builder-panel-${tab.key}`}
            className={active === tab.key ? 'ez-builder__tab ez-builder__tab--active' : 'ez-builder__tab'}
            onClick={() => setActive(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`ez-builder-panel-${active}`} aria-labelledby={`ez-builder-tab-${active}`}>
        <pre className="ez-builder__pre">
          <code>{samples[active]}</code>
        </pre>
        <CopyButton text={samples[active]} label="Beispiel kopieren" />
      </div>
    </div>
  );
}

/* --- Vorschau ---------------------------------------------------------------------------- */

const PREVIEW_SIZES = [64, 32];
/** Ist von der großen Vorschau weniger als dieser Anteil zu sehen, übernimmt die kleine. */
const DOCK_RATIO = 0.35;

type PreviewBackground = 'light' | 'dark';

interface ActionNote {
  tone: 'ok' | 'error';
  text: string;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // Nicht sofort widerrufen: der Download startet asynchron.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Zeichnung → PNG über SVG → Image → Canvas → Blob. Die Kette hat drei Stellen, an denen Browser
 * still scheitern können; jede meldet sich mit eigenem Satz.
 */
function rasterize(drawing: Drawing, size: number, white: boolean, idPrefix: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      const svg = renderSvg(drawing, { size, idPrefix });
      const image = new Image();
      image.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = image.naturalWidth > 0 ? image.naturalWidth : size;
          canvas.height = image.naturalHeight > 0 ? image.naturalHeight : size;
          const context = canvas.getContext('2d');
          if (context === null) throw new Error('Der Browser gab keinen Canvas-Kontext her.');
          if (white) {
            // Für Programme, die Transparenz schwarz zeigen oder in Dokumenten grau hinterlegen.
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, canvas.width, canvas.height);
          }
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            if (blob === null) reject(new Error('Der Browser hat aus der Zeichnung kein PNG erzeugt (toBlob).'));
            else resolve(blob);
          }, 'image/png');
        } catch (error) {
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      };
      image.onerror = () => reject(new Error('Der Browser konnte das Zeichen nicht als Bild laden (SVG→PNG).'));
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

/** Die abgeleiteten Teile einer Zeichnung, jeder nur einmal, in der Reihenfolge der Zeichnung. */
function derivationParts(drawing: Drawing): string[] {
  return [...new Set((drawing.derivations ?? []).map((note) => note.part))];
}

/** Status unter der Vorschau: was fehlt (vereinfacht) und welche Teile abgeleitet sind. */
function StatusNote({ drawn }: { drawn: Drawn }) {
  if (drawn.fidelity === 'simplified') {
    return (
      <div className="ez-note ez-builder__omitted" role="note">
        <p className="ez-note__title">Nicht im Bild</p>
        <ul>
          {drawn.omitted.map((omission, index) => {
            const line = omissionLine(omission);
            return (
              <li key={index}>
                <strong>{line.what}</strong> — {line.why}
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  const parts = derivationParts(drawn.drawing);
  if (drawn.fidelity !== 'derived' || parts.length === 0) return null;
  return (
    <details className="ez-note ez-builder__details ez-builder__derived">
      <summary>
        {FIDELITY_HINTS.derived} {parts.length === 1 ? 'Welcher Teil?' : `Welche ${parts.length} Teile?`}
      </summary>
      <ul className="ez-builder__derived-list">
        {parts.map((part, index) => (
          <li key={index}>{part}</li>
        ))}
      </ul>
    </details>
  );
}

/** Ein Knopf zum Speichern unter „Meine Zeichen“ (ESZ-175). `run` gibt den Satz für die Meldung zurück. */
interface SaveAction {
  label: string;
  disabled?: boolean;
  run: () => string;
}

interface SegmentsProps<T extends string | number> {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onPick: (value: T) => void;
}

/** Eine Wahl aus wenigen festen Werten: alle stehen da, einer ist an. */
function Segments<T extends string | number>({ label, value, options, onPick }: SegmentsProps<T>) {
  return (
    <div className="ez-builder__segments" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="ez-builder__segment"
          aria-pressed={option.value === value}
          onClick={() => onPick(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

interface PreviewCardProps {
  outcome: BuilderOutcome;
  title: string;
  background: PreviewBackground;
  onBackground: (background: PreviewBackground) => void;
}

/** Das Zeichen groß und daneben so klein, wie es auf Karten und in Listen steht. */
function PreviewCard({ outcome, title, background, onBackground }: PreviewCardProps) {
  const drawn = outcome.state === 'ok' ? outcome.drawn : null;
  return (
    <section className="ez-builder__preview" aria-label="Vorschau">
      <div className="ez-builder__preview-head">
        <div className="ez-builder__preview-name">
          <p className="ez-builder__preview-title" title={title}>
            {title}
          </p>
          {drawn === null ? null : (
            <span
              className={`ez-builder__fidelity ez-builder__fidelity--${drawn.fidelity}`}
              role="status"
              title={FIDELITY_HINTS[drawn.fidelity]}
            >
              {FIDELITY_LABELS[drawn.fidelity]}
            </span>
          )}
        </div>
        <Segments
          label="Untergrund der Vorschau"
          value={background}
          options={[
            { value: 'light', label: 'Weiß' },
            { value: 'dark', label: 'Graphit' },
          ]}
          onPick={onBackground}
        />
      </div>
      {drawn !== null ? (
        <div className={`ez-canvas ez-canvas--${background} ez-builder__board`}>
          <div className="ez-builder__stage">
            <Einsatzzeichen drawing={drawn.drawing} idPrefix="ez-builder-stage" />
          </div>
          <div className="ez-builder__sizes">
            {PREVIEW_SIZES.map((size) => (
              <figure key={size} className="ez-builder__mini">
                <Einsatzzeichen drawing={drawn.drawing} size={size} idPrefix={`ez-builder-s${size}`} />
                <figcaption className="ez-builder__size">{size} px</figcaption>
              </figure>
            ))}
          </div>
        </div>
      ) : (
        <div className="ez-builder__stage ez-builder__stage--void" role="status">
          <p>Nicht zeichenbar. Der Grund steht unter der Vorschau.</p>
        </div>
      )}
    </section>
  );
}

type FileFormat = 'svg' | 'png';

interface OutputCardProps {
  drawing: Drawing | null;
  sign: Sign;
  fileBase: string;
  saveActions: readonly SaveAction[];
  /** Warum nicht gespeichert werden kann; `null`, wenn es geht. */
  saveHint: string | null;
}

/**
 * Mitnehmen: erst das Format, dann ein Knopf. Jeder Fehlschlag steht darunter; die PNG-Kette
 * (SVG → Image → Canvas → Blob) hat drei Stellen, an denen Browser still scheitern können.
 */
function OutputCard({ drawing, sign, fileBase, saveActions, saveHint }: OutputCardProps) {
  const [format, setFormat] = useState<FileFormat>('svg');
  const [note, setNote] = useState<ActionNote | null>(null);
  const [pngSize, setPngSize] = useState<PngSize>(PNG_SIZES[0]);
  const [pngWhite, setPngWhite] = useState(false);

  const fail = (error: unknown) => setNote({ tone: 'error', text: error instanceof Error ? error.message : String(error) });

  function downloadSvg(target: Drawing) {
    try {
      const svg = renderSvg(target, { idPrefix: 'ez-download' });
      downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${fileBase}.svg`);
      setNote({ tone: 'ok', text: `${fileBase}.svg gespeichert` });
    } catch (error) {
      fail(error);
    }
  }

  function downloadPng(target: Drawing) {
    const size = pngSize;
    const white = pngWhite;
    rasterize(target, size, white, 'ez-download-png').then(
      (blob) => {
        downloadBlob(blob, `${fileBase}.png`);
        setNote({ tone: 'ok', text: `${fileBase}.png gespeichert (${size} px${white ? ', weißer Grund' : ''})` });
      },
      fail,
    );
  }

  return (
    <section className="ez-builder__panel ez-builder__output" aria-label="Mitnehmen">
      <Segments
        label="Dateiformat"
        value={format}
        options={[
          { value: 'svg', label: 'SVG' },
          { value: 'png', label: 'PNG' },
        ]}
        onPick={setFormat}
      />
      {format === 'png' ? (
        <div className="ez-builder__png-options" role="group" aria-label="PNG">
          <Segments
            label="PNG-Größe"
            value={pngSize}
            options={PNG_SIZES.map((size) => ({ value: size, label: `${size} px` }))}
            onPick={setPngSize}
          />
          <label className="ez-builder__check">
            <input type="checkbox" checked={pngWhite} onChange={(event) => setPngWhite(event.target.checked)} />
            <span>Weißer Grund</span>
          </label>
        </div>
      ) : null}
      <button
        type="button"
        className="ez-action ez-action--primary ez-builder__download"
        disabled={drawing === null}
        onClick={() => {
          if (drawing === null) return;
          if (format === 'svg') downloadSvg(drawing);
          else downloadPng(drawing);
        }}
      >
        <strong>{format === 'svg' ? 'SVG herunterladen' : 'PNG herunterladen'}</strong>
      </button>
      <div className="ez-builder__panel-actions" data-columns={saveActions.length === 1 ? 3 : 2}>
        <CopyButton
          label="SVG kopieren"
          done="SVG kopiert"
          disabled={drawing === null}
          text={() => (drawing === null ? '' : renderSvg(drawing, { idPrefix: 'ez-copy' }))}
        />
        <CopyButton
          label="Link kopieren"
          done="Link kopiert"
          text={() => `${window.location.origin}${CLEAN_PATH}?${SPEC_PARAM}=${encodeSign(sign)}`}
        />
        {saveActions.map((action) => (
          <button
            key={action.label}
            type="button"
            className="ez-action ez-builder__save"
            disabled={action.disabled === true}
            onClick={() => {
              try {
                setNote({ tone: 'ok', text: action.run() });
              } catch (error) {
                fail(error);
              }
            }}
          >
            <strong>{action.label}</strong>
          </button>
        ))}
      </div>
      {saveHint === null ? null : <p className="ez-builder__panel-note">{saveHint}</p>}
      {note === null ? null : (
        <p
          className={note.tone === 'error' ? 'ez-builder__panel-note ez-builder__panel-note--error' : 'ez-builder__panel-note'}
          role={note.tone === 'error' ? 'alert' : 'status'}
        >
          {note.text}
        </p>
      )}
    </section>
  );
}

interface PreviewDockProps {
  drawing: Drawing | null;
  title: string;
  background: PreviewBackground;
  /** Ist die große Vorschau oben aus dem Bild gerollt? */
  shown: boolean;
  onTake: () => void;
}

/** Am schmalen Schirm bleibt das Zeichen klein oben stehen, wenn die große Vorschau weggerollt ist. */
function PreviewDock({ drawing, title, background, shown, onTake }: PreviewDockProps) {
  return (
    <div className="ez-builder__dock" data-shown={shown ? '' : undefined}>
      <div className="ez-builder__dock-bar">
        <span className={`ez-canvas ez-canvas--${background} ez-builder__dock-sign`} aria-hidden="true">
          {drawing === null ? null : <Einsatzzeichen drawing={drawing} idPrefix="ez-builder-dock" />}
        </span>
        <span className="ez-builder__dock-title">{title}</span>
        <button type="button" className="ez-action ez-builder__dock-take" onClick={onTake}>
          <strong>Mitnehmen</strong>
        </button>
      </div>
    </div>
  );
}

/* --- Fehlerblock für Renderfehler -------------------------------------------------------- */

interface BoundaryState {
  error: Error | null;
  stack: string | null;
}

/**
 * Fängt Fehler aus dem Rendern selbst. Verschluckt wird nichts: Meldung, Name und Stack stehen
 * sichtbar auf der Seite, dazu der Weg zum leeren Baukasten.
 */
class ErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  override state: BoundaryState = { error: null, stack: null };

  static getDerivedStateFromError(error: unknown): BoundaryState {
    return { error: error instanceof Error ? error : new Error(String(error)), stack: null };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    this.setState({ error: error instanceof Error ? error : new Error(String(error)), stack: info.componentStack ?? null });
  }

  override render(): ReactNode {
    const { error, stack } = this.state;
    if (error === null) return this.props.children;
    return (
      <div className="ez-note" role="alert">
        <p className="ez-note__title">Der Baukasten ist beim Zeichnen abgebrochen</p>
        <p>
          <a className="ez-action" href={CLEAN_PATH}>
            <strong>Baukasten neu und leer öffnen</strong>
          </a>
        </p>
        <details className="ez-builder__details">
          <summary>Technische Einzelheiten</summary>
          <pre className="ez-builder__pre">
            <code>
              {error.name}: {error.message}
              {error.stack === undefined ? '' : `\n\n${error.stack}`}
              {stack === null ? '' : `\n\nKomponenten:${stack}`}
            </code>
          </pre>
        </details>
      </div>
    );
  }
}

/* --- Ein unlesbarer Link ----------------------------------------------------------------- */

function linkErrorOf(error: unknown): string {
  if (error instanceof SpecParseError) return `${error.path}: ${error.reason}`;
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

/* --- Geladenes Katalogzeichen ------------------------------------------------------------ */

function LoadedNote({ symbol }: { symbol: SymbolSummary }) {
  return (
    <div className="ez-note" role="note">
      <p className="ez-note__title">
        Geladen: {symbol.title} <span className="ez-id">{symbol.id}</span>
      </p>
      <StatusPair technical={symbol.review.technical} domain={symbol.review.domain} />
      {symbol.kind === 'catalog-entry' ? (
        <p>An der Vorlage vermessen; maßgeblich ist die Zeichnung auf der Seite des Zeichens.</p>
      ) : symbol.kind === 'typical' ? (
        <p>
          Typisches Einsatzmittel ohne Original, gebaut nach{' '}
          {(symbol.typical?.patterns ?? []).map((pattern) => `„${pattern.title}“ (${pattern.section})`).join(', ')}.
        </p>
      ) : symbol.kind === 'derived-place' ? (
        <p>Ort ohne eigenes Original, abgeleitet aus {symbol.derivedFrom?.title ?? 'der Leitstelle'}.</p>
      ) : null}
      <p>
        <a href={`/zeichen/${symbol.slug}/`}>Seite des Zeichens</a>
      </p>
    </div>
  );
}

/* --- Die Insel --------------------------------------------------------------------------- */

/* --- Geführter Ablauf (ESZ-170) ---------------------------------------------------------- */

interface StepperProps {
  steps: readonly BuilderStep[];
  current: number;
  all: boolean;
  onStep: (index: number) => void;
  onAll: (all: boolean) => void;
}

/**
 * Die Schrittleiste. Jeder Schritt ist anwählbar, nicht nur der nächste: wer weiß, was fehlt,
 * springt hin. Ein Schritt mit Wahl zeigt sie kurz darunter, so liest sich die Leiste zugleich als
 * Zusammenfassung des Zeichens.
 */
function Stepper({ steps, current, all, onStep, onAll }: StepperProps) {
  const listRef = useRef<HTMLOListElement>(null);
  // Am schmalen Schirm rollt die Leiste quer; der aktive Schritt bleibt darin sichtbar.
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (list === null || list === undefined || active === null || active === undefined) return;
    const left = active.offsetLeft - list.offsetLeft;
    if (left < list.scrollLeft || left + active.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = Math.max(0, left - (list.clientWidth - active.offsetWidth) / 2);
    }
  }, [current, all]);
  return (
    <nav className="ez-steps" aria-label="Schritte">
      {all ? null : (
        <ol className="ez-steps__list" ref={listRef}>
          {steps.map((step, index) => {
            const classes = ['ez-steps__step'];
            if (index === current) classes.push('ez-steps__step--on');
            if (step.summary !== '') classes.push('ez-steps__step--set');
            return (
              <li key={step.id}>
                <button
                  type="button"
                  className={classes.join(' ')}
                  aria-current={index === current ? 'step' : undefined}
                  onClick={() => onStep(index)}
                >
                  <span className="ez-steps__number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="ez-steps__text">
                    <span className="ez-steps__label">{step.label}</span>
                    <span className="ez-steps__summary">{step.summary === '' ? '–' : step.summary}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
      <button type="button" className="ez-steps__mode" aria-pressed={all} onClick={() => onAll(!all)}>
        {all ? 'Schritt für Schritt' : 'Alles auf einer Seite'}
      </button>
    </nav>
  );
}

function StepNav({ steps, current, onStep }: { steps: readonly BuilderStep[]; current: number; onStep: (index: number) => void }) {
  const previous = steps[current - 1];
  const next = steps[current + 1];
  return (
    <div className="ez-steps__nav">
      {previous === undefined ? (
        <span />
      ) : (
        <button type="button" className="ez-action" onClick={() => onStep(current - 1)}>
          <strong>Zurück</strong>
        </button>
      )}
      {next === undefined ? null : (
        <button type="button" className="ez-action ez-action--primary ez-steps__next" onClick={() => onStep(current + 1)}>
          <strong>Weiter</strong>
          <span>{next.label}</span>
        </button>
      )}
    </div>
  );
}

/** „Fertig“: das Zeichen in Worten, jede Zeile führt zurück in ihren Schritt. */
function Recap({ steps, onStep }: { steps: readonly BuilderStep[]; onStep: (index: number) => void }) {
  return (
    <Section title="Dein Zeichen">
      <dl className="ez-recap">
        {steps.map((step, index) =>
          step.id === 'fertig' ? null : (
            <div className="ez-recap__row" key={step.id}>
              <dt>{step.label}</dt>
              <dd>{step.summary === '' ? <span className="ez-recap__empty">nichts gewählt</span> : step.summary}</dd>
              <dd>
                <button type="button" className="ez-recap__change" onClick={() => onStep(index)}>
                  ändern<span className="ez-builder__sr"> ({step.label})</span>
                </button>
              </dd>
            </div>
          ),
        )}
      </dl>
    </Section>
  );
}

function BuilderForm({ symbols, templates }: BuilderData) {
  const [sign, setSignState] = useState<Sign>(DEFAULT_SIGN);
  const [loadedId, setLoadedId] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [query, setQuery] = useState('');
  const [wantedStep, setWantedStep] = useState<{ id: StepId; index: number }>({ id: 'was', index: 0 });
  const [allSteps, setAllStepsState] = useState(false);
  /** Das gespeicherte Zeichen, das gerade offen ist (ESZ-175); bleibt beim Weiterbauen stehen. */
  const [savedId, setSavedId] = useState('');
  const mine = useMySigns();
  const [searchMode, setSearchMode] = useState<SearchMode>('start');
  const [background, setBackground] = useState<PreviewBackground>('light');
  const [docked, setDocked] = useState(false);
  const layoutRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const stepperRef = useRef<HTMLDivElement>(null);
  /** Wohin nach dem nächsten Rendern gerollt wird; erst dann steht fest, wie hoch die Auswahl ist. */
  const reveal = useRef<'steps' | 'layout' | null>(null);
  const lastWorking = useRef<Sign>(DEFAULT_SIGN);

  function setAllSteps(all: boolean) {
    setAllStepsState(all);
    try {
      if (all) window.localStorage.setItem(ALL_STEPS_STORAGE_KEY, '1');
      else window.localStorage.removeItem(ALL_STEPS_STORAGE_KEY);
    } catch {
      // Ohne Speicher (privates Fenster, gesperrt) gilt die Wahl nur bis zum Neuladen.
    }
  }

  /** Jede Änderung aus dem Formular löst den Bezug zum geladenen Katalogzeichen. */
  function setSign(next: Sign) {
    setSignState(next);
    setLoadedId('');
    setUrlError(null);
  }

  // Erst nach der Hydration die URL lesen: SSR und erster Client-Render zeigen dasselbe Zeichen.
  useEffect(() => {
    setHydrated(true);
    try {
      if (window.localStorage.getItem(ALL_STEPS_STORAGE_KEY) === '1') {
        setAllStepsState(true);
        setSearchMode('closed');
      }
    } catch {
      // Siehe setAllSteps: ohne Speicher beginnt der Baukasten Schritt für Schritt.
    }
    const param = new URLSearchParams(window.location.search).get(SPEC_PARAM);
    if (param === null || param === '') return;
    try {
      const linked = decodeSign(param);
      setSignState(linked);
      // Der Baukasten schreibt auch die leere Einheit in die Adresse; neu geladen ist sie ein Anfang.
      if (encodeSign(linked) !== encodeSign(DEFAULT_SIGN)) setSearchMode('closed');
    } catch (error) {
      setUrlError(linkErrorOf(error));
    }
  }, []);

  useEffect(() => {
    const preview = previewRef.current;
    if (preview === null || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry !== undefined) setDocked(entry.boundingClientRect.top < 0 && entry.intersectionRatio < DOCK_RATIO);
      },
      { threshold: [0, DOCK_RATIO] },
    );
    observer.observe(preview);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const target = reveal.current === 'steps' ? stepperRef.current : reveal.current === 'layout' ? layoutRef.current : null;
    reveal.current = null;
    if (target === null || typeof target.getBoundingClientRect !== 'function') return;
    const { top } = target.getBoundingClientRect();
    const margin = Number.parseFloat(window.getComputedStyle(target).scrollMarginTop) || 0;
    if (top < margin || top > window.innerHeight * 0.6) target.scrollIntoView?.({ block: 'start' });
  }, [wantedStep]);

  useEffect(() => {
    if (!hydrated) return undefined;
    const timer = window.setTimeout(() => {
      try {
        const params = new URLSearchParams(window.location.search);
        params.set(SPEC_PARAM, encodeSign(sign));
        window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}${window.location.hash}`);
      } catch {
        // Bewusst geschluckt, und nur hier: eine nicht mitgeschriebene Adresszeile ist kein Fehler
        // des Zeichens; Vorschau, Formular und Code stimmen weiter.
      }
    }, URL_WRITE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [sign, hydrated]);

  const outcome = useMemo(() => outcomeOf(sign), [sign]);
  useEffect(() => {
    if (outcome.state === 'ok') lastWorking.current = sign;
  }, [outcome, sign]);

  /**
   * Die Probe (`choices()` über sieben Felder) ist die einzige teure Ableitung und die einzige,
   * die niemand sofort braucht. Sie läuft deshalb aufgeschoben: Vorschau und Status folgen jedem
   * Tastenanschlag sofort, der Befund der übrigen Werte einen Render später.
   */
  const deferred = useDeferredValue(sign);
  const probeTarget: BodySign | undefined = isBodySign(deferred) ? deferred : isBodySign(sign) ? sign : undefined;
  const probe = useMemo(() => (probeTarget === undefined ? undefined : probeSign(probeTarget)), [probeTarget]);

  const loadedSymbol = useMemo(() => symbols.find((candidate) => candidate.id === loadedId), [symbols, loadedId]);
  const samples = useMemo(
    () => (loadedSymbol === undefined ? signCodeSamplesFor(sign, 'builder') : signCodeSamplesFor(sign, loadedSymbol.id)),
    [sign, loadedSymbol],
  );

  function loadFromCatalog(id: string) {
    const symbol = symbols.find((candidate) => candidate.id === id);
    if (symbol === undefined) return;
    setSignState(fromExact(symbol.spec));
    setLoadedId(id);
    setSavedId('');
    setUrlError(null);
    setQuery('');
    // Eine geladene Vorlage ist schon ein Zeichen: „Fertig“ zeigt sie in Worten und zum Mitnehmen.
    setSearchMode('closed');
    reveal.current = 'layout';
    setWantedStep({ id: 'fertig', index: Number.MAX_SAFE_INTEGER });
  }

  function openSaved(entry: SavedSign) {
    let next: Sign;
    try {
      next = decodeSign(entry.spec);
    } catch (error) {
      setUrlError(linkErrorOf(error));
      return;
    }
    setSignState(next);
    setLoadedId('');
    setSavedId(entry.id);
    setUrlError(null);
    setQuery('');
    setSearchMode('closed');
    reveal.current = 'layout';
    setWantedStep({ id: 'fertig', index: Number.MAX_SAFE_INTEGER });
  }

  const drawn = outcome.state === 'ok' ? outcome.drawn : null;

  /** Name für ein neu gespeichertes Zeichen: Aufschrift der Vorlage, Name aus dem Katalog, Text, Art. */
  function suggestedName(): string {
    if (loadedSymbol !== undefined) {
      const template = [...templates.quick, ...templates.groups.flatMap((group) => group.templates)].find(
        (candidate) => candidate.symbolId === loadedSymbol.id,
      );
      return template?.label ?? loadedSymbol.title;
    }
    const text = isBodySign(sign) ? textSummary(sign) : '';
    return text !== '' ? text : kindLabel(sign.kind);
  }

  const currentSpec = encodeSign(sign);
  const openEntry = mine.list.find((entry) => entry.id === savedId);

  function saveNew(name: string): string {
    const entry = { id: newSavedId(), name, spec: currentSpec, savedAt: new Date().toISOString() };
    const next = addSaved(mine.list, entry);
    mine.commit(next);
    setSavedId(entry.id);
    return `Unter „Meine Zeichen“ gespeichert: ${next[0]?.name ?? name}`;
  }

  const saveActions: SaveAction[] =
    mine.available !== true || outcome.state !== 'ok'
      ? []
      : openEntry === undefined
        ? [{ label: 'Speichern', run: () => saveNew(suggestedName()) }]
        : openEntry.spec === currentSpec
          ? [{ label: 'Gespeichert', disabled: true, run: () => '' }]
          : [
              {
                label: 'Änderung speichern',
                run: () => {
                  mine.commit(updateSaved(mine.list, openEntry.id, currentSpec, new Date().toISOString()));
                  return `„${openEntry.name}“ geändert.`;
                },
              },
              { label: 'Als neues speichern', run: () => saveNew(openEntry.name) },
            ];
  const saveHint =
    mine.available === false
      ? 'Dieser Browser lässt kein Speichern zu, etwa im privaten Fenster. Der Link funktioniert trotzdem.'
      : null;

  const contentSteps: Omit<BuilderStep, 'label'>[] = isBodySign(sign)
    ? bodySteps({ sign, probeTarget: probeTarget ?? sign, probe, omitted: drawn?.omitted ?? [], onChange: setSign })
    : [{ id: 'merkmale', summary: '', content: <FreestandingSections spec={sign} onChange={setSign} /> }];
  const order = builderSteps({
    body: isBodySign(sign),
    form: contentSteps.some((step) => step.id === 'form'),
    states: contentSteps.some((step) => step.id === 'zustand'),
  });
  const family = familyOf(sign);
  const withoutFinish: BuilderStep[] = order
    .filter((definition) => definition.id !== 'fertig')
    .map((definition) => {
      if (definition.id === 'was') {
        return {
          ...definition,
          summary: family.kinds.length > 1 ? `${family.label}: ${kindLabel(sign.kind)}` : family.label,
          content: <FamilySection sign={sign} onKind={(kind) => setSign(changeKind(sign, kind))} />,
        };
      }
      const found = contentSteps.find((step) => step.id === definition.id);
      return { ...definition, summary: found?.summary ?? '', content: found?.content ?? null };
    });
  const steps: BuilderStep[] = [
    ...withoutFinish,
    {
      id: 'fertig',
      label: STEP_LABELS.fertig,
      summary: '',
      content: (
        <>
          {allSteps ? null : <Recap steps={withoutFinish} onStep={(index) => goToStep(index)} />}
          <ExpertSection sign={sign} drawn={drawn} onChange={setSign} />
        </>
      ),
    },
  ];
  const stepIndex = currentStep(steps, wantedStep.id, wantedStep.index);

  function goToStep(index: number) {
    const step = steps[index];
    if (step === undefined) return;
    setSearchMode((mode) => (mode === 'start' ? 'closed' : mode));
    reveal.current = 'steps';
    setWantedStep({ id: step.id, index });
  }

  const title = openEntry?.name ?? suggestedName();

  return (
    <div className="ez-builder">
      {urlError === null ? null : (
        <div className="ez-note" role="alert">
          <p className="ez-note__title">Der Link trug kein lesbares Zeichen</p>
          <details className="ez-builder__details">
            <summary>Technische Einzelheiten</summary>
            <pre className="ez-builder__pre">
              <code>{urlError}</code>
            </pre>
          </details>
        </div>
      )}

      <PreviewDock
        drawing={drawn?.drawing ?? null}
        title={title}
        background={background}
        shown={docked}
        onTake={() => outputRef.current?.scrollIntoView({ block: 'center' })}
      />
      {/*
        Die Reihenfolge im Markup ist die am schmalen Schirm: Auswahl, Vorschau, Schritte, Mitnehmen.
        Auf breiten Schirmen stehen Vorschau und Mitnehmen per Grid rechts und bleiben stehen (ESZ-183).
        `data-pending` steht, bis der Link aus `?spec=` gelesen ist und solange die aufgeschobene
        Probe noch zur vorigen Beschreibung gehört. Sichtbar ändert es nichts; die Tests der Insel
        warten darauf, statt Makrotasks zu zählen.
      */}
      <div
        className="ez-builder__layout ez-builder__form"
        ref={layoutRef}
        data-pending={hydrated && deferred === sign ? undefined : ''}
      >
        <SearchSection
          mode={searchMode}
          onMode={setSearchMode}
          symbols={symbols}
          templates={templates}
          query={query}
          onQuery={setQuery}
          onLoad={loadFromCatalog}
          onRandom={() => {
            const symbol = symbols[Math.floor(Math.random() * symbols.length)];
            if (symbol !== undefined) loadFromCatalog(symbol.id);
          }}
          onReset={() => {
            setSign(DEFAULT_SIGN);
            setSavedId('');
            setQuery('');
            setSearchMode('start');
            setWantedStep({ id: 'was', index: 0 });
          }}
          mine={mine}
          onOpenSaved={openSaved}
        />
        <div className="ez-builder__preview-slot" ref={previewRef}>
          <PreviewCard outcome={outcome} title={title} background={background} onBackground={setBackground} />
        </div>
        <div className="ez-builder__steps">
          {outcome.state === 'crash' ? (
            <div className="ez-note" role="alert">
              <p className="ez-note__title">Dieses Zeichen ließ sich nicht zeichnen</p>
              <p className="ez-builder__issue-message">{outcome.error.message}</p>
              <details className="ez-builder__details">
                <summary>Technische Einzelheiten</summary>
                <pre className="ez-builder__pre">
                  <code>
                    {outcome.error.name}: {outcome.error.message}
                    {outcome.error.stack === undefined ? '' : `\n\n${outcome.error.stack}`}
                  </code>
                </pre>
              </details>
              <button type="button" className="ez-action" onClick={() => setSignState(lastWorking.current)}>
                <strong>Letzte Änderung zurücknehmen</strong>
              </button>
            </div>
          ) : null}
          <div className="ez-steps__anchor" ref={stepperRef}>
            <Stepper
              steps={steps}
              current={stepIndex}
              all={allSteps}
              onStep={goToStep}
              onAll={(all) => {
                setAllSteps(all);
                setSearchMode((mode) => (mode === 'start' ? 'closed' : mode));
              }}
            />
          </div>
          {steps.map((step, index) => (
            <div
              key={step.id}
              className="ez-steps__panel"
              data-step={step.id}
              hidden={!allSteps && index !== stepIndex}
            >
              {step.content}
              {allSteps ? null : <StepNav steps={steps} current={stepIndex} onStep={goToStep} />}
            </div>
          ))}
        </div>
        <div className="ez-builder__output-slot" ref={outputRef}>
          <OutputCard
            drawing={drawn?.drawing ?? null}
            sign={sign}
            fileBase={loadedSymbol?.slug ?? 'einsatzzeichen'}
            saveActions={saveActions}
            saveHint={saveHint}
          />
        </div>
        <div className="ez-builder__more">
          {drawn === null ? null : <StatusNote drawn={drawn} />}
          {loadedSymbol === undefined ? null : <LoadedNote symbol={loadedSymbol} />}
          {/* Für die eigene Anwendung, nicht für das Zeichen: eingeklappt und am Ende (ESZ-170). */}
          <details className="ez-builder__panel ez-builder__code" aria-label="Code">
            <summary className="ez-builder__field-label">Code für die eigene Anwendung</summary>
            <CodeTabs samples={samples} />
          </details>
        </div>
      </div>

      <BuilderStyle />
    </div>
  );
}

/* --- Laden, Fehler, geladen -------------------------------------------------------------- */

function GateStyle() {
  return (
    <style>{`
      .ez-builder-gate__loading {
        margin-block: var(--ez-space-6);
        font-family: var(--ez-font-ui);
        font-size: var(--sl-text-sm);
        color: var(--sl-color-gray-2);
      }
      .ez-builder-gate__reason {
        font-family: var(--ez-font-mono);
        font-size: var(--sl-text-2xs);
        color: var(--sl-color-white);
        overflow-wrap: anywhere;
      }
      button.ez-builder-gate__retry {
        font: inherit;
        background: transparent;
        color: var(--sl-color-white);
        cursor: pointer;
        text-align: start;
      }
    `}</style>
  );
}

/**
 * Der Vorbau vor dem Formular (LFH-500): der Katalog kommt zur Laufzeit. Der Fehlerzustand nennt
 * den Grund wörtlich; der Knopf lädt neu, und das Zeichen in der Adresszeile überlebt das.
 */
function BuilderGate() {
  const state = useSnapshot(selectBuilderData);

  if (state.status === 'failed') {
    return (
      <div className="ez-builder-gate">
        <div className="ez-note" role="alert">
          <p className="ez-note__title">Der Baukasten hat keinen Katalog bekommen</p>
          <p className="ez-builder-gate__reason">{state.message}</p>
          <p>
            <button type="button" className="ez-action ez-builder-gate__retry" onClick={() => window.location.reload()}>
              <strong>Erneut versuchen</strong>
            </button>
          </p>
        </div>
        <GateStyle />
      </div>
    );
  }

  if (state.status === 'loading') {
    return (
      <div className="ez-builder-gate">
        <p className="ez-builder-gate__loading" role="status">
          Der Katalog wird geladen …
        </p>
        <GateStyle />
      </div>
    );
  }

  return <BuilderForm symbols={state.data.symbols} templates={state.data.templates} />;
}

export default function Builder() {
  return (
    <ErrorBoundary>
      <BuilderGate />
    </ErrorBoundary>
  );
}

/* --- Stile ------------------------------------------------------------------------------- */

function BuilderStyle() {
  return <style>{BUILDER_CSS}</style>;
}

const BUILDER_CSS = `
/* --- Meine Zeichen (ESZ-175) --- */
.ez-builder__row {
  display: grid;
  gap: var(--ez-space-1);
}
.ez-builder__row-label {
  margin: 0;
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-3);
}
.ez-builder__my-list {
  display: grid;
  gap: var(--ez-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ez-builder__my-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: var(--ez-space-2);
  margin: 0;
  padding-block-end: var(--ez-space-2);
  border-block-end: 1px solid var(--ez-line);
}
.ez-builder__search input.ez-builder__my-name {
  min-width: 0;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  min-height: 0;
  padding: var(--ez-space-1) var(--ez-space-2);
  font-size: var(--sl-text-sm);
}
.ez-builder__my-actions button.ez-action {
  padding: var(--ez-space-1) var(--ez-space-3);
  font-size: var(--sl-text-sm);
}
.ez-builder__my-date {
  color: var(--sl-color-gray-3);
  white-space: nowrap;
}
.ez-builder__my-actions {
  display: flex;
  gap: var(--ez-space-2);
}
@media (max-width: 40rem) {
  .ez-builder__my-item {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }
  .ez-builder__search input.ez-builder__my-name {
    grid-column: 2 / -1;
  }
  .ez-builder__my-date {
    grid-column: 2;
  }
}
.ez-builder__undo {
  font: inherit;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--sl-color-accent);
  text-decoration: underline;
  cursor: pointer;
}
/* --- Vorlagen (ESZ-171) --- */
.ez-builder__templates {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(6.25rem, 1fr));
  gap: var(--ez-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ez-builder__templates > li {
  margin: 0;
}
.ez-builder__template {
  width: 100%;
  height: 100%;
  display: grid;
  justify-items: center;
  align-content: start;
  gap: var(--ez-space-1);
  padding: var(--ez-space-2) var(--ez-space-1);
  border: 1px solid transparent;
  border-radius: var(--ez-radius);
  background: var(--ez-tint);
  color: var(--sl-color-white);
  font: inherit;
  font-size: var(--sl-text-xs);
  line-height: 1.25;
  text-align: center;
  cursor: pointer;
  transition: border-color 120ms ease;
}
.ez-builder__template:hover,
.ez-builder__template:focus-visible {
  border-color: var(--sl-color-accent);
}
.ez-builder__template-label {
  max-width: 100%;
  overflow-wrap: anywhere;
  -webkit-hyphens: auto;
  hyphens: auto;
}
/* Acht Vorlagen: vier je Reihe, das Zeichen neben dem Namen, damit keine allein übrig bleibt. */
@media (min-width: 60rem) {
  .ez-builder__row--quick .ez-builder__templates {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .ez-builder__row--quick .ez-builder__template {
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    justify-items: start;
    gap: var(--ez-space-2);
    padding: var(--ez-space-2);
    font-size: var(--sl-text-sm);
    text-align: start;
  }
}
.ez-builder__browser > summary {
  cursor: pointer;
  font-size: var(--sl-text-sm);
  color: var(--sl-color-white);
}
.ez-builder__browser > summary .ez-id {
  margin-inline-start: 0.4em;
}
.ez-builder__browser-body {
  display: grid;
  gap: var(--ez-space-3);
  margin-block-start: var(--ez-space-3);
}
.ez-builder__browser .ez-builder__chip-option .ez-id {
  color: var(--sl-color-gray-3);
}
/* --- Geführter Ablauf (ESZ-170) --- */
.ez-steps {
  display: grid;
  gap: var(--ez-space-2);
  min-width: 0;
}
/* Unter der Kopfleiste und der kleinen Vorschau; am Handy rollt die Kopfleiste mit weg. */
.ez-steps__anchor {
  min-width: 0;
  scroll-margin-block-start: 9.5rem;
}
@media (max-width: 40rem) {
  .ez-steps__anchor {
    scroll-margin-block-start: 5.5rem;
  }
}
@media (min-width: 64rem) {
  .ez-steps__anchor {
    scroll-margin-block-start: 5rem;
  }
}
.ez-steps__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  /* Immer eine Zeile: am schmalen Schirm rollt die Leiste quer, statt halbe Zeilen zu bilden. */
  grid-auto-flow: column;
  grid-auto-columns: minmax(6.25rem, 1fr);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
  gap: 1px;
  border: 1px solid var(--ez-line);
  border-radius: var(--ez-radius);
  background: var(--ez-line);
}
.ez-steps__list > li {
  margin: 0;
  display: flex;
}
.ez-steps__step {
  flex: 1;
  display: grid;
  align-content: start;
  justify-items: start;
  gap: var(--ez-space-1);
  margin: 0;
  padding: var(--ez-space-2);
  border: 0;
  border-block-end: 3px solid transparent;
  background: var(--ez-surface);
  color: var(--sl-color-gray-2);
  font: inherit;
  text-align: start;
  cursor: pointer;
  min-width: 0;
}
.ez-steps__step:hover,
.ez-steps__step:focus-visible {
  color: var(--sl-color-white);
}
.ez-steps__step--on {
  border-block-end-color: var(--sl-color-accent);
  color: var(--sl-color-white);
}
.ez-steps__number {
  flex: none;
  display: inline-grid;
  place-items: center;
  inline-size: 1.5rem;
  block-size: 1.5rem;
  border: 1px solid var(--ez-line);
  border-radius: 50%;
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
}
.ez-steps__step--set .ez-steps__number {
  border-color: var(--sl-color-accent);
  color: var(--sl-color-accent);
}
.ez-steps__step--on .ez-steps__number {
  background: var(--sl-color-accent);
  border-color: var(--sl-color-accent);
  color: var(--sl-color-black);
}
.ez-steps__text {
  display: grid;
  gap: 0.1rem;
  min-width: 0;
}
.ez-steps__text {
  inline-size: 100%;
}
.ez-steps__label {
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.3;
  overflow-wrap: anywhere;
  -webkit-hyphens: auto;
  hyphens: auto;
}
.ez-steps__summary {
  font-size: var(--sl-text-2xs);
  line-height: 1.35;
  color: var(--sl-color-gray-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ez-steps__mode {
  justify-self: end;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-3);
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}
.ez-steps__mode:hover,
.ez-steps__mode:focus-visible {
  color: var(--sl-color-white);
}
.ez-steps__panel {
  display: grid;
  gap: var(--ez-space-4);
  min-width: 0;
}
.ez-steps__panel[hidden] {
  display: none;
}
.ez-steps__nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--ez-space-3);
}
.ez-steps__next {
  margin-inline-start: auto;
  text-align: end;
}
.ez-builder__code {
  display: block;
}
.ez-builder__code > summary {
  cursor: pointer;
}
.ez-builder__code[open] > summary {
  margin-block-end: var(--ez-space-3);
}
.ez-builder__png-options .ez-builder__segments {
  flex: 1 1 auto;
}
.ez-builder__png-options {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ez-space-2) var(--ez-space-4);
}
.ez-builder__check {
  display: inline-flex;
  align-items: center;
  gap: var(--ez-space-2);
  min-height: 2.5rem;
  font-family: var(--ez-font-ui);
  font-size: 0.9375rem;
  cursor: pointer;
}
.ez-recap {
  margin: 0;
  display: grid;
}
.ez-recap__row {
  display: grid;
  grid-template-columns: minmax(7rem, 10rem) minmax(0, 1fr) auto;
  gap: var(--ez-space-3);
  align-items: baseline;
  padding-block: var(--ez-space-2);
  border-block-end: 1px solid var(--ez-line);
}
.ez-recap__row:last-child {
  border-block-end: 0;
}
.ez-recap dt {
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-3);
}
.ez-recap dd {
  margin: 0;
  min-width: 0;
  color: var(--sl-color-white);
}
.ez-recap__empty {
  color: var(--sl-color-gray-3);
}
.ez-recap__change {
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: var(--sl-text-sm);
  color: var(--sl-color-accent);
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}
/* --- Aufteilung (ESZ-183) --- */
.ez-builder__layout {
  --ez-preview-h: 15rem;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ez-space-4);
  align-items: start;
  margin-block: var(--ez-space-6);
  scroll-margin-block-start: 4.5rem;
}
.ez-builder__layout > * {
  min-width: 0;
}
.ez-builder__steps,
.ez-builder__more {
  display: grid;
  gap: var(--ez-space-4);
  min-width: 0;
}
.ez-builder__more .ez-note {
  margin-block: 0;
  max-width: none;
}
.ez-builder__more .ez-note a {
  color: var(--sl-color-text-accent);
}
/*
 * Breit: Vorschau und Mitnehmen teilen sich rechts eine Zelle über die ganze Höhe und kleben beide.
 * Die Vorschau hat dafür eine feste Höhe, die sich nach dem Fenster richtet.
 */
@media (min-width: 64rem) {
  .ez-builder__layout {
    --ez-preview-h: clamp(13rem, 42vh, 25rem);
    grid-template-columns: minmax(0, 1fr) clamp(21rem, 33vw, 28rem);
    grid-template-rows: auto auto auto 1fr;
    column-gap: var(--ez-space-6);
  }
  .ez-builder__search,
  .ez-builder__steps,
  .ez-builder__more {
    grid-column: 1;
  }
  .ez-builder__preview-slot,
  .ez-builder__output-slot {
    grid-column: 2;
    grid-row: 1 / -1;
    position: sticky;
    inset-block-start: 5rem;
  }
  .ez-builder__output-slot {
    margin-block-start: calc(var(--ez-preview-h) + var(--ez-space-4));
    inset-block-start: calc(5rem + var(--ez-preview-h) + var(--ez-space-4));
  }
}

/* --- Abschnitte --- */
.ez-builder__group {
  margin: 0;
  padding: var(--ez-space-4);
  border: 1px solid var(--ez-line);
  border-radius: var(--ez-radius);
  background: var(--ez-surface);
  display: grid;
  gap: var(--ez-space-3);
  min-width: 0;
}
.ez-builder__group-title {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--ez-space-1) var(--ez-space-3);
  font-size: var(--sl-text-base);
  line-height: 1.3;
  letter-spacing: -0.018em;
  color: var(--sl-color-white);
}
.ez-builder__group-summary {
  font-size: var(--sl-text-sm);
  font-weight: 400;
  letter-spacing: 0;
  color: var(--sl-color-gray-2);
}
.ez-builder__group-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
  gap: var(--ez-space-3) var(--ez-space-4);
}
.ez-builder__group-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ez-space-3);
  align-items: center;
}
.ez-builder__field {
  display: flex;
  flex-direction: column;
  gap: var(--ez-space-1);
  min-width: 0;
}
.ez-builder__field-label {
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-3);
}
.ez-builder__field-hint {
  margin: 0;
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-3);
  max-width: 34rem;
}
.ez-builder__field-issue {
  margin: 0;
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-white);
  max-width: 34rem;
  border-inline-start: 2px solid var(--sl-color-accent);
  padding-inline-start: var(--ez-space-2);
}

/* --- Suche --- */
.ez-builder__search-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ez-space-3);
}
.ez-builder__search-label {
  flex: 1;
  font-size: var(--sl-text-lg);
  font-weight: 600;
  color: var(--sl-color-white);
}
.ez-builder__search-bar input {
  flex: 1 1 100%;
  order: 1;
  font-size: var(--sl-text-base);
  padding: var(--ez-space-3);
  min-height: 3rem;
  border: 2px solid var(--sl-color-white);
}
.ez-builder__search--closed {
  padding: var(--ez-space-2);
}
.ez-builder__search--closed .ez-builder__search-bar {
  flex-wrap: nowrap;
}
.ez-builder__search--closed .ez-builder__search-bar input {
  flex: 1 1 0;
  order: 0;
  min-height: 2.5rem;
  padding-block: 0.4375rem;
  border: 1px solid var(--ez-line-strong);
}
@media (max-width: 40rem) {
  .ez-builder__search-reset {
    display: none;
  }
}
.ez-builder__search-body {
  display: grid;
  gap: var(--ez-space-3);
}
.ez-builder__search-body[hidden] {
  display: none;
}
.ez-builder__search-more {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ez-space-3) var(--ez-space-6);
}
.ez-builder__search-more > [open] {
  flex: 1 0 100%;
}
.ez-builder__row-head {
  display: flex;
  align-items: baseline;
  gap: var(--ez-space-4);
}
.ez-builder__row-head .ez-builder__row-label {
  flex: 1;
}
.ez-builder__quiet {
  margin: 0;
  padding: var(--ez-space-1) var(--ez-space-2);
  border: 0;
  border-radius: var(--ez-radius);
  background: none;
  color: var(--sl-color-text-accent);
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-sm);
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
}
.ez-builder__quiet strong {
  font-weight: 500;
}
.ez-builder__quiet:hover {
  background: var(--ez-tint);
}
.ez-builder__matches {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--ez-space-1);
}
.ez-builder__match {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--ez-space-3);
  padding: var(--ez-space-1) var(--ez-space-3) var(--ez-space-1) var(--ez-space-1);
  border: 1px solid var(--ez-line);
  border-radius: var(--ez-radius);
  background: transparent;
  color: var(--sl-color-white);
  font: inherit;
  font-size: var(--sl-text-sm);
  text-align: start;
  cursor: pointer;
  transition: border-color 120ms ease;
}
.ez-builder__match:hover {
  border-color: var(--sl-color-accent);
}
.ez-builder__match-title {
  flex: 1;
  min-width: 0;
}

/* --- Familien --- */
.ez-builder__families {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: var(--ez-space-2);
}
.ez-builder__family {
  display: flex;
  align-items: center;
  gap: var(--ez-space-3);
  min-width: 0;
  min-height: 3.5rem;
  padding: var(--ez-space-2);
  border: 1px solid var(--ez-line);
  border-radius: var(--ez-radius);
  background: transparent;
  color: var(--sl-color-gray-1);
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: border-color 120ms ease;
}
.ez-builder__family:hover {
  border-color: var(--sl-color-accent);
}
.ez-builder__family--on {
  border-color: var(--sl-color-accent);
  box-shadow: inset 0 0 0 1px var(--sl-color-accent);
  color: var(--sl-color-white);
}
.ez-builder__family-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.ez-builder__family-label {
  font-weight: 600;
  font-size: var(--sl-text-sm);
}
.ez-builder__family-hint {
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-3);
  overflow-wrap: anywhere;
}
.ez-builder__mini-canvas {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--ez-radius);
  padding: 4px;
  box-sizing: border-box;
}
.ez-builder__tile-placeholder {
  width: 70%;
  height: 70%;
  border: 1px dashed currentColor;
  border-radius: var(--ez-radius);
  opacity: 0.5;
}

/* --- Knöpfe einer Auswahl --- */
.ez-builder__chips-field {
  display: grid;
  gap: var(--ez-space-2);
  min-width: 0;
}
.ez-builder__chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ez-space-2);
}
.ez-builder__chip-groups {
  display: grid;
  gap: var(--ez-space-3);
}
.ez-builder__chip-group {
  display: grid;
  gap: var(--ez-space-1);
}
.ez-builder__chip-group-label {
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-3);
}
.ez-builder__chip-option {
  display: inline-flex;
  align-items: center;
  gap: 0.5em;
  min-height: 2.75rem;
  padding: 0.3em 0.75em;
  border: 1px solid var(--ez-line);
  border-radius: var(--ez-radius);
  background: transparent;
  color: var(--sl-color-gray-1);
  font: inherit;
  font-size: var(--sl-text-sm);
  text-align: start;
  cursor: pointer;
  transition: border-color 120ms ease;
}
.ez-builder__chip-option:hover {
  border-color: var(--sl-color-accent);
}
.ez-builder__chip-option--on {
  border-color: var(--sl-color-accent);
  box-shadow: inset 0 0 0 1px var(--sl-color-accent);
  color: var(--sl-color-white);
}
.ez-builder__segments {
  display: flex;
  flex-wrap: wrap;
  width: fit-content;
  max-width: 100%;
  border: 1px solid var(--ez-line);
  border-radius: var(--ez-radius);
  overflow: hidden;
}
.ez-builder__segments .ez-builder__chip-option {
  border: 0;
  border-radius: 0;
  border-inline-end: 1px solid var(--ez-line);
}
.ez-builder__segments .ez-builder__chip-option:last-child {
  border-inline-end: 0;
}
.ez-builder__segments .ez-builder__chip-option--on {
  background: var(--sl-color-accent);
  color: var(--sl-color-black);
  box-shadow: none;
}
.ez-builder__swatch {
  flex: none;
  width: 0.95em;
  height: 0.95em;
  border: 1px solid var(--sl-color-gray-3);
  border-radius: 2px;
}
.ez-builder__swatch--none {
  border-style: dashed;
  background: transparent;
}
.ez-builder__missing {
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  padding: 0 0.4em;
  border: 1px dashed var(--sl-color-gray-3);
  border-radius: var(--ez-radius);
  color: var(--sl-color-gray-2);
}
.ez-builder__blocked > summary,
.ez-builder__details > summary,
.ez-builder__more {
  cursor: pointer;
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-3);
}
.ez-builder__more {
  justify-self: start;
  padding: 0;
  border: 0;
  background: transparent;
  text-decoration: underline;
}
.ez-builder__blocked ul {
  margin: var(--ez-space-2) 0 0;
  padding-inline-start: 1.2em;
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-2);
  display: grid;
  gap: var(--ez-space-1);
}
.ez-builder__details[open] > summary {
  margin-block-end: var(--ez-space-3);
}

/* --- Fachaufgaben --- */
.ez-builder__task-tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: var(--ez-space-2);
}
.ez-builder__task {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--ez-space-1);
  min-width: 0;
  padding: var(--ez-space-2);
  border: 1px solid var(--ez-line);
  border-radius: var(--ez-radius);
  background: transparent;
  color: var(--sl-color-gray-1);
  font: inherit;
  font-size: var(--sl-text-2xs);
  line-height: 1.35;
  text-align: center;
  -webkit-hyphens: auto;
  hyphens: auto;
  overflow-wrap: anywhere;
  cursor: pointer;
  transition: border-color 120ms ease;
}
.ez-builder__task:hover {
  border-color: var(--sl-color-accent);
}
.ez-builder__chips {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ez-space-2);
  margin: 0;
  padding: 0;
}
.ez-builder__chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4em;
  min-height: 2.25rem;
  padding: 0.2em 0.6em;
  border: 1px solid var(--sl-color-accent);
  border-radius: var(--ez-radius);
  background: transparent;
  color: var(--sl-color-white);
  font: inherit;
  font-size: var(--sl-text-sm);
  cursor: pointer;
}
.ez-builder__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* --- Experte --- */
.ez-builder__expert {
  border: 1px dashed var(--sl-color-gray-4);
  border-radius: var(--ez-radius);
  background: var(--ez-surface);
}
.ez-builder__expert > summary {
  cursor: pointer;
  padding: var(--ez-space-3) var(--ez-space-4);
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-sm);
  color: var(--sl-color-white);
}
.ez-builder__expert-body {
  display: grid;
  gap: var(--ez-space-4);
  padding: var(--ez-space-4);
  border-block-start: 1px solid var(--ez-line);
}
.ez-builder__json {
  font-family: var(--ez-font-mono);
  font-size: var(--sl-text-xs);
  line-height: 1.5;
  resize: vertical;
  background: var(--sl-color-black);
}

/* --- Ergebnis --- */
.ez-builder__panel {
  display: grid;
  gap: var(--ez-space-3);
  padding: var(--ez-space-4);
  border: 1px solid var(--ez-line);
  border-radius: var(--ez-radius);
  background: var(--ez-surface);
  min-width: 0;
}
.ez-builder__preview {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: var(--ez-preview-h);
  overflow: hidden;
  border: 1px solid var(--ez-line);
  border-radius: var(--ez-radius);
  background: var(--ez-surface);
}
.ez-builder__preview-head {
  display: flex;
  align-items: center;
  gap: var(--ez-space-3);
  padding: var(--ez-space-2) var(--ez-space-2) var(--ez-space-2) var(--ez-space-4);
}
.ez-builder__preview-name {
  display: grid;
  min-width: 0;
}
.ez-builder__preview-title {
  margin: 0;
  overflow: hidden;
  font-family: var(--ez-font-ui);
  font-weight: 600;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--sl-color-white);
}
.ez-builder__preview-head .ez-builder__segments {
  margin-inline-start: auto;
}
.ez-builder__preview-head .ez-builder__segment {
  min-height: 1.75rem;
  padding-inline: var(--ez-space-2);
  font-size: var(--sl-text-xs);
}
.ez-builder__fidelity {
  display: flex;
  align-items: center;
  gap: 0.4em;
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  line-height: 1.35;
}
.ez-builder__fidelity::before {
  content: '';
  flex: none;
  inline-size: 0.5rem;
  block-size: 0.5rem;
  border: 1.5px solid currentColor;
  border-radius: 50%;
}
.ez-builder__fidelity--measured::before {
  background: currentColor;
}
.ez-builder__fidelity--measured {
  color: hsl(140, 45%, 62%);
}
.ez-builder__fidelity--derived {
  color: hsl(32, 85%, 64%);
}
.ez-builder__fidelity--simplified {
  color: hsl(212, 80%, 72%);
}
:root[data-theme='light'] .ez-builder__fidelity--measured {
  color: hsl(140, 60%, 24%);
}
:root[data-theme='light'] .ez-builder__fidelity--derived {
  color: hsl(24, 80%, 32%);
}
:root[data-theme='light'] .ez-builder__fidelity--simplified {
  color: hsl(220, 70%, 36%);
}
.ez-builder__omitted ul {
  margin: 0;
  padding-inline-start: 1.2em;
  font-size: var(--sl-text-sm);
  display: grid;
  gap: var(--ez-space-1);
}
.ez-builder__segments {
  display: flex;
  gap: 2px;
  padding: 3px;
  border-radius: var(--ez-radius);
  background: var(--ez-tint);
}
.ez-builder__segment {
  flex: 1 1 auto;
  min-height: 2.125rem;
  margin: 0;
  padding: 0 var(--ez-space-3);
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: var(--sl-color-gray-2);
  font-family: var(--ez-font-ui);
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: pointer;
}
.ez-builder__segment:hover {
  color: var(--sl-color-white);
}
.ez-builder__segment[aria-pressed='true'] {
  border-color: var(--ez-line-strong);
  background: var(--ez-surface);
  color: var(--sl-color-white);
  font-weight: 600;
}
.ez-builder__board {
  flex: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6rem;
  align-items: stretch;
  min-height: 0;
  padding: 0;
  border-width: 1px 0 0;
  border-radius: 0;
}
.ez-builder__stage {
  display: grid;
  place-items: center;
  min-width: 0;
  min-height: 0;
  padding: var(--ez-space-4);
}
.ez-builder__stage svg {
  width: 100%;
  height: 100%;
  max-width: 22rem;
  min-height: 0;
}
.ez-builder__stage--void {
  flex: 1;
  border-block-start: 1px solid var(--ez-line);
  text-align: center;
}
.ez-builder__stage--void p {
  margin: 0;
  font-size: var(--sl-text-sm);
  color: var(--sl-color-gray-2);
  max-width: 28ch;
}
.ez-builder__sizes {
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
  align-items: center;
  border-inline-start: 1px solid color-mix(in srgb, currentColor 16%, transparent);
}
.ez-builder__mini {
  display: grid;
  justify-items: center;
  gap: var(--ez-space-1);
  margin: 0;
}
.ez-builder__size {
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  font-variant-numeric: tabular-nums;
  color: currentColor;
  opacity: 0.75;
}
.ez-builder__download {
  align-items: center;
  width: 100%;
}
.ez-builder__panel-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ez-space-2);
}
.ez-builder__panel-actions[data-columns='3'] {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.ez-builder .ez-builder__panel-actions button.ez-action {
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: var(--ez-space-2) var(--ez-space-1);
  text-align: center;
}
.ez-builder__panel-actions .ez-action strong {
  font-size: var(--sl-text-sm);
  font-weight: 600;
}

/* --- Kleine Vorschau beim Rollen --- */
.ez-builder__dock {
  position: sticky;
  inset-block-start: 4rem;
  z-index: 4;
  height: 0;
}
.ez-builder__dock-bar {
  display: flex;
  align-items: center;
  gap: var(--ez-space-3);
  margin-inline: calc(-1 * var(--ez-shell-pad));
  padding: var(--ez-space-2) var(--ez-shell-pad);
  border-block-end: 1px solid var(--ez-line);
  background: var(--ez-surface);
  visibility: hidden;
  transform: translateY(-0.5rem);
  opacity: 0;
  transition:
    opacity 120ms ease,
    transform 120ms ease,
    visibility 0s 120ms;
}
.ez-builder__dock[data-shown] .ez-builder__dock-bar {
  visibility: visible;
  transform: none;
  opacity: 1;
  transition-delay: 0s;
}
.ez-builder__dock-sign {
  flex: none;
  box-sizing: border-box;
  inline-size: 5rem;
  block-size: 3.5rem;
  padding: var(--ez-space-1);
}
.ez-builder__dock-sign svg {
  width: 100%;
  height: 100%;
}
.ez-builder__dock-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-family: var(--ez-font-ui);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--sl-color-white);
}
.ez-builder .ez-builder__dock-take {
  padding-block: var(--ez-space-2);
}
@media (max-width: 40rem) {
  .ez-builder__dock {
    inset-block-start: 0;
  }
}
@media (min-width: 64rem) {
  .ez-builder__dock {
    display: none;
  }
}
/* .ez-action ist in theme.css für Verweise gebaut; als Knopf braucht es die Grundwerte. */
.ez-builder button.ez-action {
  font: inherit;
  cursor: pointer;
  text-align: start;
}
.ez-builder button.ez-action:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.ez-builder__panel-note {
  margin: 0;
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-3);
}
.ez-builder__panel-note--error {
  color: var(--sl-color-white);
  border-inline-start: 3px solid var(--sl-color-accent);
  padding-inline-start: var(--ez-space-2);
}
.ez-builder__issue-message {
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-2);
  margin-block: var(--ez-space-2) var(--ez-space-1);
}
.ez-builder__derived-list {
  margin: 0;
  padding-inline-start: 1.2em;
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-2);
}
/* Die Seite steht außerhalb von Starlight; Code bekommt deshalb eigene Grundwerte. */
/* Ein Rasterkind wächst sonst mit der längsten Codezeile über das Panel hinaus. */
.ez-builder__code,
.ez-builder__code > [role='tabpanel'] {
  min-width: 0;
}
.ez-builder__pre {
  max-width: 100%;
  max-height: 26rem;
  overflow: auto;
  font-size: var(--sl-text-xs);
  font-family: var(--ez-font-mono);
  margin: 0 0 var(--ez-space-2);
  padding: var(--ez-space-3);
  border: 1px solid var(--ez-line);
  border-radius: var(--ez-radius);
  background: var(--sl-color-black);
  color: var(--sl-color-white);
}

/* --- Codebeispiele --- */
.ez-builder__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ez-space-2);
  margin-block-end: var(--ez-space-2);
}
.ez-builder__tab {
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  padding: 0.35em 0.7em;
  border: 1px solid var(--ez-line);
  border-radius: var(--ez-radius);
  background: transparent;
  color: var(--sl-color-gray-2);
  cursor: pointer;
}
.ez-builder__tab--active {
  border-color: var(--sl-color-accent);
  color: var(--sl-color-white);
}
.ez-builder__copy {
  display: inline-flex;
  align-items: center;
  gap: var(--ez-space-3);
}
.ez-builder__copy-note {
  font-family: var(--ez-font-ui);
  font-size: var(--sl-text-2xs);
  color: var(--sl-color-gray-3);
}

/* --- Fokus und Bewegung --- */
.ez-builder button:focus-visible,
.ez-builder select:focus-visible,
.ez-builder input:focus-visible,
.ez-builder textarea:focus-visible,
.ez-builder summary:focus-visible,
.ez-builder a:focus-visible {
  outline: 2px solid var(--sl-color-accent);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .ez-builder__dock-bar,
  .ez-builder__family,
  .ez-builder__chip-option,
  .ez-builder__task,
  .ez-builder__match,
  .ez-builder__template {
    transition: none;
  }
}
`;
