export interface StremioVideo {
  id: string;
  title?: string;
  season?: number;
  episode?: number;
  released?: string;
  thumbnail?: string;
  overview?: string;
}

export interface StremioMeta {
  id: string;
  type: "movie" | "series";
  name: string;
  poster?: string;
  logo?: string;
  background?: string;
  year?: string;
  releaseInfo?: string;
  imdb_id?: string;
  moviedb_id?: number;
  genres?: string[];
  imdbRating?: string | number;
  description?: string;
  cast?: string[];
  director?: string[];
  runtime?: string;
  country?: string;
  videos?: StremioVideo[];
}

export interface StremioStream {
  name?: string;
  title?: string;
  url?: string;
  size_bytes?: number;
  subtitles?: StremioSubtitle[];
  behaviorHints?: {
    bingeGroup?: string;
    videoSize?: number;
    filename?: string;
    notWebReady?: boolean;
    proxyHeaders?: {
      request?: Record<string, string>;
    };
  };
}

export interface StremioSubtitle {
  id?: string;
  url: string;
  lang: string;
}

export interface StreamingQualityOption {
  id: string;
  label: string;
  qualityBadge: string;
  formatTags?: string[];
  file_name: string;
  caption?: string;
  file_size: number;
  streamUrl: string;
  isMain: boolean;
  audioBadges?: string[];
  media_info?: {
    resolution?: string;
    source_format?: string;
    video_codec?: string;
    audio_channel?: string;
    languages?: string[];
    languages_str?: string;
  };
}

export interface MovieMetadata {
  id: string; // e.g. tt10872600
  type: "movie" | "series";
  cleanTitle: string;
  year?: string | null;
  resolutionBadge: string;
  audioBadges: string[];
  codecBadge?: string;
  genres: string[];
  runtimeFormatted: string;
  rating: number;
  ageRating: string;
  overview: string;
  cast: string[];
  director: string;
  posterBg: string;
  backdropBg: string;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  logoUrl?: string | null;
  tmdbId?: number;
  imdbId?: string;
  trailerQuery: string;
  country?: string;
  qualities: StreamingQualityOption[];
  subtitles?: StremioSubtitle[];
  videos?: StremioVideo[];
  isAvailable: boolean;
  isSplit?: boolean;
  splitPartsCount?: number;
  primaryMedia?: {
    tmdb_id?: number;
    date?: string;
    extra_metadata?: Record<string, any>;
  };
}
