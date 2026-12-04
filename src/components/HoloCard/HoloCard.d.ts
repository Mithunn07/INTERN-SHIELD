import type { CSSProperties } from 'react';

export type HoloPreset =
  | 'bursts'
  | 'stars'
  | 'shards'
  | 'cosmos'
  | 'rainbow'
  | 'swirl'
  | 'glitter'
  | 'gold';

export interface HoloCardProps {
  image: string;
  backImage?: string;
  alt?: string;
  preset?: HoloPreset;
  foilColor?: string;
  intensity?: number;
  scale?: number;
  edgeSparkle?: number;
  frame?: number;
  glare?: number;
  tiltMax?: number;
  hoverScale?: number;
  radius?: number;
  width?: number;
  idle?: boolean;
  shadow?: boolean;
  className?: string;
  style?: CSSProperties;
}

declare function HoloCard(props: HoloCardProps): JSX.Element;

export default HoloCard;

