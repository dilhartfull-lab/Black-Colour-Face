import { ExternalLink, MessageCircle, Music, Orbit, Play, Sparkles, Users } from 'lucide-react';
import type { TranslationStrings } from '../i18n';

export interface ChannelLinkItem {
  id: string;
  name: string;
  platform: 'YouTube' | 'Facebook' | 'TikTok' | 'WhatsApp';
  category: 'channel' | 'community';
  description: string;
  ctaKey: 'watchYoutube' | 'listenYoutube' | 'openFacebook' | 'followTiktok' | 'joinGroup';
  groupNumber?: number;
  url: string;
}

export const COMMUNITY_LINKS: ChannelLinkItem[] = [
  {
    id: 'yt-nebula-signal',
    name: 'Nebula Signal',
    platform: 'YouTube',
    category: 'channel',
    description: 'Deep-space documentaries, cosmic mysteries, and universe exploration videos.',
    ctaKey: 'watchYoutube',
    url: 'https://www.youtube.com/@TheNebulaSignal',
  },
  {
    id: 'yt-black-face-bcf',
    name: 'Black Face',
    platform: 'YouTube',
    category: 'channel',
    description: 'Original AI-crafted songs paired with custom AI-generated music videos.',
    ctaKey: 'listenYoutube',
    url: 'https://www.youtube.com/@black-face-BCF',
  },
  {
    id: 'fb-cosmic-wonders',
    name: 'Cosmic Wonders',
    platform: 'Facebook',
    category: 'channel',
    description: 'Universe discoveries, astronomy highlights, and space stories on Facebook.',
    ctaKey: 'openFacebook',
    url: 'https://www.facebook.com/profile.php?id=61596056349778',
  },
  {
    id: 'tt-nebula-signal',
    name: 'Nebula Signal',
    platform: 'TikTok',
    category: 'channel',
    description: 'Short-form universe facts, galaxies, and quick cosmic breakdowns on TikTok.',
    ctaKey: 'followTiktok',
    url: 'https://www.tiktok.com/@thenebulasignal',
  },
  {
    id: 'wa-group-connect',
    name: 'Community Group 1 · Connect',
    platform: 'WhatsApp',
    category: 'community',
    description: 'Connect directly with members, creators, and fellow universe & AI enthusiasts.',
    ctaKey: 'joinGroup',
    groupNumber: 1,
    url: 'https://chat.whatsapp.com/FqcGA1KCmcV3FttzE6m64K',
  },
  {
    id: 'wa-group-info',
    name: 'Community Group 2 · Information',
    platform: 'WhatsApp',
    category: 'community',
    description: 'Daily updates, space news, helpful tips, and knowledge-sharing announcements.',
    ctaKey: 'joinGroup',
    groupNumber: 2,
    url: 'https://chat.whatsapp.com/I0J5f4YIjtCDOjV7eTeg8c',
  },
  {
    id: 'wa-group-entertainment',
    name: 'Community Group 3 · Entertainment',
    platform: 'WhatsApp',
    category: 'community',
    description: 'AI music drops, fun discussions, entertainment clips, and community hangouts.',
    ctaKey: 'joinGroup',
    groupNumber: 3,
    url: 'https://chat.whatsapp.com/DBKu5mRRqXg5hVdwPkh1HI',
  },
];

function PlatformMark({ item }: { item: ChannelLinkItem }) {
  if (item.id === 'yt-black-face-bcf') {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400">
        <Music className="h-5 w-5" aria-hidden="true" />
      </span>
    );
  }
  if (item.platform === 'YouTube') {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400">
        <Play className="h-5 w-5" aria-hidden="true" />
      </span>
    );
  }
  if (item.platform === 'Facebook') {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
        <Orbit className="h-5 w-5" aria-hidden="true" />
      </span>
    );
  }
  if (item.platform === 'TikTok') {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white">
        <Sparkles className="h-5 w-5" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
    </span>
  );
}

function getButtonStyle(platform: ChannelLinkItem['platform']): string {
  switch (platform) {
    case 'YouTube':
      return 'bg-red-600 hover:bg-red-700 text-white';
    case 'Facebook':
      return 'bg-blue-600 hover:bg-blue-700 text-white';
    case 'TikTok':
      return 'bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900';
    case 'WhatsApp':
      return 'bg-emerald-600 hover:bg-emerald-700 text-white';
  }
}

export function CommunityLinks({ t }: { t: TranslationStrings }) {
  const mediaChannels = COMMUNITY_LINKS.filter((item) => item.category === 'channel');
  const whatsappGroups = COMMUNITY_LINKS.filter((item) => item.category === 'community');

  return (
    <section
      aria-labelledby="channels-community-heading"
      className="mt-16 border-t border-slate-200 dark:border-slate-800 pt-12"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
        <div>
          <h2
            id="channels-community-heading"
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            {t.channelsHeading}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t.channelsSubtitle}
          </p>
        </div>
      </div>

      {/* 4 Official Media Channel Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {mediaChannels.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-xs hover:shadow-md transition-shadow"
          >
            <div>
              <div className="flex items-start gap-3">
                <PlatformMark item={item} />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {item.platform}
                  </p>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {item.name}
                  </h3>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {item.description}
              </p>
            </div>

            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${getButtonStyle(item.platform)}`}
            >
              <span>{t[item.ctaKey]}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        ))}
      </div>

      {/* 3 WhatsApp Community Group Buttons */}
      <div className="mt-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
          <Users className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>{t.whatsappHeading}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {whatsappGroups.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 shadow-xs hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-start gap-3">
                  <PlatformMark item={item} />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      WhatsApp Group
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.name}
                    </h3>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.description}
                </p>
              </div>

              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {t.joinGroup} {item.groupNumber}
                </span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
