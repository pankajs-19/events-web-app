import type { Coordinates } from './map';

export interface UpcomingEvent {
  id: string;
  title: string;
  /** Person who created the event and sent the invite */
  creatorName: string;
  /** Group or friend circle from where this event was created */
  groupName: string;
  /** Formatted calendar date & time (e.g., "Sat, Jan 9 · 6:00 PM") */
  dateLabel: string;
  /** Short venue / neighborhood label displayed on cards */
  locationName: string;
  /** Full address shown in detail view */
  address: string;
  coordinates: Coordinates;
  /** Short, casual single-sentence human note */
  description: string;
  imageUrl: string;
  /** Optional entry tag */
  priceLabel?: string;
}
