import React from 'react';

export type Scene = 'menu' | 'sky' | 'quiz' | 'rank' | 'love' | 'mint' | 'tools';
const stars = [
  [26, 69, 6],
  [192, 25, 5],
  [65, 19, 4],
  [168, 55, 3],
  [15, 112, 3],
  [207, 91, 6],
  [181, 130, 4],
];

export function Spark({
  x,
  y,
  r,
  fill = 'currentColor',
}: {
  x: number;
  y: number;
  r: number;
  fill?: string;
}) {
  return (
    <path
      transform={`translate(${x},${y}) scale(${r / 10})`}
      fill={fill}
      d="M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12"
    />
  );
}
export function Heart() {
  return (
    <path
      d="M0 17C-9 10-26 1-20-11Q-13-23 0-12Q13-23 20-11C26 1 9 10 0 17Z"
      fill="#ff7998"
      stroke="#b64163"
      strokeWidth="2.5"
    />
  );
}
function Prop({ scene }: { scene: Scene }) {
  if (scene === 'love')
    return (
      <g transform="scale(1.4)">
        <Heart />
        <path d="M-15-6q1-5 6-5" stroke="white" />
      </g>
    );
  if (scene === 'rank')
    return (
      <g fill="#ffc548" stroke="#a56221">
        <path d="M-16-14H-28Q-28 1-14 3M16-14H28Q28 1 14 3" fill="none" strokeWidth="5" />
        <path d="M-19-20H19Q19 5 4 7V14L13 16V21H-13V16L-4 14V7Q-19 5-19-20Z" />
        <path d="M-20-20H20" strokeWidth="6" />
        <path d="M-20-20H20" stroke="#ffe791" strokeWidth="3" />
        <Spark x={0} y={-8} r={8} fill="#fff6c4" />
      </g>
    );
  if (scene === 'sky')
    return (
      <g transform="rotate(12)">
        <path d="M0-24 9-9 26-6 14 7 16 24 0 16-16 24-14 7-26-6-9-9Z" fill="#ffca51" stroke="#ba722e" />
        <path d="M-10-4 -5-5 0-15" fill="none" stroke="#fff7b9" strokeWidth="4" />
      </g>
    );
  if (scene === 'quiz')
    return (
      <g transform="rotate(-12)" stroke="#854522">
        <rect x="-22" y="-23" width="44" height="46" rx="11" fill="#ff955a" />
        <path d="M-8-8C-8-20 13-16 8-6Q7-3 0 1V4M0 12V13" fill="none" stroke="white" strokeWidth="6" />
      </g>
    );
  if (scene === 'mint' || scene === 'tools')
    return (
      <g transform="rotate(8)">
        <rect x="-19" y="-23" width="38" height="46" rx="6" fill="#fff" stroke="#507284" />
        <rect x="-9" y="-26" width="18" height="8" rx="3" fill="var(--accent)" stroke="none" />
        <path d="M-10-2-3 6 11-9" fill="none" stroke="var(--accent)" strokeWidth="5" />
      </g>
    );
  return (
    <g transform="rotate(-9)" stroke="#b57227">
      <path d="M-28-6 12-24Q29-21 28-9V18H-28Z" fill="#ffd250" />
      <path d="M-28-6 28-9" fill="none" />
      <path d="M-23-9 11-23" stroke="#fff5a5" />
      <g fill="#ed992a" stroke="none">
        <circle cx="-10" cy="7" r="6" />
        <circle cx="13" cy="0" r="4" />
        <ellipse cx="10" cy="-15" rx="6" ry="3" />
      </g>
    </g>
  );
}
export function Mascot({ scene }: { scene: Scene }) {
  const wink = scene === 'quiz' || scene === 'love';
  return (
    <svg className="cc-hero" viewBox="0 0 220 168" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="cream" x2="0" y2="1">
          <stop stopColor="#fffef7" />
          <stop offset=".77" stopColor="#fff3d9" />
          <stop offset="1" stopColor="#f7d69f" />
        </linearGradient>
        <radialGradient id="blush">
          <stop stopColor="#ff9283" />
          <stop offset="1" stopColor="#ffad99" stopOpacity=".1" />
        </radialGradient>
      </defs>
      <circle cx="115" cy="97" r="78" fill="var(--accent)" opacity=".10" />
      <circle
        cx="115"
        cy="97"
        r="83"
        fill="none"
        stroke="var(--accent)"
        opacity=".32"
        strokeDasharray="2 6"
      />
      {scene === 'sky' && <path d="M49 22A24 24 0 1 0 70 55A24 24 0 0 1 49 22" fill="#ffce55" />}
      {stars.map(([x, y, r], i) => (
        <Spark key={x} x={x} y={y} r={r} fill={i % 2 ? '#ffb438' : 'var(--accent)'} />
      ))}
      <g
        transform={scene === 'love' ? 'rotate(6 114 94)' : 'rotate(-6 114 94)'}
        fill="url(#cream)"
        stroke="#75442e"
        strokeWidth="3.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M75 168Q72 101 113 104Q159 101 155 168Z" />
        {[65, 160].map((x) => (
          <g key={x}>
            <circle cx={x} cy="60" r="32" />
            <circle cx={x} cy="60" r="22" fill="#ffb8a6" stroke="#e39780" strokeWidth="2" />
            <path d={`M${x - 15} 56q5-12 15-11`} stroke="#ffdace" fill="none" strokeWidth="4" />
          </g>
        ))}
        <path d="M78 118Q110 131 151 116L164 144 139 139Q116 157 77 134Z" fill="var(--accent)" />
        <path d="M57 84Q64 51 97 46Q93 38 99 34Q107 44 118 40Q135 32 139 43L130 47Q159 52 169 85C189 113 159 130 113 130C70 130 37 114 57 84Z" />
        <ellipse cx="111" cy="111" rx="34" ry="15" fill="#fffefa" stroke="none" />
        {[76, 149].map((x) => (
          <ellipse key={x} cx={x} cy="103" rx="15" ry="10" fill="url(#blush)" stroke="none" />
        ))}
        {[87, 136].map((x) =>
          wink && x === 136 ? (
            <path key={x} d="M130 92l12-5-10-5" fill="none" strokeWidth="4" />
          ) : (
            <g key={x} stroke="none">
              <ellipse cx={x} cy="89" rx="6.6" ry="9.2" fill="#4c332c" />
              <circle cx={x - 2} cy="85" r="2.7" fill="white" />
              <circle cx={x + 2} cy="93" r="1.6" fill="#ffcb86" />
            </g>
          )
        )}
        <path d="M105 97Q111 94 117 97Q112 106 105 97" fill="#714538" strokeWidth="2" />
        <path d="M103 105Q106 111 111 104Q117 111 120 105" fill="none" strokeWidth="2.5" />
        <path d="M62 100l-17-4M63 106l-15 4M162 100l16-5M161 106l16 4" strokeWidth="2" />
        {scene === 'rank' && (
          <path d="M92 46 83 22 103 31 113 11 126 31 145 21 137 47Z" fill="#ffd04d" stroke="#aa6322" />
        )}
        <g transform="translate(111 143)">
          <Prop scene={scene} />
        </g>
        <ellipse cx="81" cy="145" rx="11" ry="10" />
        <ellipse cx="141" cy="145" rx="11" ry="10" />
      </g>
    </svg>
  );
}
