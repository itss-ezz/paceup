import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { AppLanguage, ZoneType } from '../types/paceup';

interface ZoneBadgeProps {
  zone: ZoneType;
  overridden?: boolean;
  language?: AppLanguage;
}

export function ZoneBadge({ zone, overridden, language = 'en' }: ZoneBadgeProps) {
  const styles: Record<ZoneType, { wrap: string; labelEn: string; labelHi: string; Icon: typeof AlertTriangle }> = {
    red: {
      wrap: 'text-rose-700 bg-rose-50 border-rose-200',
      labelEn: 'Red Zone',
      labelHi: 'लाल क्षेत्र',
      Icon: AlertTriangle,
    },
    yellow: {
      wrap: 'text-amber-700 bg-amber-50 border-amber-200',
      labelEn: 'Yellow Zone',
      labelHi: 'पीला क्षेत्र',
      Icon: Clock,
    },
    green: {
      wrap: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      labelEn: 'Green Zone',
      labelHi: 'हरा क्षेत्र',
      Icon: CheckCircle2,
    },
  };

  const cfg = styles[zone];
  const Icon = cfg.Icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 ${cfg.wrap}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{language === 'hi' ? cfg.labelHi : cfg.labelEn}</span>
      {overridden ? <span className="text-[11px] opacity-75">· {language === 'hi' ? 'कस्टम' : 'Custom'}</span> : null}
    </span>
  );
}

interface ZoneSwitcherProps {
  value: ZoneType;
  onChange: (zone: ZoneType) => void;
  compact?: boolean;
  language?: AppLanguage;
}

export function ZoneSwitcher({ value, onChange, compact, language = 'en' }: ZoneSwitcherProps) {
  const options: { id: ZoneType; labelEn: string; labelHi: string; active: string; Icon: typeof AlertTriangle }[] = [
    { id: 'red', labelEn: 'Red', labelHi: 'लाल', active: 'bg-rose-600 text-white', Icon: AlertTriangle },
    { id: 'yellow', labelEn: 'Yellow', labelHi: 'पीला', active: 'bg-amber-500 text-white', Icon: Clock },
    { id: 'green', labelEn: 'Green', labelHi: 'हरा', active: 'bg-emerald-600 text-white', Icon: CheckCircle2 },
  ];

  return (
    <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200 shrink-0" role="group" aria-label="Chapter mastery zone">
      {options.map((opt) => {
        const Icon = opt.Icon;
        const isActive = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`inline-flex items-center gap-1 ${compact ? 'px-2 py-1 text-xs' : 'px-2.5 py-1.5 text-xs'} font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isActive ? opt.active : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Icon className="w-3 h-3 shrink-0" />
            <span>{language === 'hi' ? opt.labelHi : opt.labelEn}</span>
          </button>
        );
      })}
    </div>
  );
}
