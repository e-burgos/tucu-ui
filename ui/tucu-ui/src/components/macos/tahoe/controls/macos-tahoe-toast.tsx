'use client';

import { createPortal } from 'react-dom';
import { cn } from '../../../../libs/cn';
import { IToast } from '../../../../hooks/use-toast-store';
import { useToastQueue } from '../../../notifications/use-toast-queue';
import { usePortalContainer } from '../../../../themes/components/theme-scope/portal-container';
import { useTucuMessages } from '../../../../libs/i18n/use-tucu-messages';
import {
  MacOSTahoeNotificationBanner,
  MacOSTahoeNotificationVariant,
} from './notification-banner-tahoe';

// ─── Helpers ───────────────────────────────────────────────────

function mapVariant(variant: IToast['variant']): MacOSTahoeNotificationVariant {
  switch (variant) {
    case 'destructive':
      return 'error';
    case 'success':
      return 'success';
    case 'warning':
      return 'warning';
    default:
      return 'info';
  }
}

// ─── MacOSTahoeToast ───────────────────────────────────────────────────

export function MacOSTahoeToast() {
  const messages = useTucuMessages();
  const portalContainer = usePortalContainer();
  const { toasts, dismiss, regionHandlers } = useToastQueue(300);

  if (toasts.length === 0) return null;

  return createPortal(
    <div
      role="region"
      aria-label={messages.toast.region}
      data-tucu="toast-container"
      className="pointer-events-none fixed top-4 right-4 z-[10050] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2"
      {...regionHandlers}
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto transform transition-all duration-300 ease-in-out motion-reduce:transition-none',
            toast.dismissing
              ? 'translate-x-full opacity-0'
              : 'translate-x-0 opacity-100'
          )}
        >
          <MacOSTahoeNotificationBanner
            title={toast.title || ''}
            message={toast.message}
            variant={mapVariant(toast.variant)}
            dismissible
            onDismiss={() => dismiss(toast.id)}
          />
        </div>
      ))}
    </div>,
    portalContainer ?? document.body
  );
}

export default MacOSTahoeToast;
