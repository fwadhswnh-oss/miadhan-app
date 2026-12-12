import React from 'react';
import Svg, { Circle, Path, Line, G } from 'react-native-svg';
import { Icon, IName } from './UI';
export function TabGlyph({ name, color, active }: { name: string; color: string; active: boolean }) {
  if (name === 'Home')
    return (
      <Svg width={27} height={26} viewBox="0 0 28 28">
        <G stroke={color} strokeLinejoin="round" strokeWidth={1.6} strokeLinecap="round">
          <Path d="M2 25H26M2.5 25V11H6V25M22 25V11H25.5V25M2.3 8.5L4.2 4.5L6.1 8.5ZM21.9 8.5L23.8 4.5L25.7 8.5Z" />
          <Path
            d="M8.1 15C5.3 9.5 12.5 8 14 4.8C15.5 8 22.7 9.5 19.9 15Z M8 25V17.8H20V25H16.2V22A2.2 2.2 0 0011.8 22V25Z"
            fill={active ? color : 'none'}
          />
          <Path d="M14 5V2" />
        </G>
      </Svg>
    );
  if (name === 'Adhkar')
    return (
      <Svg width={27} height={26} viewBox="0 0 28 28">
        <G stroke={color} strokeWidth={1.5} strokeLinecap="round">
          <Path d="M10 22L7 25L3 24M7 25L4 21M7 25L5 27" />
          {Array.from({ length: 12 }, (_, i) => {
            const t = (i * 2 * Math.PI) / 12;
            return (
              <Circle
                key={i}
                cx={15 + 9.3 * Math.cos(t)}
                cy={12.4 + 9.3 * Math.sin(t)}
                r={1.8}
                fill={active ? color : 'none'}
              />
            );
          })}
        </G>
      </Svg>
    );
  const icons: Record<string, string> = { Quran: 'book', Community: 'people', More: 'grid' };
  return <Icon name={(icons[name] + (active ? '' : '-outline')) as IName} size={24} color={color} />;
}
export function PrayerGlyph({ i, color, size = 26 }: { i: number; color: string; size?: number }) {
  const low = i === 1 || i === 4;
  const sun = i === 2 || i === 3;
  const cx = i === 3 ? 12 : 16,
    cy = i === 3 ? 13 : 16;
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <G fill="none" strokeLinecap="round" strokeLinejoin="round" stroke={color} strokeWidth={1.75}>
        {low ? (
          <>
            <Path d="M8 21a8 8 0 0 1 16 0M3 21H29M7 25H25M12 29H20M5 15l-2-1M10 10L8 7M22 10l2-3M27 15l2-1" />
            <Path d={i === 1 ? 'M16 9V2M13 5L16 2L19 5' : 'M16 2V9M13 6L16 9L19 6'} />
          </>
        ) : sun ? (
          <>
            <Circle cx={cx} cy={cy} r={i === 2 ? 7 : 6.1} />
            {Array.from({ length: 8 }, (_, n) => {
              const angle = (n * Math.PI) / 4;
              return (
                <Line
                  key={n}
                  x1={cx + Math.sin(angle) * 10}
                  y1={cy + Math.cos(angle) * 10}
                  x2={cx + Math.sin(angle) * (i === 2 ? 14 : 12)}
                  y2={cy + Math.cos(angle) * (i === 2 ? 14 : 12)}
                />
              );
            })}
            {i === 3 && (
              <Path d="M12 28C6 28 6 21 12 21C13 13 24 13 25 21C31 20 32 28 26 28Z" fill="#1a2945" />
            )}
          </>
        ) : (
          <>
            <Path
              d={
                i === 5
                  ? 'M17.5 3C10 15 20 24 29 18C26 31 9 31 5 20C2 11 9 4 17.5 3Z'
                  : 'M18 3C13 12 20 20 28 16C26 22 18 25 12 21C5 16 8 6 18 3Z'
              }
            />
            <Path d="M24 3V10M21 6.5H27" />
            {i === 0 ? <Path d="M4 24H28M9 28H24" /> : <Path d="M7 5v4M5 7h4" />}
          </>
        )}
      </G>
    </Svg>
  );
}
