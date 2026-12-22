import { useState } from 'react'

interface SpriteProps {
  src: string
  alt: string
  className?: string
  silhouette?: boolean
}

export function Sprite({ src, alt, className = '', silhouette = false }: SpriteProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (failedSrc === src) {
    return <div className={`sprite-fallback ${className}`.trim()} role="img" aria-label={alt} />
  }
  return (
    <img
      src={src}
      alt={alt}
      className={`sprite ${silhouette ? 'sprite-silhouette' : ''} ${className}`.trim()}
      loading="lazy"
      onError={() => setFailedSrc(src)}
    />
  )
}
