import { UnitDefinition, UnitFilter } from './types';
import { UNITS } from './units';

/**
 * Árbol de navegación del curso, derivado 100% de `src/data/units/`.
 * Añadir una Unidad 3 en `UNITS` la incorpora automáticamente al menú.
 */

export type StudySubView = 'verbs' | 'pronouns' | 'rules' | 'vocab';

export interface StudyNavTarget {
  id: string;
  unitId: UnitFilter;
  targetSubView?: StudySubView;
  anchorId?: string;
  cardId?: string;
}

export interface StudyTopicNode extends StudyNavTarget {
  label: string;
  /** Tema "principal" de una sub-pestaña: se resalta al estar en ella sin tema elegido. */
  isSectionRoot?: boolean;
}

export interface StudyUnitBranch {
  unit: UnitDefinition;
  topics: StudyTopicNode[];
}

export function buildUnitTopics(unit: UnitDefinition): StudyTopicNode[] {
  const topics: StudyTopicNode[] = [];

  if (unit.verbs && unit.verbs.length > 0) {
    topics.push({
      id: `${unit.id}:verbs`,
      label: `Verbos (${unit.verbs.length})`,
      unitId: unit.id,
      targetSubView: 'verbs',
      anchorId: 'study-section-verbs',
      isSectionRoot: true,
    });
  }

  if (unit.pronounMatrix) {
    topics.push({
      id: `${unit.id}:pronouns`,
      label: 'Matriz de Pronombres',
      unitId: unit.id,
      targetSubView: 'pronouns',
      anchorId: 'study-section-pronouns',
      isSectionRoot: true,
    });
  }

  for (const card of unit.cheatSheet) {
    topics.push({
      id: `${unit.id}:card:${card.id}`,
      label: `${card.number}. ${card.title}`,
      unitId: unit.id,
      targetSubView: 'rules',
      anchorId: `grammar-card-${card.id}`,
      cardId: card.id,
    });
  }

  if (unit.gappedReading) {
    topics.push({
      id: `${unit.id}:gapped:${unit.gappedReading.id}`,
      label: 'Lectura con Huecos',
      unitId: unit.id,
      targetSubView: 'rules',
      anchorId: `gapped-section-${unit.gappedReading.id}`,
    });
  }

  if (unit.penfriendModel) {
    topics.push({
      id: `${unit.id}:penfriend`,
      label: 'Writing: Modelo Penfriend',
      unitId: unit.id,
      targetSubView: 'rules',
      anchorId: `penfriend-model-${unit.id}`,
    });
  }

  if (unit.readings && unit.readings.length > 0) {
    topics.push({
      id: `${unit.id}:readings`,
      label: `Lecturas (${unit.readings.length})`,
      unitId: unit.id,
      targetSubView: 'rules',
      anchorId: 'readings-section',
    });
  }

  if ((unit.alphabet && unit.alphabet.length > 0) || (unit.symbols && unit.symbols.length > 0)) {
    topics.push({
      id: `${unit.id}:alphabet`,
      label: 'Abecedario y Símbolos',
      unitId: unit.id,
      targetSubView: 'vocab',
      anchorId: 'alphabet-section',
    });
  }

  if (unit.vocabulary && unit.vocabulary.length > 0) {
    topics.push({
      id: `${unit.id}:vocab`,
      label: `Vocabulario (${unit.vocabulary.length})`,
      unitId: unit.id,
      targetSubView: 'vocab',
      anchorId: 'vocab-section',
    });
  }

  return topics;
}

export const STUDY_BRANCHES: StudyUnitBranch[] = UNITS.map((unit) => ({
  unit,
  topics: buildUnitTopics(unit),
}));

export const ALL_COURSE_TARGET: StudyNavTarget = { id: 'all', unitId: 'all' };

export function getInitialOpenCards(): Record<string, boolean> {
  const open: Record<string, boolean> = {};
  for (const unit of UNITS) {
    for (const card of unit.cheatSheet) {
      if (card.defaultOpen) open[card.id] = true;
    }
  }
  return open;
}
