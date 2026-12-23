export interface PopularSocialApp {
  id: string;
  name: string;
  url: string;
  category: string;
  bgFrom: string;
  bgTo: string;
  accent: string;
}

export const POPULAR_SOCIAL_APPS: PopularSocialApp[] = [
  {
    id: 'tiktok',
    name: 'TikTok',
    url: 'https://www.tiktok.com',
    category: 'Short Video',
    bgFrom: '#0F172A',
    bgTo: '#0A0A10',
    accent: '#25F4EE',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    url: 'https://www.facebook.com',
    category: 'Social Network',
    bgFrom: '#1D4ED8',
    bgTo: '#1E3A8A',
    accent: '#60A5FA',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    url: 'https://www.youtube.com',
    category: 'Video & Live',
    bgFrom: '#DC2626',
    bgTo: '#991B1B',
    accent: '#FCA5A5',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    url: 'https://www.whatsapp.com',
    category: 'Chat & Calls',
    bgFrom: '#15803D',
    bgTo: '#14532D',
    accent: '#4ADE80',
  },
  {
    id: 'telegram',
    name: 'Telegram',
    url: 'https://web.telegram.org',
    category: 'Messaging',
    bgFrom: '#0284C7',
    bgTo: '#0369A1',
    accent: '#38BDF8',
  },
  {
    id: 'discord',
    name: 'Discord',
    url: 'https://discord.com/app',
    category: 'Voice & Servers',
    bgFrom: '#4F46E5',
    bgTo: '#3730A3',
    accent: '#A5B4FC',
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    url: 'https://www.pinterest.com',
    category: 'Ideas & Boards',
    bgFrom: '#BE123C',
    bgTo: '#881337',
    accent: '#FDA4AF',
  },
  {
    id: 'twitch',
    name: 'Twitch',
    url: 'https://www.twitch.tv',
    category: 'Livestreams',
    bgFrom: '#7E22CE',
    bgTo: '#581C87',
    accent: '#C084FC',
  },
  {
    id: 'messenger',
    name: 'Messenger',
    url: 'https://www.messenger.com',
    category: 'Chat & Calls',
    bgFrom: '#2563EB',
    bgTo: '#9333EA',
    accent: '#93C5FD',
  },
];
