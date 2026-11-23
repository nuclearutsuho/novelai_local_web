'use client';

import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';

/** 托管版不接收外部文字模型密钥；保留旧漫画组件的设置入口并说明使用位置。 */
export default function ComicLLMSettings({ open, language, disabled, onClose }) {
  const zh = language === 'zh';
  return <Dialog open={open} onClose={disabled ? undefined : onClose} fullWidth maxWidth="xs">
    <DialogTitle>{zh ? '漫画设置' : 'Comic settings'}</DialogTitle>
    <DialogContent><DialogContentText>
      {zh ? '请从 Studio 使用漫画功能。托管版不提供外部文字模型配置。' : 'Use comics in Studio. External language model settings are not available in the hosted version.'}
    </DialogContentText></DialogContent>
    <DialogActions><Button onClick={onClose} disabled={disabled}>{zh ? '关闭' : 'Close'}</Button></DialogActions>
  </Dialog>;
}
