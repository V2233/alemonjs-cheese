import React from 'react';
import { BannerArt } from '@src/shared/components/BannerArt';
import { helpDirectory } from '../directory';
export function Hub({ avatars }: { avatars: boolean }) {
  const rows = helpDirectory(avatars);
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {rows.slice(0, 3).map(({ name, title, desc, color, light, command }, i) => (
        <div
          key={name}
          style={{
            position: 'relative',
            overflow: 'hidden',
            borderRadius: 16,
            padding: '11px 17px',
            color: 'white',
            background: `linear-gradient(105deg,${color} 30%,${light})`,
          }}
        >
          <BannerArt name={name} />
          <div style={{ position: 'relative' }}>
            <b style={{ fontSize: 22 }}>{title}</b>
            <i style={{ marginLeft: 12, opacity: 0.75, fontFamily: 'Georgia' }}>/ 0{i + 1}</i>
            <div style={{ fontSize: 14, marginBottom: 6 }}>{desc}</div>
            <b
              style={{
                display: 'inline-block',
                background: '#fff',
                fontSize: 14,
                borderRadius: 7,
                padding: '2px 10px',
                color,
              }}
            >
              {command}
            </b>
          </div>
        </div>
      ))}
      <div className="cc-grid">
        {rows.slice(3).map(({ name, title, command, color }) => (
          <div key={name} className="cc-tile">
            <b style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <svg
                viewBox="0 0 24 24"
                width="24"
                height="24"
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinejoin="round"
              >
                <path
                  d={
                    name === '素材'
                      ? 'M2 7L12 2L22 7L12 12ZM2 7V17L12 22L22 17V7M12 12V22M7 4.5L17 9.5'
                      : 'M4 20L9 19L21 7L17 3L5 15ZM14 6L18 10M4 5H10M4 9H7M14 20H21'
                  }
                />
              </svg>
              {title}
            </b>
            <small>{command}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
