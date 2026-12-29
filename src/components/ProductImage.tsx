import { useState, useEffect } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ProductImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-[#1B1712] via-[#13110D] to-[#0D0B09] text-[#D4AF37]/60 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          viewBox="0 0 48 48"
          className="h-10 w-10 text-[#D4AF37]/45"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          aria-hidden="true"
        >
          <path d="M24 8l12 12-12 20L12 20 24 8z" />
          <path d="M12 20h24" />
          <path d="M18 20l6 20 6-20" />
          <path d="M18 20l6-12 6 12" />
        </svg>
        {fallbackLabel && (
          <span className="mt-2 px-3 text-[11px] text-[#8E826E] text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      loading="lazy"
      className={`object-cover object-center ${className}`}
    />
  );
}
