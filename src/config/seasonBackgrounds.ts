import { SeasonKey } from '../types';

/**
 * Independent replaceable URL constants for 4-season backgrounds.
 * Swap SUMMER_BG_URL here whenever replacing the summer backdrop asset.
 */
export const SPRING_BG_URL = './seasons/spring.jpg';
export const SUMMER_BG_URL = './seasons/summer.jpg';
export const AUTUMN_BG_URL = './seasons/autumn.jpg';
export const WINTER_BG_URL = './seasons/winter.jpg';

export const SEASON_BG_URLS: Record<SeasonKey, string> = {
  spring: SPRING_BG_URL,
  summer: SUMMER_BG_URL,
  autumn: AUTUMN_BG_URL,
  winter: WINTER_BG_URL,
};
