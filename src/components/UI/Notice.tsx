import React from 'react';

type NoticeVariant = 'success' | 'error' | 'info';

interface NoticeProps {
  children: React.ReactNode;
  variant?: NoticeVariant;
  className?: string;
  onClose?: () => void;
}

const Notice: React.FC<NoticeProps> = ({
  children,
  variant = 'info',
  className = '',
  onClose,
}) => {
  return (
    <div className={`ui-notice ui-notice-${variant} ${className}`.trim()} role="status">
      <span>{children}</span>
      {onClose && (
        <button type="button" onClick={onClose}>
          Закрыть
        </button>
      )}
    </div>
  );
};

export default Notice;
