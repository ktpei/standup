export type ImpactThreshold = 'critical' | 'important' | 'broad';
export type Depth = 'tldr' | 'bullets' | 'context';
export type Tone = 'neutral' | 'brew' | 'professional';
export type Cadence = 'instant' | 'digest';

export interface UserSettingsDTO {
  impact_threshold: ImpactThreshold;
  depth: Depth;
  tone: Tone;
  cadence: Cadence;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  max_pushes_per_day: number;
}

export interface UpdateSettingsRequest {
  impact_threshold?: ImpactThreshold;
  depth?: Depth;
  tone?: Tone;
  cadence?: Cadence;
  quiet_hours_start?: string | null;
  quiet_hours_end?: string | null;
  max_pushes_per_day?: number;
}
