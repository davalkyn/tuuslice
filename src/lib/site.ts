import settings from "../data/settings.json";

export { settings };

export const SITE_NAME = settings.brand;
export const SITE_DESCRIPTION =
  "tuuslice (2slice on Kick) streams games, writes code and builds AI tools for creators, including AuraClip. Live streams, videos, free streamer tools and guides.";

export const NAV = [
  { href: "/live/", label: "Live" },
  { href: "/videos/", label: "Videos" },
  { href: "/auraclip/", label: "AuraClip" },
  { href: "/tools/", label: "Free tools" },
  { href: "/guides/", label: "Guides" },
  { href: "/work-with-me/", label: "Work with me" },
] as const;

export const MORE = [
  { href: "/arcade/", label: "Arcade" },
  { href: "/blog/", label: "Blog" },
  { href: "/setup/", label: "Stream setup" },
  { href: "/community/", label: "Community" },
  { href: "/support/", label: "Support the stream" },
  { href: "/about/", label: "About" },
] as const;

export const SOCIALS = [
  { key: "kick", label: "Kick", href: settings.socials.kick, note: "Live streams" },
  { key: "tiktok", label: "TikTok", href: settings.socials.tiktok, note: "Clips" },
  { key: "youtube", label: "YouTube", href: settings.socials.youtube, note: "Videos and Shorts" },
  { key: "discord", label: "Discord", href: settings.socials.discord, note: "Hang out" },
  { key: "telegram", label: "Telegram", href: settings.socials.telegram, note: "Alerts" },
  { key: "x", label: "X", href: settings.socials.x, note: "Updates" },
] as const;

export const kickPlayerUrl = `https://player.kick.com/${settings.kickSlug}`;
export const kickChatUrl = `https://kick.com/popout/${settings.kickSlug}/chat`;

export const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
export const formatNumber = (n: number) => new Intl.NumberFormat("en", n >= 10000 ? { notation: "compact", maximumFractionDigits: 1 } : {}).format(n);

const s = settings.stats;
/** Public audience counts, biggest first. Zeroes stay hidden. */
export const STATS = [
  { label: "TikTok likes", value: s.tiktokLikes },
  { label: "TikTok followers", value: s.tiktokFollowers },
  { label: "Discord members", value: s.discordMembers },
  { label: "YouTube subscribers", value: s.youtubeSubscribers },
  { label: "Telegram subscribers", value: s.telegramMembers },
  { label: "Site visitors a month", value: s.monthlyVisitors },
].filter((x) => x.value > 0);
