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
            <div className="cc-row cc-line" style={{ paddingBlock: 7 }} key={command}>
              <div className="cc-text">
                <b>/{command}</b>
                {args && <div style={{ fontSize: 13, color: 'var(--accent)' }}>{args}</div>}
              </div>
              <small style={{ maxWidth: '46%', textAlign: 'right' }}>{desc}</small>
            </div>
          ))}
          {index > 0 && (
            <div className="cc-note" style={{ fontSize: 14, margin: '2px 0 9px', padding: '7px 10px' }}>
              {index === 1 ? materialUsage : materialConfirm}
            </div>
          )}
        </div>
      ))}
    </Section>
  );
}
