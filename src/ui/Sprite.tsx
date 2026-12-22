import { useState } from 'react'

interface SpriteProps {
  src: string
  alt: string
  className?: string
  silhouette?: boolean
}

export function Sprite({ src, alt, className = '', silhouette = false }: SpriteProps) {
  const [error, setError] = useState(false)
  if (error) {
    return <div className={`sprite-fallback ${className}`} role="img" aria-label={alt} />
  }
  return (
    <img
      src={src}
      alt={alt}
      className={`${silhouette ? 'sprite-silhouette' : ''} ${className}`}
      loading="lazy"
      onError={() => setError(true)}
    />
  )
}
