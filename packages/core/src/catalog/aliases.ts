/**
 * Umbenannte Katalog-IDs: alte ID → neue ID (ESZ-163). Katalog-IDs sind öffentliche API; wer eine
 * ID umbenennt, trägt die alte hier ein und lässt sie in `packages/core/catalog-ids.json` stehen, damit
 * gespeicherte Zeichen weiter auflösen. Entfernen nur mit einem Major.
 */
export const CATALOG_ALIASES: Readonly<Record<string, string>> = Object.freeze({});
