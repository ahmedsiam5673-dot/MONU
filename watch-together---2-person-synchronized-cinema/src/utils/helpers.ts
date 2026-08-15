import { DemoPreset } from '../types';

export const DEMO_PRESETS: DemoPreset[] = [
  {
    label: 'Big Buck Bunny (4K)',
    tag: 'Animation / Open Movie',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    metadata: {
      title: 'Big Buck Bunny (4K Open Cinema)',
      thumbnail: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80',
      description: 'The Blender Foundation open movie classic rendered in crystal-clear quality.',
      duration: 596,
      sourceName: 'Blender Studio',
    },
  },
  {
    label: 'Tears of Steel (Sci-Fi)',
    tag: 'Sci-Fi / VFX Demo',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    metadata: {
      title: 'Tears of Steel (Sci-Fi Short)',
      thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&q=80',
      description: 'Sci-fi short film set in a dystopian future exploring visual effects technology.',
      duration: 734,
      sourceName: 'Mango Open Movie',
    },
  },
  {
    label: 'Sintel (Fantasy Quest)',
    tag: 'Fantasy / 3D Cinema',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    metadata: {
      title: 'Sintel (Fantasy Animation)',
      thumbnail: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&q=80',
      description: 'An epic tale of a lonely girl on a quest to rescue her beloved baby dragon.',
      duration: 888,
      sourceName: 'Durian Open Movie',
    },
  },
  {
    label: 'Elephants Dream (Surreal)',
    tag: 'CGI / Surreal 3D',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    metadata: {
      title: 'Elephants Dream (Surreal 3D)',
      thumbnail: 'https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?w=800&q=80',
      description: 'The world’s first open-source computer-animated film featuring an intricate machine world.',
      duration: 654,
      sourceName: 'Orange Open Movie',
    },
  },
];

export const AVATAR_OPTIONS = ['🍿', '🎬', '🥤', '🍕', '🐱', '🚀', '⭐', '🎧', '👾', '🔥', '🦊', '🐼'];

export function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}:${remMins < 10 ? '0' : ''}${remMins}:${secs < 10 ? '0' : ''}${secs}`;
  }
  return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
}
