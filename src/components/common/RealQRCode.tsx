import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface RealQRCodeProps {
  value: string;
  size?: number;
  className?: string;
  alt?: string;
}

export const RealQRCode: React.FC<RealQRCodeProps> = ({
  value,
  size = 200,
  className = '',
  alt = 'Scannable MediConnect QR Code'
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    const text = (value || 'MEDICONNECT').trim();

    QRCode.toDataURL(text, {
      width: Math.max(size * 2, 256),
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    })
      .then(url => {
        if (active) setDataUrl(url);
      })
      .catch(err => {
        console.error('QR generation failed:', err);
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-lg bg-slate-200 animate-pulse ${className}`}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={alt}
      width={size}
      height={size}
      className={`block rounded-lg select-none ${className}`}
    />
  );
};
