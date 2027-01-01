import { useEffect, useState } from 'react';

import { api, type IConfig, type Value } from '../api';

export default function Home() {
  const [cfgs, setCfgs] = useState<IConfig[]>([]);
  const [curIndex, setCurIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const [baseline, setBaseline] = useState<IConfig[]>([]);
  const [dirty, setDirty] = useState<Set<string>>(new Set());

  // 拉配置
  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .config()
      .then(r => {
        setCfgs(r ?? []);
        setBaseline(r ?? []);
        setCurIndex(0);
      })
      .catch(e => setError(String(e).replace(/^Error:\s*/, '')))
      .finally(() => setLoading(false));
  }, []);

  const cur = cfgs[curIndex];

  // 修改字段（不可变更新）
  const patchValue = (prop: string, v: any) => {
    setDirty(prev => new Set(prev).add(cur.key));
    setOkMsg(null);
    setCfgs(prev =>
      prev.map((cfg, i) =>
        i !== curIndex
          ? cfg
          : {
              ...cfg,
              value: cfg.value.map(f => (f.prop === prop ? { ...f, value: v } : f))
            }
      )
    );
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cur) return;
    setSaving(true);
    setError(null);
    setOkMsg(null);
    try {
      const saved = await api.saveConfig(cur);
      const next = saved.find(item => item.key === cur.key) ?? cur;
      const replace = (items: IConfig[]) => items.map(item => (item.key === cur.key ? next : item));
      setCfgs(replace);
      setBaseline(replace);
      setDirty(prev => {
        const next = new Set(prev);
        next.delete(cur.key);
        return next;
      });
      setOkMsg('已保存');
    } catch (e) {
      setError(String(e).replace(/^Error:\s*/, ''));
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    setCfgs(items => items.map((item, i) => (i === curIndex ? baseline[i] : item)));
    setDirty(prev => {
      const next = new Set(prev);
      next.delete(cur.key);
      return next;
    });
    setError(null);
    setOkMsg(null);
  };

  useEffect(() => {
    if (!dirty.size) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (loading) {
    return <div className='text-sm text-[var(--al-muted)] py-8 text-center'>加载中...</div>;
  }

  const setting = (prop: string) => cur?.value.find(field => field.prop === prop)?.value;
  const hex = String(setting('mask_color') || '').replace(/^#/, '');
  const custom = setting('model') === 'custom';
  const hue = custom && /^[a-f0-9]{6}$/i.test(hex) ? '#' + hex : '#f5be49';
  const opacity = Number(setting('mask_opacity') ?? 0.5);
  const angle = Number(setting('mask_degree') || 0);
  return (
    <div className='cheese-layout'>
      <nav aria-label='功能配置'>
        {cfgs.map((cfg, i) => (
          <button
            key={cfg.key}
            aria-current={curIndex === i ? 'page' : undefined}
            disabled={saving}
            onClick={() => {
              setCurIndex(i);
              setError(null);
              setOkMsg(null);
            }}
          >
            {cfg.title}
            {dirty.has(cfg.key) && <small> · 未保存</small>}
          </button>
        ))}
      </nav>
      <section>
        <h2 className='text-xl font-semibold'>{cur?.title || '功能配置'}</h2>
        {error && (
          <div className='rounded-lg border border-[var(--al-danger-border)] bg-[var(--al-danger-bg)] text-[var(--al-danger)] px-4 py-3 text-sm'>{error}</div>
        )}
        {okMsg && (
          <div className='rounded-lg border border-[var(--al-success-border)] bg-[var(--al-success-bg)] text-[var(--al-success)] px-4 py-3 text-sm'>
            {okMsg}
          </div>
        )}

        {cur && (
          <form className='space-y-5 rounded-xl border border-[var(--al-border)] bg-[var(--al-card)] p-4 sm:p-5' onSubmit={save}>
            <fieldset disabled={saving} className='grid min-w-0 grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2'>
              {cur.value.map(field => (
                <div className={['bgurl', 'api_key', 'model', 'prefix'].includes(field.prop) ? 'sm:col-span-2' : 'min-w-0'} key={field.prop}>
                  <label htmlFor={'field-' + field.prop} className='block text-sm font-semibold'>
                    {field.title}
                  </label>
                  <div className='mt-2.5'>
                    <FieldInput field={field} onChange={v => patchValue(field.prop, v)} />
                    {field.prop === 'api_key' && <small>留空保留已保存的密钥。</small>}
                    {['timeout', 'interval', 'luck_animation_seconds'].includes(field.prop) && <small>单位为秒</small>}
                  </div>
                </div>
              ))}
            </fieldset>

            <div className='cheese-actions'>
              <button type='button' onClick={discard} disabled={saving || !dirty.has(cur.key)}>
                取消修改
              </button>
              <button
                type='submit'
                disabled={saving}
                className='block w-full rounded-md bg-[var(--al-button-bg)] px-3.5 py-2.5 text-center text-sm font-semibold text-[var(--al-button-text)] hover:bg-[var(--al-button-bg-hover)] disabled:opacity-40'
              >
                {saving ? '保存中...' : '保存'}
              </button>
            </div>
          </form>
        )}
      </section>
      {cur?.key === 'theme' && (
        <aside>
          <strong>卡片效果示意</strong>
          <div className='cheese-sample' data-mode={setting('model')}>
            <div
              style={{ background: 'linear-gradient(' + angle + 'deg,' + hue + ',transparent)', opacity: custom ? Math.min(1, Math.max(0, opacity)) : 0.7 }}
            />
            <b>今日运势</b>
            <span>大 吉</span>宜与群友分享好消息
          </div>
          <small>示意主题与蒙版。背景图片及最终排版以机器人生成结果为准。</small>
        </aside>
      )}
    </div>
  );
}

// ---------------- 字段渲染 ----------------

function FieldInput({ field, onChange }: { field: Value; onChange: (v: any) => void }) {
  const inputClass =
    'block w-full rounded-md bg-[var(--al-input-bg)] border border-[var(--al-input-border)] px-3.5 py-2 text-base text-[var(--al-input-text)] placeholder:text-[var(--al-input-placeholder)] focus:outline-none focus:ring-2 focus:ring-[var(--al-primary-border)]';

  switch (field.component) {
    case 'text':
      return (
        <input
          id={'field-' + field.prop}
          type={field.prop === 'api_key' ? 'password' : 'text'}
          value={field.value ?? ''}
          placeholder={field.desc}
          onChange={e => onChange(e.target.value)}
          className={inputClass}
        />
      );

    case 'number':
      return (
        <input
          id={'field-' + field.prop}
          type='number'
          step='0.05'
          value={field.value ?? ''}
          placeholder={field.desc}
          onChange={e => onChange(Number(e.target.value))}
          className={inputClass}
        />
      );

    case 'textarea':
      return (
        <textarea
          id={'field-' + field.prop}
          rows={4}
          value={field.value ?? ''}
          placeholder={field.desc}
          onChange={e => onChange(e.target.value)}
          className={inputClass}
        />
      );

    case 'select':
      return (
        <select id={'field-' + field.prop} value={field.value ?? ''} onChange={e => onChange(e.target.value)} className={inputClass}>
          {(field.children ?? []).map((opt, i) => (
            <option key={i} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );

    case 'switch':
      return (
        <label className='flex items-center gap-3 cursor-pointer'>
          <button
            id={'field-' + field.prop}
            type='button'
            role='switch'
            aria-checked={!!field.value}
            onClick={() => onChange(!field.value)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              field.value ? 'bg-[var(--al-primary)]' : 'bg-[var(--al-card-hover)]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${field.value ? 'translate-x-6' : 'translate-x-1'}`}
            />
          </button>
          <span className='text-sm text-[var(--al-muted)]'>{field.desc}</span>
        </label>
      );

    default:
      return (
        <input
          id={'field-' + field.prop}
          type='text'
          value={field.value ?? ''}
          placeholder={field.desc}
          onChange={e => onChange(e.target.value)}
          className={inputClass}
        />
      );
  }
}
