import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const svg = `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" rx="112" fill="#e03131"/>
  <circle cx="256" cy="256" r="170" fill="#ffffff"/>
  <path d="M86 256 a170 170 0 0 1 340 0 Z" fill="#e03131"/>
  <rect x="86" y="244" width="340" height="24" fill="#212529"/>
  <circle cx="256" cy="256" r="48" fill="#212529"/>
  <circle cx="256" cy="256" r="18" fill="#ffffff"/>
</svg>`

await mkdir('public/icons', { recursive: true })
await sharp(Buffer.from(svg)).resize(512).png().toFile('public/icons/pwa-512x512.png')
await sharp(Buffer.from(svg)).resize(192).png().toFile('public/icons/pwa-192x192.png')
await sharp(Buffer.from(svg)).resize(180).png().toFile('public/icons/apple-touch-icon.png')
console.log('OK — iconos generados en public/icons/')
