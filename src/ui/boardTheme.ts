import type { BoardTheme } from '../game/settings';
import { appStore } from '../state/app';
import { useStore } from '../state/store';

/**
 * Board colours per theme. Every theme keeps given digits, player entries, matches,
 * errors and hints distinguishable from each other and readable on their cell colour.
 */
export const BOARD_PALETTES = {
  charcoal: {
    frame: '#E3E4E3', line: '#666461', cell: '#141414', alternate: '#191919',
    peer: '#302D28', match: '#1A2C48', selected: '#F3C752', selection: '#FFF0A7',
    selectedText: '#21190D', selectedError: '#61152B', text: '#F5F3EF', entry: '#CDCFD3',
    matchText: '#B9D9FF', notes: '#BEB9B0', error: '#FF9BA9', errorCell: '#421F28',
    hintCell: '#322C44', hint: '#D0B8FA',
  },
  light: {
    frame: '#0B1440', line: '#A9ABBC', cell: '#FFFCF5', alternate: '#FBF3E6',
    peer: '#E7EEFD', match: '#C7DFFC', selected: '#1D4ADA', selection: '#0B1440',
    selectedText: '#FFFFFF', selectedError: '#FFD3CC', text: '#0B1440', entry: '#1D4ADA',
    matchText: '#0B2F8F', notes: '#5B6283', error: '#B3261E', errorCell: '#FDE1DC',
    hintCell: '#EAE2FB', hint: '#5B34C2',
  },
  contrast: {
    frame: '#FFFFFF', line: '#A6A6A6', cell: '#000000', alternate: '#101010',
    peer: '#343434', match: '#002852', selected: '#FFE500', selection: '#161600',
    selectedText: '#000000', selectedError: '#82001B', text: '#FFFFFF', entry: '#92E9FF',
    matchText: '#B4F2FF', notes: '#EEEEEE', error: '#FFB4C1', errorCell: '#420015',
    hintCell: '#301746', hint: '#F5CAFF',
  },
  midnight: {
    frame: '#0A1233', line: '#4257A3', cell: '#16286B', alternate: '#1B2F7A',
    peer: '#263D94', match: '#3460D6', selected: '#FFC64A', selection: '#FFF0B8',
    selectedText: '#1A1405', selectedError: '#8A1230', text: '#FFFFFF', entry: '#A9C8FF',
    matchText: '#FFFFFF', notes: '#B9C6EE', error: '#FFA3B4', errorCell: '#5A1F45',
    hintCell: '#44358C', hint: '#DDCEFF',
  },
  forest: {
    frame: '#0D2A17', line: '#4C8F60', cell: '#1E6B3A', alternate: '#237543',
    peer: '#2E8A54', match: '#168E79', selected: '#FFD45E', selection: '#FFF3C4',
    selectedText: '#1A1405', selectedError: '#8A1230', text: '#FFFFFF', entry: '#C9F5C4',
    matchText: '#FFFFFF', notes: '#BFE3C6', error: '#FFC2C8', errorCell: '#6A2A35',
    hintCell: '#3D4F86', hint: '#DCE4FF',
  },
  ocean: {
    frame: '#0A2C33', line: '#4C9BA6', cell: '#167482', alternate: '#1A7F8E',
    peer: '#2393A3', match: '#1B62AA', selected: '#FFD45E', selection: '#FFF3C4',
    selectedText: '#1A1405', selectedError: '#8A1230', text: '#FFFFFF', entry: '#C6F4FA',
    matchText: '#FFFFFF', notes: '#BEE5EA', error: '#FFC6CC', errorCell: '#6A2E3C',
    hintCell: '#3C4C8C', hint: '#DDE3FF',
  },
  lavender: {
    frame: '#3A2A6B', line: '#A99AD6', cell: '#F0E9FD', alternate: '#E6DCFA',
    peer: '#D9CCF5', match: '#C9DCFB', selected: '#7A4DD4', selection: '#2A1A57',
    selectedText: '#FFFFFF', selectedError: '#FFD3CC', text: '#22184A', entry: '#5A35B8',
    matchText: '#16307A', notes: '#6A5E94', error: '#B3261E', errorCell: '#FBDDE0',
    hintCell: '#FDEBC4', hint: '#8A4B00',
  },
  rose: {
    frame: '#7A2A45', line: '#E3A3B4', cell: '#FDE7EC', alternate: '#FAD9E1',
    peer: '#F6C8D4', match: '#D5DDFB', selected: '#D8436E', selection: '#5A1230',
    selectedText: '#FFFFFF', selectedError: '#FFE0A8', text: '#3D1424', entry: '#B02A56',
    matchText: '#1D3478', notes: '#8A5868', error: '#A31515', errorCell: '#FFD3C2',
    hintCell: '#FDEBC4', hint: '#8A4B00',
  },
  sunset: {
    frame: '#8A3F10', line: '#EDB98A', cell: '#FFE9D2', alternate: '#FFDDBB',
    peer: '#FDCFA2', match: '#D7E0FB', selected: '#F27C16', selection: '#5A2A05',
    selectedText: '#FFFFFF', selectedError: '#5A0A1E', text: '#3D2008', entry: '#B4520A',
    matchText: '#1D3478', notes: '#8A6548', error: '#B3261E', errorCell: '#FBD3D0',
    hintCell: '#E8E0FB', hint: '#5B3C96',
  },
  slate: {
    frame: '#2F3E55', line: '#9EB0C6', cell: '#EEF3F9', alternate: '#E2EAF3',
    peer: '#D3DFEC', match: '#C4D9FA', selected: '#3E6FB8', selection: '#14294A',
    selectedText: '#FFFFFF', selectedError: '#FFD3CC', text: '#1C2A3D', entry: '#2459A6',
    matchText: '#12357A', notes: '#5B6B80', error: '#B3261E', errorCell: '#FBDDE0',
    hintCell: '#FDEBC4', hint: '#8A4B00',
  },
  sand: {
    frame: '#4A3F2F', line: '#A3947C', cell: '#FBF5E9', alternate: '#F3EAD8',
    peer: '#EBDDBF', match: '#D5E6F7', selected: '#F2B84B', selection: '#6B4300',
    selectedText: '#231703', selectedError: '#7F1632', text: '#2E2618', entry: '#1F5A8A',
    matchText: '#17406F', notes: '#6A5B45', error: '#8A2440', errorCell: '#F8DFE3',
    hintCell: '#E9E0F7', hint: '#5F3F8F',
  },
  mint: {
    frame: '#27433A', line: '#86A398', cell: '#F7FCF9', alternate: '#EAF5EF',
    peer: '#D5EBDF', match: '#D3E6FA', selected: '#7ED6A5', selection: '#0F4A2C',
    selectedText: '#06261A', selectedError: '#7F1632', text: '#1C2B25', entry: '#1B5E86',
    matchText: '#153F70', notes: '#4F6359', error: '#8A2440', errorCell: '#FADFE4',
    hintCell: '#EAE2F9', hint: '#5E3E90',
  },
  amber: {
    frame: '#6B4A0E', line: '#D9B86A', cell: '#FFF6DC', alternate: '#FCEBC0',
    peer: '#F7DFA0', match: '#D6E4FA', selected: '#E39A12', selection: '#4A3000',
    selectedText: '#231703', selectedError: '#7F1632', text: '#3A2A08', entry: '#1F5A8A',
    matchText: '#17406F', notes: '#7A6436', error: '#A31515', errorCell: '#FBD9D3',
    hintCell: '#E9E0F7', hint: '#5F3F8F',
  },
  arctic: {
    frame: '#1D4A6B', line: '#93BBD6', cell: '#F2FAFF', alternate: '#E3F2FB',
    peer: '#CFE7F6', match: '#BFD7FA', selected: '#2A8CC9', selection: '#0C3350',
    selectedText: '#FFFFFF', selectedError: '#FFD3CC', text: '#12314A', entry: '#1763A6',
    matchText: '#0F3A7A', notes: '#4F6F86', error: '#B3261E', errorCell: '#FBDDE0',
    hintCell: '#FDEBC4', hint: '#8A4B00',
  },
  sakura: {
    frame: '#8A3B5E', line: '#E8AFC6', cell: '#FFF0F5', alternate: '#FDE1EB',
    peer: '#F9CFDF', match: '#D9E0FB', selected: '#E0568C', selection: '#5E1838',
    selectedText: '#FFFFFF', selectedError: '#FFE0A8', text: '#42162B', entry: '#A8327A',
    matchText: '#1D3478', notes: '#8C5C72', error: '#A31515', errorCell: '#FFD6C6',
    hintCell: '#E3F1DC', hint: '#2F6B2A',
  },
  emerald: {
    frame: '#06281C', line: '#3F8C6C', cell: '#0F5A40', alternate: '#12654A',
    peer: '#1B7A5A', match: '#0E7F86', selected: '#F6C453', selection: '#FFF0BE',
    selectedText: '#1A1405', selectedError: '#8A1230', text: '#FFFFFF', entry: '#BFF3D6',
    matchText: '#FFFFFF', notes: '#B5DEC9', error: '#FFC2C8', errorCell: '#6A2A35',
    hintCell: '#3D4F86', hint: '#DCE4FF',
  },
  royal: {
    frame: '#1C0F3D', line: '#6A55B0', cell: '#35207A', alternate: '#3C2688',
    peer: '#4A32A0', match: '#5A48D0', selected: '#FFC64A', selection: '#FFF0B8',
    selectedText: '#1A1405', selectedError: '#8A1230', text: '#FFFFFF', entry: '#E3C9FF',
    matchText: '#FFFFFF', notes: '#C9BDEE', error: '#FFA3B4', errorCell: '#6A2550',
    hintCell: '#1F5F6B', hint: '#C9F4FA',
  },
  aurora: {
    frame: '#050B1F', line: '#2F6F7F', cell: '#0B2A3A', alternate: '#0E3346',
    peer: '#154A5E', match: '#4B3FA8', selected: '#7CF0C0', selection: '#E6FFF4',
    selectedText: '#06261A', selectedError: '#7F1632', text: '#F2FBFF', entry: '#9BE8F5',
    matchText: '#FFFFFF', notes: '#A9CFDA', error: '#FFA9B8', errorCell: '#5A2140',
    hintCell: '#3A2F7A', hint: '#D9CCFF',
  },
} satisfies Record<BoardTheme, Record<string, string>>;

export type BoardPalette = (typeof BOARD_PALETTES)[BoardTheme];

export const BOARD_THEME_NAMES: Record<BoardTheme, string> = {
  charcoal: 'Charcoal & gold',
  light: 'Light',
  contrast: 'High contrast',
  midnight: 'Midnight',
  forest: 'Forest',
  ocean: 'Ocean',
  lavender: 'Lavender',
  rose: 'Rose',
  sunset: 'Sunset',
  slate: 'Slate',
  sand: 'Sand',
  mint: 'Mint',
  amber: 'Amber',
  arctic: 'Arctic',
  sakura: 'Sakura',
  emerald: 'Emerald',
  royal: 'Royal',
  aurora: 'Aurora',
};

export function useBoardPalette(): BoardPalette {
  return BOARD_PALETTES[useStore(appStore, (s) => s.settings.boardTheme)];
}
