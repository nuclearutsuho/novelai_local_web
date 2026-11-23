"use client";

import { MenuItem, TextField } from '@mui/material';
import { useI18n } from '@/i18n/I18nProvider';

/** 设置页与灵感卡片共用的图库来源选择。 */
export default function GallerySourceSelect({ value, onChange, disabled = false, hosted = false }) {
  const { t } = useI18n();
  return <TextField select fullWidth size="small" label={t('librarySettings.inspirationSource')}
    value={hosted ? 'default' : value} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
    {(hosted ? ['default'] : ['default', 'references', 'outputs']).map(source =>
      <MenuItem key={source} value={source}>{t(`librarySettings.${source}`)}</MenuItem>)}
  </TextField>;
}
