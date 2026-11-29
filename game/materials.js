// materials.js — every buildable material and tool in the sandbox:
// what it looks like, how strong it is, what it costs to place.
export const MATERIALS = {
  wood: {
    label: 'Wood Beam',
    color: '#b07a3e',
    edge: '#7d5222',
    width: 7,
    breakStrain: 0.28,
    cost: 1,
    hint: 'Drag between two points to span a beam',
  },
  steel: {
    label: 'Steel Beam',
    color: '#9fb0c0',
    edge: '#5f6d7d',
    width: 5,
    breakStrain: 0.7,
    cost: 2,
    hint: 'Drag between two points — strong, heavy, hard to break',
  },
  rope: {
    label: 'Rope',
    color: '#d8c08a',
    edge: '#8a7648',
    width: 2,
    breakStrain: 0.45,
    cost: 1,
    tensionOnly: true,
    hint: 'Drag between two points — pulls only, never pushes',
  },
  wheel: {
    label: 'Wheel',
    color: '#2e2e34',
    edge: '#17171b',
    width: 4,
    cost: 2,
    hint: 'Click to drop a wheel; it links to the nearest joint',
  },
  balloon: {
    label: 'Balloon',
    color: '#e4572e',
    edge: '#a83218',
    width: 2,
    cost: 2,
    hint: 'Click to float a balloon; it lifts what it is tied to',
  },
  thruster: {
    label: 'Thruster',
    color: '#f2a541',
    edge: '#b96f12',
    width: 4,
    cost: 3,
    hint: 'Click to bolt on a thruster; hold T or press Play to fire it',
  },
  weight: {
    label: 'Weight',
    color: '#4a4a55',
    edge: '#26262e',
    width: 5,
    cost: 1,
    hint: 'Click to hang a heavy iron weight from the nearest joint',
  },
  anchor: {
    label: 'Anchor Point',
    color: '#e8c832',
    edge: '#9a7d0a',
    width: 4,
    cost: 0,
    hint: 'Click to pin a fixed anchor into the world',
  },
};

// The toolbar, in the order it is drawn: build tools, then spawn tools,
// then world tools. `kind` tells tools.js how a click behaves.
export const TOOL_LIST = [
  { id: 'wood', kind: 'beam', label: 'Wood', key: '1' },
  { id: 'steel', kind: 'beam', label: 'Steel', key: '2' },
  { id: 'rope', kind: 'beam', label: 'Rope', key: '3' },
  { id: 'wheel', kind: 'spawn', label: 'Wheel', key: '4' },
  { id: 'balloon', kind: 'spawn', label: 'Balloon', key: '5' },
  { id: 'thruster', kind: 'spawn', label: 'Thruster', key: '6' },
  { id: 'weight', kind: 'spawn', label: 'Weight', key: '7' },
  { id: 'anchor', kind: 'spawn', label: 'Anchor', key: '8' },
  { id: 'delete', kind: 'delete', label: 'Delete', key: 'D' },
  { id: 'grab', kind: 'grab', label: 'Grab', key: 'G' },
];

// Distinct palette per material, used by the renderer for joints and parts.
export const MATERIAL_COLORS = {
  wood: '#b07a3e',
  steel: '#9fb0c0',
  rope: '#d8c08a',
  wheel: '#2e2e34',
  balloon: '#e4572e',
  thruster: '#f2a541',
  weight: '#4a4a55',
  anchor: '#e8c832',
};
