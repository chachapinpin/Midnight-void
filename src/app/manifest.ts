import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'MIDNIGHT VOID - 무료 웹소설 아카이브',
    short_name: 'MIDNIGHT VOID',
    description: 'BL · GL · 로맨스 1차 오리지널부터 2차 창작까지 감상하는 무료 웹소설 공간',
    start_url: '/',
    display: 'standalone',
    background_color: '#090a0f',
    theme_color: '#090a0f',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}