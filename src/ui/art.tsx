/**
 * The game's illustrations, drawn from plain views so they stay sharp at every screen
 * size and need no image files. Each takes a `size` in dp and scales every part from it.
 * They are decoration only: all are hidden from screen readers by their callers or here.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Text as SystemText, type StyleProp, View, type ViewStyle } from 'react-native';

import type { VariantMode } from '../game/variantGuides';
import { Text } from './Text';
import { colors } from './theme';

interface ArtProps {
  size: number;
  style?: StyleProp<ViewStyle>;
}

const HIDDEN = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants', pointerEvents: 'none' } as const;
const SOFT_SHADOW = '0 2px 4px rgba(28, 45, 100, 0.2)';

const TILE_TONES = {
  white: { top: '#FFFFFF', bottom: '#E9EEF8', edge: '#B9C5E0', ink: colors.text },
  sky: { top: '#D6E2FC', bottom: '#AFC6F8', edge: '#7E9FE8', ink: colors.text },
  blue: { top: '#4573F2', bottom: '#1D4ADA', edge: '#1236A8', ink: colors.onAccent },
};

interface TileProps extends ArtProps {
  digit?: number | string;
  tone?: keyof typeof TILE_TONES;
  rotate?: number;
}

/** The metal of a coin: pale blue, with a royal blue rim. */
const COIN = { light: '#E3EBFE', face: '#B4C9F8', deep: '#86A6F2', edge: '#1F47C4' };

/** A coin seen face on, for a balance or a price. */
export function CoinIcon({ size, style }: ArtProps) {
  return (
    <View {...HIDDEN} style={[{
      width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
      backgroundColor: COIN.face, backgroundImage: `linear-gradient(160deg, ${COIN.light}, ${COIN.deep})`,
      borderWidth: Math.max(1, size * 0.08), borderColor: COIN.edge,
    }, style]}>
      <View style={{ width: size * 0.46, height: size * 0.46, borderRadius: size * 0.1, borderWidth: Math.max(1, size * 0.07), borderColor: COIN.edge }} />
    </View>
  );
}

/** A coin stamped with a small Sudoku grid, leaning on a pile of coins: the picture beside the balance. */
export function CoinStack({ size, style }: ArtProps) {
  const coin = size * 0.68;
  const grid = coin * 0.5;
  const pile = (bottom: number, left: number) => (
    <View style={{
      position: 'absolute', left, bottom, width: size * 0.56, height: size * 0.17, borderRadius: size * 0.085,
      backgroundColor: COIN.face, backgroundImage: `linear-gradient(180deg, ${COIN.light}, ${COIN.deep})`,
      borderBottomWidth: size * 0.045, borderBottomColor: COIN.edge,
    }} />
  );
  return (
    <View {...HIDDEN} style={[{ width: size, height: size * 0.84 }, style]}>
      {pile(size * 0.04, size * 0.42)}
      {pile(size * 0.18, size * 0.44)}
      {pile(size * 0.32, size * 0.4)}
      {pile(size * 0.46, size * 0.43)}
      <View style={{
        position: 'absolute', left: 0, bottom: 0, width: coin, height: coin, borderRadius: coin / 2, alignItems: 'center', justifyContent: 'center',
        backgroundColor: COIN.face, backgroundImage: `linear-gradient(150deg, ${COIN.light}, ${COIN.deep})`,
        borderWidth: coin * 0.06, borderColor: COIN.edge, boxShadow: '0 4px 8px rgba(6, 20, 70, 0.35)',
      }}>
        <View style={{ width: grid, height: grid, borderRadius: grid * 0.14, borderWidth: Math.max(1.5, grid * 0.06), borderColor: COIN.edge }}>
          {[1, 2].map((line) => [
            <View key={`v${line}`} style={{ position: 'absolute', left: `${line * 33.33}%`, top: 0, bottom: 0, width: Math.max(1, grid * 0.04), backgroundColor: COIN.edge }} />,
            <View key={`h${line}`} style={{ position: 'absolute', top: `${line * 33.33}%`, left: 0, right: 0, height: Math.max(1, grid * 0.04), backgroundColor: COIN.edge }} />,
          ])}
        </View>
      </View>
    </View>
  );
}

/** A raised number tile. */
export function Tile({ digit, size, tone = 'white', rotate = 0, style }: TileProps) {
  const { top, bottom, edge, ink } = TILE_TONES[tone];
  return (
    <View
      {...HIDDEN}
      style={[{
        width: size, height: size, borderRadius: size * 0.24, alignItems: 'center', justifyContent: 'center',
        backgroundColor: bottom, backgroundImage: `linear-gradient(180deg, ${top}, ${bottom})`,
        borderBottomWidth: Math.max(2, size * 0.09), borderBottomColor: edge,
        transform: [{ rotate: `${rotate}deg` }], boxShadow: SOFT_SHADOW,
      }, style]}>
      {digit !== undefined && (
        <Text allowFontScaling={false} style={{ fontSize: size * 0.58, lineHeight: size * 0.72, fontWeight: '700', color: ink, includeFontPadding: false }}>
          {digit}
        </Text>
      )}
    </View>
  );
}

const PAWN_TONES = {
  blue: ['#4573F2', '#1B45C8'],
  steel: ['#B5C0DA', '#7F8DB3'],
  sky: ['#C3D5FB', '#8CABF3'],
  navy: ['#33448C', '#0B1440'],
  white: ['#FFFFFF', '#CDD6EA'],
} as const;

interface PawnProps extends ArtProps {
  color?: keyof typeof PAWN_TONES;
}

/** A game piece: round head, bell body and a flat base. */
export function Pawn({ color = 'blue', size, style }: PawnProps) {
  const [light, dark] = PAWN_TONES[color];
  const fill = { backgroundColor: dark, backgroundImage: `linear-gradient(150deg, ${light}, ${dark})` };
  return (
    <View {...HIDDEN} style={[{ width: size * 0.72, height: size, alignItems: 'center', justifyContent: 'flex-end' }, style]}>
      <View style={[{ position: 'absolute', top: 0, width: size * 0.42, height: size * 0.42, borderRadius: size * 0.21 }, fill]} />
      <View style={[{
        width: size * 0.5, height: size * 0.56, marginBottom: -size * 0.09,
        borderTopLeftRadius: size * 0.24, borderTopRightRadius: size * 0.24,
        borderBottomLeftRadius: size * 0.05, borderBottomRightRadius: size * 0.05,
      }, fill]} />
      <View style={[{ width: size * 0.72, height: size * 0.2, borderRadius: size * 0.1 }, fill]} />
    </View>
  );
}

/** A few short strokes fanning out, as if something just lit up. */
export function Rays({ size, color = colors.accent, flip, style }: ArtProps & { color?: string; flip?: boolean }) {
  const stroke = { position: 'absolute' as const, width: size * 0.42, height: Math.max(3, size * 0.12), borderRadius: size * 0.06, backgroundColor: color };
  return (
    <View {...HIDDEN} style={[{ width: size, height: size, transform: [{ scaleX: flip ? -1 : 1 }] }, style]}>
      <View style={[stroke, { top: size * 0.08, left: size * 0.34, transform: [{ rotate: '-58deg' }] }]} />
      <View style={[stroke, { top: size * 0.42, left: size * 0.06, transform: [{ rotate: '-20deg' }] }]} />
      <View style={[stroke, { top: size * 0.78, left: size * 0.12, transform: [{ rotate: '14deg' }] }]} />
    </View>
  );
}

/** A clump of blue leaves for the corner of a banner. */
export function Bush({ size, style }: ArtProps) {
  const leaf = (width: number, left: number, bottom: number, tone: string) => (
    <View style={{ position: 'absolute', left, bottom, width, height: width, borderRadius: width / 2, backgroundColor: tone }} />
  );
  return (
    <View {...HIDDEN} style={[{ width: size, height: size * 0.62 }, style]}>
      {leaf(size * 0.5, size * 0.42, -size * 0.2, '#2C5CDB')}
      {leaf(size * 0.56, 0, -size * 0.26, '#3F6FE8')}
      {leaf(size * 0.44, size * 0.26, size * 0.02, '#5C87F0')}
    </View>
  );
}

/** A leaf, for the grey-blue sprigs behind the puzzle block. */
function Leaf({ size, rotate, style }: ArtProps & { rotate: number }) {
  return (
    <View style={[{
      position: 'absolute', width: size, height: size * 0.5, backgroundColor: '#A7B5D4',
      backgroundImage: 'linear-gradient(160deg, #C4CFE6, #93A3C8)',
      borderTopLeftRadius: size, borderBottomRightRadius: size, borderTopRightRadius: size * 0.1, borderBottomLeftRadius: size * 0.1,
      transform: [{ rotate: `${rotate}deg` }],
    }, style]} />
  );
}

/** Three leaves growing from one point, for the foot of a picture. */
export function Sprig({ size, style }: ArtProps) {
  // Each blade leans at `angle` degrees from the ground; a leaf's own long axis already rises 26.6 degrees.
  const blade = (angle: number, length: number) => {
    const reach = length * 0.5;
    const radians = (angle * Math.PI) / 180;
    return (
      <Leaf size={length} rotate={26.6 - angle}
        style={{ left: size / 2 + Math.cos(radians) * reach - length / 2, top: size * 0.82 - Math.sin(radians) * reach - length / 4 }} />
    );
  };
  return (
    <View {...HIDDEN} style={[{ width: size, height: size * 0.82 }, style]}>
      {blade(140, size * 0.56)}
      {blade(40, size * 0.6)}
      {blade(92, size * 0.74)}
    </View>
  );
}

/** A grey-blue stopwatch with a royal blue hand. */
export function Stopwatch({ size, style }: ArtProps) {
  const ring = size * 0.84;
  const face = ring * 0.72;
  const tick = { position: 'absolute' as const, backgroundColor: colors.text, borderRadius: ring * 0.02 };
  const casing = { backgroundColor: '#5E6E9C', backgroundImage: 'linear-gradient(160deg, #8898C2, #46557F)' };
  return (
    <View {...HIDDEN} style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }, style]}>
      <View style={[{ position: 'absolute', top: 0, width: size * 0.26, height: size * 0.1, borderRadius: size * 0.04 }, casing]} />
      <View style={{ position: 'absolute', top: size * 0.08, width: size * 0.1, height: size * 0.1, backgroundColor: '#46557F' }} />
      <View style={[{ position: 'absolute', top: size * 0.17, right: size * 0.08, width: size * 0.16, height: size * 0.09, borderRadius: size * 0.03, transform: [{ rotate: '42deg' }] }, casing]} />
      <View style={[{ width: ring, height: ring, borderRadius: ring / 2, alignItems: 'center', justifyContent: 'center', boxShadow: SOFT_SHADOW }, casing]}>
        <View style={{ width: face, height: face, borderRadius: face / 2, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <View style={[tick, { top: face * 0.08, width: face * 0.05, height: face * 0.13 }]} />
          <View style={[tick, { bottom: face * 0.08, width: face * 0.05, height: face * 0.13 }]} />
          <View style={[tick, { left: face * 0.08, width: face * 0.13, height: face * 0.05 }]} />
          <View style={[tick, { right: face * 0.08, width: face * 0.13, height: face * 0.05 }]} />
          <View style={{
            position: 'absolute', bottom: '50%', width: face * 0.09, height: face * 0.36, borderRadius: face * 0.05,
            backgroundColor: colors.accent, transformOrigin: 'bottom', transform: [{ rotate: '42deg' }],
          }} />
          <View style={{ width: face * 0.16, height: face * 0.16, borderRadius: face * 0.08, backgroundColor: colors.accent }} />
        </View>
      </View>
    </View>
  );
}

const CALENDAR_TONES = {
  blue: { frame: '#2452CF', head: '#2452CF', headImage: 'linear-gradient(180deg, #3C68EA, #2452CF)', pick: '#0B1440', ring: '#E9EEF9', ringEdge: '#8C9BC4', rings: [0.2, 0.465, 0.73] },
  desk: { frame: '#C6D1E8', head: '#2452CF', headImage: 'linear-gradient(180deg, #3C68EA, #2452CF)', pick: '#1D4ADA', ring: '#3A4775', ringEdge: '#1B2552', rings: [0.24, 0.69] },
};

/** A desk calendar with one day picked out. */
export function CalendarArt({ size, tone = 'blue', style }: ArtProps & { tone?: keyof typeof CALENDAR_TONES }) {
  const height = size * 0.84;
  const { frame, head, headImage, pick, ring, ringEdge, rings } = CALENDAR_TONES[tone];
  const cells = Array.from({ length: 12 }, (_, index) => index);
  return (
    <View {...HIDDEN} style={[{ width: size, height: height + size * 0.09 }, style]}>
      <View style={{
        position: 'absolute', bottom: 0, width: size, height, borderRadius: size * 0.13, overflow: 'hidden',
        backgroundColor: '#FFFFFF', borderWidth: Math.max(2, size * 0.035), borderColor: frame, boxShadow: SOFT_SHADOW,
      }}>
        <View style={{ height: height * 0.24, backgroundColor: head, backgroundImage: headImage }} />
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', gap: size * 0.035, paddingHorizontal: size * 0.06 }}>
          {cells.map((cell) => (
            <View key={cell} style={{ width: size * 0.15, height: size * 0.12, borderRadius: size * 0.03, backgroundColor: cell === 6 ? pick : '#DDE4F2' }} />
          ))}
        </View>
      </View>
      {rings.map((left) => (
        <View key={left} style={{
          position: 'absolute', top: 0, left: size * left, width: size * 0.07, height: size * 0.2, borderRadius: size * 0.04,
          backgroundColor: ring, borderWidth: Math.max(1, size * 0.015), borderColor: ringEdge,
        }} />
      ))}
    </View>
  );
}

/** The calendar standing on its easel, turned a little: the picture on the Daily Puzzle banner. */
export function DeskCalendar({ size, style }: ArtProps) {
  return (
    <View {...HIDDEN} style={[{ width: size * 1.14, height: size * 0.98 }, style]}>
      <View style={{
        position: 'absolute', right: size * 0.02, bottom: -size * 0.04, width: size * 0.4, height: size * 0.66, borderRadius: size * 0.08,
        backgroundColor: '#22386F', transform: [{ rotate: '13deg' }],
      }} />
      <CalendarArt size={size} tone="desk" style={{ position: 'absolute', left: 0, bottom: 0, transform: [{ rotate: '-5deg' }] }} />
    </View>
  );
}

/** A blue cup on a navy stand. `stars` shows a row of three, that many filled; leave it out for none. */
export function TrophyArt({ size, stars, style }: ArtProps & { stars?: number }) {
  const star = size * 0.26;
  return (
    <View {...HIDDEN} style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }, style]}>
      <Leaf size={size * 0.3} rotate={-28} style={{ left: size * 0.08, bottom: size * 0.2 }} />
      <Leaf size={size * 0.3} rotate={118} style={{ right: size * 0.08, bottom: size * 0.2 }} />
      <View style={{ position: 'absolute', bottom: 0, width: size * 0.92, height: size * 0.2, borderRadius: size * 0.1, backgroundColor: '#1F2E6E', backgroundImage: 'linear-gradient(180deg, #33448C, #101B52)' }} />
      <Ionicons name="trophy" size={size * 0.62} color="#2E5FE6" style={{ position: 'absolute', top: 0 }} />
      <Ionicons name="star" size={size * 0.17} color="#DCE6FF" style={{ position: 'absolute', top: size * 0.12 }} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: size * 0.06 }}>
        {stars !== undefined && [1, 2, 3].map((index) => (
          <Ionicons key={index} name={index <= stars ? 'star' : 'star-outline'} size={index === 2 ? star * 1.12 : star}
            color={index <= stars ? '#2E5FE6' : '#B9C5E0'} style={{ marginHorizontal: -size * 0.01, marginBottom: index === 2 ? -size * 0.02 : 0 }} />
        ))}
      </View>
    </View>
  );
}

/** A blue medal with a star and two ribbon tails. */
export function MedalArt({ size, style }: ArtProps) {
  const disc = size * 0.76;
  const inner = disc * 0.74;
  const tail = { position: 'absolute' as const, bottom: 0, width: size * 0.24, height: size * 0.42, backgroundColor: '#1B45C8', backgroundImage: 'linear-gradient(180deg, #2E5BEA, #1236A8)', borderBottomLeftRadius: size * 0.04, borderBottomRightRadius: size * 0.04 };
  return (
    <View {...HIDDEN} style={[{ width: size, height: size * 1.08, alignItems: 'center' }, style]}>
      <View style={[tail, { left: size * 0.2, transform: [{ rotate: '16deg' }] }]} />
      <View style={[tail, { right: size * 0.2, transform: [{ rotate: '-16deg' }] }]} />
      <View style={{ width: disc, height: disc, borderRadius: disc / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2E5FE6', backgroundImage: 'linear-gradient(160deg, #5C87F0, #1D4ADA)', boxShadow: SOFT_SHADOW }}>
        <View style={{ width: inner, height: inner, borderRadius: inner / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1D4ADA', borderWidth: Math.max(2, size * 0.02), borderColor: '#A9C0F5' }}>
          <Ionicons name="star" size={inner * 0.6} color="#FFFFFF" />
        </View>
      </View>
    </View>
  );
}

/** Four tiles joined into a block on a grey-blue stand, with leaves behind it. */
export function PuzzleBlock({ size, style }: ArtProps) {
  const tile = size * 0.26;
  return (
    <View {...HIDDEN} style={[{ width: size, height: size * 0.82, alignItems: 'center', justifyContent: 'flex-end' }, style]}>
      <Leaf size={size * 0.36} rotate={-40} style={{ right: size * 0.02, top: size * 0.14 }} />
      <Leaf size={size * 0.28} rotate={-8} style={{ right: -size * 0.02, top: size * 0.36 }} />
      <View style={{ position: 'absolute', bottom: 0, width: size * 0.78, height: size * 0.22, borderRadius: size * 0.11, backgroundColor: '#C3CDE2', backgroundImage: 'linear-gradient(180deg, #D7DEEE, #B3BFD9)' }} />
      <View style={{
        marginBottom: size * 0.1, padding: size * 0.025, borderRadius: size * 0.1, flexDirection: 'row', flexWrap: 'wrap', width: tile * 2 + size * 0.1,
        gap: size * 0.02, backgroundColor: '#8E9DC2', borderBottomWidth: size * 0.04, borderBottomColor: '#6C7BA3', transform: [{ rotate: '-4deg' }], boxShadow: SOFT_SHADOW,
      }}>
        {[1, 3, 4, 2].map((digit) => (
          <View key={digit} style={{ width: tile, height: tile, borderRadius: size * 0.06, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <Text allowFontScaling={false} style={{ fontSize: tile * 0.62, lineHeight: tile * 0.78, fontWeight: '700', color: colors.text, includeFontPadding: false }}>{digit}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Four numbered stones along a path that ends at a chequered flag: the picture on the Levels banner. */
export function LevelPath({ size, style }: ArtProps) {
  const height = size * 0.4;
  const tile = size * 0.15;
  const band = size * 0.035;
  // Where the path starts, the centres of the four stones, then the foot of the rock, from the top left corner.
  const stops = [[0.05, 0.37], [0.19, 0.31], [0.36, 0.25], [0.53, 0.19], [0.7, 0.13], [0.85, 0.27]].map(([x, y]) => ({ x: x * size, y: y * size }));
  const tilts = [-8, 5, -5, 6];
  return (
    <View {...HIDDEN} style={[{ width: size, height }, style]}>
      {stops.slice(1).map((to, index) => {
        const from = stops[index];
        const length = Math.hypot(to.x - from.x, to.y - from.y);
        const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
        return (
          <View key={index} style={{
            position: 'absolute', left: (from.x + to.x) / 2 - length / 2, top: (from.y + to.y) / 2 - band / 2, width: length, height: band,
            borderRadius: band / 2, backgroundColor: '#FFFFFF', transform: [{ rotate: `${angle}deg` }],
          }} />
        );
      })}
      <Bush size={size * 0.2} style={{ position: 'absolute', left: size * 0.12, top: 0 }} />
      <Bush size={size * 0.16} style={{ position: 'absolute', left: size * 0.55, bottom: -size * 0.02 }} />
      <View style={{ position: 'absolute', left: size * 0.4, bottom: size * 0.02, width: size * 0.07, height: size * 0.04, borderRadius: size * 0.02, backgroundColor: '#8794B5' }} />
      <View style={{ position: 'absolute', left: size * 0.46, bottom: size * 0.01, width: size * 0.045, height: size * 0.028, borderRadius: size * 0.014, backgroundColor: '#A7B2CC' }} />
      <View style={{
        position: 'absolute', left: size * 0.77, bottom: size * 0.05, width: size * 0.21, height: size * 0.13,
        borderTopLeftRadius: size * 0.1, borderTopRightRadius: size * 0.07, borderBottomLeftRadius: size * 0.03, borderBottomRightRadius: size * 0.03,
        backgroundColor: '#8794B5', backgroundImage: 'linear-gradient(160deg, #A7B2CC, #6C7BA3)',
      }} />
      <View style={{ position: 'absolute', left: size * 0.862, top: size * 0.03, width: Math.max(2, size * 0.014), height: size * 0.21, borderRadius: 2, backgroundColor: colors.text }} />
      <View style={{
        position: 'absolute', left: size * 0.876, top: size * 0.035, width: size * 0.12, height: size * 0.09, borderRadius: Math.max(1, size * 0.01),
        overflow: 'hidden', transform: [{ rotate: '-5deg' }],
      }}>
        {[0, 1, 2].map((row) => (
          <View key={row} style={{ flex: 1, flexDirection: 'row' }}>
            {[0, 1, 2, 3].map((column) => <View key={column} style={{ flex: 1, backgroundColor: (row + column) % 2 ? '#FFFFFF' : colors.text }} />)}
          </View>
        ))}
      </View>
      <Bush size={size * 0.14} style={{ position: 'absolute', right: -size * 0.02, bottom: 0 }} />
      {tilts.map((rotate, index) => (
        <Tile key={index} digit={index + 1} size={tile} rotate={rotate}
          style={{ position: 'absolute', left: stops[index + 1].x - tile / 2, top: stops[index + 1].y - tile / 2 }} />
      ))}
    </View>
  );
}

const BOARD_PAPER = '#FFFFFF';
const BOARD_RULE = '#B9BDCF';
/** The givens of the board on the Play card. A dot is an empty cell. */
const BOARD_GIVENS = ['5...9...3', '..7....6.', '4....82..', '..1.5...9', '.6...3...', '.9....47.', '8..2....5', '.3.....1.', '1....6..4'];

/** A whole 9 × 9 puzzle, as on paper: the picture on the home screen's Play card. */
export function BoardArt({ size, style }: ArtProps) {
  const frame = Math.max(2, size * 0.016);
  const inner = size - frame * 2;
  const cell = inner / 9;
  const heavy = Math.max(1.5, size * 0.012);
  return (
    <View {...HIDDEN} style={[{
      width: size, height: size, borderRadius: size * 0.05, borderWidth: frame, borderColor: colors.text,
      backgroundColor: BOARD_PAPER, overflow: 'hidden', boxShadow: '0 4px 8px rgba(6, 20, 70, 0.35)',
    }, style]}>
      {[1, 2, 3, 4, 5, 6, 7, 8].map((line) => {
        const width = line % 3 === 0 ? heavy : 1;
        const backgroundColor = line % 3 === 0 ? colors.text : BOARD_RULE;
        return [
          <View key={`v${line}`} style={{ position: 'absolute', left: line * cell - width / 2, top: 0, width, height: inner, backgroundColor }} />,
          <View key={`h${line}`} style={{ position: 'absolute', top: line * cell - width / 2, left: 0, height: width, width: inner, backgroundColor }} />,
        ];
      })}
      {BOARD_GIVENS.map((givens, row) => givens.split('').map((digit, column) => digit === '.' ? null : (
        <Text key={`${row}${column}`} allowFontScaling={false} style={{
          position: 'absolute', left: column * cell, top: row * cell, width: cell, height: cell, textAlign: 'center',
          fontSize: cell * 0.74, lineHeight: cell, fontWeight: '600', color: colors.text, includeFontPadding: false,
        }}>
          {digit}
        </Text>
      )))}
    </View>
  );
}

const VARIANT_INK = '#1D4ADA';
/** A 4 × 4 board cut into four bent regions, for the Irregular picture. */
const JIGSAW = [[0, 0, 0, 1], [0, 2, 1, 1], [2, 2, 3, 1], [2, 3, 3, 3]];
const CAGE_INSET = 0.15;
/** The outline of the Killer picture's cage, as [left, top, length, vertical] in cells, drawn a little inside the cell edges. */
const CAGE: [number, number, number, boolean][] = [
  [CAGE_INSET, CAGE_INSET, 2 - CAGE_INSET * 2, false],
  [2 - CAGE_INSET, CAGE_INSET, 1, true],
  [2 - CAGE_INSET, 1 + CAGE_INSET, 1, false],
  [3 - CAGE_INSET, 1 + CAGE_INSET, 2 - CAGE_INSET * 2, true],
  [2 + CAGE_INSET, 3 - CAGE_INSET, 1 - CAGE_INSET * 2, false],
  [2 + CAGE_INSET, 2 - CAGE_INSET, 1, true],
  [1 + CAGE_INSET, 2 - CAGE_INSET, 1, false],
  [1 + CAGE_INSET, 1 - CAGE_INSET, 1, true],
  [CAGE_INSET, 1 - CAGE_INSET, 1, false],
  [CAGE_INSET, CAGE_INSET, 1 - CAGE_INSET * 2, true],
];

/** A straight dashed line built from short bars, which draws the same on every platform. */
function Dashes({ left, top, length, vertical, thickness, color }: { left: number; top: number; length: number; vertical: boolean; thickness: number; color: string }) {
  const dash = thickness * 2.2;
  const gap = thickness * 1.3;
  const count = Math.ceil(length / (dash + gap));
  return (
    <View style={{
      position: 'absolute', left: left - thickness / 2, top: top - thickness / 2, overflow: 'hidden', gap,
      width: vertical ? thickness : length + thickness, height: vertical ? length + thickness : thickness, flexDirection: vertical ? 'column' : 'row',
    }}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={{ flexShrink: 0, width: vertical ? thickness : dash, height: vertical ? dash : thickness, borderRadius: thickness / 2, backgroundColor: color }} />
      ))}
    </View>
  );
}

export type VariantKind = 'diagonal' | 'killer' | 'irregular';

/** A small board showing what sets a variant apart: both diagonals, a sum cage, or bent regions. */
export function VariantThumb({ kind, size, style }: ArtProps & { kind: VariantKind }) {
  const frame = Math.max(1.5, size * 0.03);
  const inner = size - frame * 2;
  const cell = inner / 4;
  const stroke = Math.max(2, size * 0.045);
  const dash = Math.max(1.5, size * 0.03);
  const bar = inner * 0.11;
  return (
    <View {...HIDDEN} style={[{
      width: size, height: size, borderRadius: size * 0.09, borderWidth: frame, borderColor: colors.text,
      backgroundColor: BOARD_PAPER, overflow: 'hidden', boxShadow: SOFT_SHADOW,
    }, style]}>
      {[1, 2, 3].map((line) => [
        <View key={`v${line}`} style={{ position: 'absolute', left: line * cell - 0.5, top: 0, width: 1, height: inner, backgroundColor: BOARD_RULE }} />,
        <View key={`h${line}`} style={{ position: 'absolute', top: line * cell - 0.5, left: 0, height: 1, width: inner, backgroundColor: BOARD_RULE }} />,
      ])}
      {kind === 'diagonal' && ['45deg', '-45deg'].map((rotate) => (
        <View key={rotate} style={{
          position: 'absolute', left: -inner * 0.25, top: inner / 2 - bar / 2, width: inner * 1.5, height: bar,
          backgroundColor: 'rgba(63, 116, 236, 0.42)', transform: [{ rotate }],
        }} />
      ))}
      {kind === 'killer' && (
        <>
          {CAGE.map(([left, top, length, vertical], index) => (
            <Dashes key={index} left={left * cell} top={top * cell} length={length * cell} vertical={vertical} thickness={dash} color={VARIANT_INK} />
          ))}
          <Text allowFontScaling={false} style={{
            position: 'absolute', left: CAGE_INSET * cell + dash * 1.3, top: CAGE_INSET * cell + dash * 0.5,
            fontSize: cell * 0.58, lineHeight: cell * 0.62, fontWeight: '700', color: colors.text, includeFontPadding: false,
          }}>
            15
          </Text>
        </>
      )}
      {kind === 'irregular' && JIGSAW.map((regions, row) => regions.map((region, column) => [
        column < 3 && region !== regions[column + 1] && (
          <View key={`v${row}${column}`} style={{
            position: 'absolute', left: (column + 1) * cell - stroke / 2, top: row * cell - stroke / 2, width: stroke, height: cell + stroke,
            borderRadius: stroke / 2, backgroundColor: VARIANT_INK,
          }} />
        ),
        row < 3 && region !== JIGSAW[row + 1][column] && (
          <View key={`h${row}${column}`} style={{
            position: 'absolute', left: column * cell - stroke / 2, top: (row + 1) * cell - stroke / 2, width: cell + stroke, height: stroke,
            borderRadius: stroke / 2, backgroundColor: VARIANT_INK,
          }} />
        ),
      ]))}
    </View>
  );
}

/** A straight stroke between two points, drawn as a turned bar. */
function Segment({ from, to, thickness, color }: { from: readonly [number, number]; to: readonly [number, number]; thickness: number; color: string }) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) + thickness;
  return (
    <View style={{
      position: 'absolute', left: (from[0] + to[0]) / 2 - length / 2, top: (from[1] + to[1]) / 2 - thickness / 2, width: length, height: thickness,
      borderRadius: thickness / 2, backgroundColor: color,
      transform: [{ rotate: `${(Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI}deg` }],
    }} />
  );
}

/** The sum cage on the Killer preview, as [left, top, length, vertical] in cells, drawn a little inside the cell edges. */
const PREVIEW_CAGE: [number, number, number, boolean][] = [
  [1.18, 3.18, 2.64, false], [3.82, 3.18, 2, true], [3.82, 5.18, 3, false], [6.82, 5.18, 2.64, true],
  [3.18, 7.82, 3.64, false], [3.18, 5.82, 2, true], [1.18, 5.82, 2, false], [1.18, 3.18, 2.64, true],
];
/** Nine bent regions for the Irregular preview, one digit per cell. */
const PREVIEW_REGIONS = '000112222000112222003411112303441455333444445663555555663888888663788778666777777';
const PREVIEW_TINTS = ['#D6E2FB', '#FFFFFF', '#D6E2FB', '#FFFFFF', '#BFD1F7', '#D6E2FB', '#FFFFFF', '#D6E2FB', '#FFFFFF'];
const PREVIEW_BLUE = '#1D4ADA';

/**
 * A 9 x 9 board showing the one thing that sets a variant apart, for its card on the Variants
 * screen. Positions inside are in cells, measured from the top left corner of the grid.
 */
export function VariantPreview({ mode, size, style }: ArtProps & { mode: VariantMode }) {
  // The Sandwich clue sits outside the grid, so its grid is drawn smaller and to the right.
  const outside = mode === 'sandwich';
  const grid = outside ? size * 0.8 : size;
  const frame = Math.max(1.5, grid * 0.02);
  const inner = grid - frame * 2;
  const cell = inner / 9;
  const at = (x: number, y: number) => [x * cell, y * cell] as const;
  /** A digit centred on a point. `scale` is its height in cells. */
  const digit = (text: string | number, x: number, y: number, scale = 1.35, color: string = colors.text) => (
    <Text key={`${text}${x}`} allowFontScaling={false} style={{
      position: 'absolute', left: (x - scale) * cell, top: (y - scale * 0.62) * cell, width: scale * 2 * cell, textAlign: 'center',
      fontSize: scale * cell, lineHeight: scale * cell * 1.24, fontWeight: '700', color, includeFontPadding: false,
    }}>
      {text}
    </Text>
  );
  const disc = (x: number, y: number, width: number, fill: string, edge: string, edgeWidth = 1.5) => (
    <View key={`d${x}${y}`} style={{
      position: 'absolute', left: (x - width / 2) * cell, top: (y - width / 2) * cell, width: width * cell, height: width * cell, borderRadius: width * cell,
      backgroundColor: fill, borderWidth: edgeWidth, borderColor: edge,
    }} />
  );
  const stroke = Math.max(2, cell * 0.2);
  // The arrow's shaft runs from the rim of its circle to its tip.
  const arrowFrom = [1.7, 7.2] as const;
  const arrowTip = [6.9, 2.7] as const;
  const arrowAngle = Math.atan2(arrowTip[1] - arrowFrom[1], arrowTip[0] - arrowFrom[0]);
  const barb = (turn: number) => at(arrowTip[0] + Math.cos(arrowAngle + Math.PI + turn) * 1.2, arrowTip[1] + Math.sin(arrowAngle + Math.PI + turn) * 1.2);

  return (
    <View {...HIDDEN} style={[{ width: size, height: size, justifyContent: 'center', alignItems: 'flex-end' }, style]}>
      {outside && (
        <View style={{ position: 'absolute', left: 0, top: size / 2 - cell * 0.9, width: size * 0.2, height: cell * 1.8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} style={{ fontSize: cell * 1.3, lineHeight: cell * 1.7, fontWeight: '700', color: colors.text, includeFontPadding: false }}>10</Text>
          <Ionicons name="arrow-forward" size={cell * 1.1} color={colors.text} />
        </View>
      )}
      <View style={{
        width: grid, height: grid, borderWidth: frame, borderColor: colors.text, borderRadius: grid * 0.03,
        backgroundColor: BOARD_PAPER, overflow: 'hidden',
      }}>
        {mode === 'irregular' && Array.from({ length: 9 }, (_, row) => Array.from({ length: 9 }, (__, column) => (
          <View key={`${row}${column}`} style={{
            position: 'absolute', left: column * cell, top: row * cell, width: cell + 0.5, height: cell + 0.5,
            backgroundColor: PREVIEW_TINTS[Number(PREVIEW_REGIONS[row * 9 + column])],
          }} />
        )))}
        {mode === 'sandwich' && <View style={{ position: 'absolute', left: 0, top: 4 * cell, width: inner, height: cell, backgroundColor: '#C3DDFA' }} />}
        {mode === 'anti-knight' && [[7, 3], [5, 4]].map(([column, row]) => (
          <View key={column} style={{ position: 'absolute', left: column * cell, top: row * cell, width: cell, height: cell, backgroundColor: '#9DB7F5' }} />
        ))}
        {[1, 2, 3, 4, 5, 6, 7, 8].map((line) => {
          // An Irregular board has no 3 x 3 boxes: its heavy lines follow the regions instead.
          const heavy = line % 3 === 0 && mode !== 'irregular';
          const width = heavy ? Math.max(1.25, grid * 0.014) : 1;
          const backgroundColor = heavy ? colors.text : BOARD_RULE;
          return [
            <View key={`v${line}`} style={{ position: 'absolute', left: line * cell - width / 2, top: 0, width, height: inner, backgroundColor }} />,
            <View key={`h${line}`} style={{ position: 'absolute', top: line * cell - width / 2, left: 0, height: width, width: inner, backgroundColor }} />,
          ];
        })}
        {mode === 'irregular' && Array.from(PREVIEW_REGIONS, (region, index) => {
          const row = Math.floor(index / 9);
          const column = index % 9;
          const edge = Math.max(1.25, grid * 0.014);
          return [
            column < 8 && region !== PREVIEW_REGIONS[index + 1] && (
              <View key={`v${index}`} style={{ position: 'absolute', left: (column + 1) * cell - edge / 2, top: row * cell - edge / 2, width: edge, height: cell + edge, backgroundColor: colors.text }} />
            ),
            row < 8 && region !== PREVIEW_REGIONS[index + 9] && (
              <View key={`h${index}`} style={{ position: 'absolute', left: column * cell - edge / 2, top: (row + 1) * cell - edge / 2, width: cell + edge, height: edge, backgroundColor: colors.text }} />
            ),
          ];
        })}
        {mode === 'diagonal' && [[at(0, 0), at(9, 9)], [at(9, 0), at(0, 9)]].map(([from, to], index) => (
          <Segment key={index} from={from} to={to} thickness={cell * 0.95} color="rgba(63, 116, 236, 0.4)" />
        ))}
        {mode === 'killer' && (
          <>
            {PREVIEW_CAGE.map(([left, top, length, vertical], index) => (
              <Dashes key={index} left={left * cell} top={top * cell} length={length * cell} vertical={vertical} thickness={Math.max(1.5, cell * 0.17)} color={PREVIEW_BLUE} />
            ))}
            {digit(15, 2.05, 3.95, 1.15)}
          </>
        )}
        {mode === 'thermo' && (
          <>
            <Segment from={at(1.7, 7.3)} to={at(7.3, 1.7)} thickness={cell * 0.95} color="#A9C0F5" />
            {[[1.7, 7.3, 2], [4.5, 4.5, 4], [7.3, 1.7, 7]].map(([x, y, value]) => [disc(x, y, 2.1, '#D6E2FB', PREVIEW_BLUE), digit(value, x, y, 1.25)])}
          </>
        )}
        {mode === 'arrow' && (
          <>
            <Segment from={at(arrowFrom[0] + Math.cos(arrowAngle) * 1.15, arrowFrom[1] + Math.sin(arrowAngle) * 1.15)} to={at(...arrowTip)} thickness={stroke} color={PREVIEW_BLUE} />
            <Segment from={at(...arrowTip)} to={barb(0.5)} thickness={stroke} color={PREVIEW_BLUE} />
            <Segment from={at(...arrowTip)} to={barb(-0.5)} thickness={stroke} color={PREVIEW_BLUE} />
            {disc(arrowFrom[0], arrowFrom[1], 2.3, BOARD_PAPER, PREVIEW_BLUE, stroke)}
            {digit(7, arrowFrom[0], arrowFrom[1], 1.25, colors.accent)}
            {digit(3, 4.35, 3.85, 1.3)}
            {digit(4, 8, 1.75, 1.3)}
          </>
        )}
        {mode === 'kropki' && (
          <>
            {digit(4, 1.5, 1.9)}
            {disc(3, 1.95, 1.1, '#FFFFFF', colors.text)}
            {digit(5, 4.5, 1.9)}
            {digit(3, 4.5, 6.9)}
            {disc(6, 6.95, 1.1, colors.text, colors.text)}
            {digit(6, 7.5, 6.9)}
          </>
        )}
        {mode === 'anti-knight' && (
          <>
            <SystemText allowFontScaling={false} style={{
              position: 'absolute', left: 0, top: -cell * 0.5, width: cell * 3.2, textAlign: 'center',
              fontSize: cell * 2.7, lineHeight: cell * 3.6, color: colors.text, includeFontPadding: false,
            }}>
              {'♞'}
            </SystemText>
            <Segment from={at(7.5, 3.5)} to={at(5.5, 3.5)} thickness={Math.max(2, cell * 0.2)} color={colors.text} />
            <Segment from={at(5.5, 3.5)} to={at(5.5, 4.5)} thickness={Math.max(2, cell * 0.2)} color={colors.text} />
          </>
        )}
        {mode === 'sandwich' && [[1.5, 1], [3.5, 3], [5.5, 7], [7.5, 9]].map(([x, value]) => digit(value, x, 4.5, 1.2))}
      </View>
    </View>
  );
}

/** Number tiles with a pencil lying across them: the picture for entering your own puzzle. */
export function PencilTiles({ size, style }: ArtProps) {
  const tile = size * 0.3;
  const gap = size * 0.03;
  const barrel = size * 0.15;
  return (
    <View {...HIDDEN} style={[{ width: size, height: size * 0.8 }, style]}>
      <View style={{ position: 'absolute', left: size * 0.03, top: size * 0.09, gap, transform: [{ rotate: '-14deg' }] }}>
        <View style={{ flexDirection: 'row', gap }}>
          <Tile digit={5} size={tile} />
          <Tile digit={8} size={tile} />
        </View>
        <View style={{ flexDirection: 'row', gap }}>
          <Tile digit={3} size={tile} />
          <Tile size={tile} />
        </View>
      </View>
      <View style={{
        position: 'absolute', left: size * 0.36, top: size * 0.3, width: size * 0.64, height: barrel, flexDirection: 'row', alignItems: 'center',
        transform: [{ rotate: '-38deg' }],
      }}>
        <View style={{
          width: 0, height: 0, borderTopWidth: barrel / 2, borderBottomWidth: barrel / 2, borderRightWidth: barrel * 0.9,
          borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: '#DDE4F2',
        }} />
        <View style={{
          position: 'absolute', left: 0, top: barrel * 0.3, width: 0, height: 0, borderTopWidth: barrel * 0.2, borderBottomWidth: barrel * 0.2, borderRightWidth: barrel * 0.36,
          borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: colors.text,
        }} />
        <View style={{ flex: 1, height: barrel, backgroundColor: colors.accent, backgroundImage: 'linear-gradient(180deg, #4573F2 0%, #1D4ADA 55%, #1236A8 100%)' }} />
        <View style={{ width: barrel * 0.3, height: barrel, backgroundColor: '#C9CCD9' }} />
        <View style={{ width: barrel * 0.45, height: barrel, backgroundColor: '#9DB7F5', borderTopRightRadius: barrel * 0.3, borderBottomRightRadius: barrel * 0.3 }} />
      </View>
    </View>
  );
}

/** A banner with folded ends, for a short line such as "Three puzzles, one badge". */
export function Ribbon({ children, tone = 'pale', style }: { children: ReactNode; tone?: 'pale' | 'blue'; style?: StyleProp<ViewStyle> }) {
  const pale = tone === 'pale';
  const face = pale ? { backgroundColor: '#CFDCF9', backgroundImage: 'linear-gradient(180deg, #E3EBFE, #BFD1F7)' } : { backgroundColor: '#2452CF', backgroundImage: 'linear-gradient(180deg, #3463E6, #1F49C6)' };
  const fold = { position: 'absolute' as const, top: 8, width: 26, height: '100%' as const, backgroundColor: pale ? '#8EA9EC' : '#16379F', borderRadius: 4 };
  return (
    <View style={[{ alignSelf: 'center', maxWidth: '100%', paddingHorizontal: 14 }, style]}>
      <View style={[fold, { left: 0, transform: [{ rotate: '-6deg' }] }]} />
      <View style={[fold, { right: 0, transform: [{ rotate: '6deg' }] }]} />
      <View style={[{ paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10, alignItems: 'center', boxShadow: SOFT_SHADOW }, face]}>
        {children}
      </View>
    </View>
  );
}
