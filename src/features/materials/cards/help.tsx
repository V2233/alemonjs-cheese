import React from 'react';
import { Section } from '@src/shared/components/CardPage';
import { materialHelp, materialUsage, materialConfirm } from '../help';

export function MaterialHelp() {
  return (
    <Section title="素材管理" extra="仅机器人主人">
      {materialHelp.map(({ title, rows }, index) => (
        <div key={title} className="cc-panel cc-list" style={{ marginTop: 10 }}>
          <b className="cc-accent">{title}</b>
          {rows.map(([command, desc, args]) => (
            <div className="cc-line" key={command}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  flexWrap: 'wrap',
                }}
              >
                <b>{command}</b>
                {args && <span className="cc-pill">{args}</span>}
              </div>
              <small>{desc}</small>
            </div>
          ))}
          {index > 0 && (
            <div className="cc-note" style={{ fontSize: 14 }}>
              {index === 1 ? materialUsage : materialConfirm}
            </div>
          )}
        </div>
      ))}
    </Section>
  );
}
