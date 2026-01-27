export type InterestType = 'topic' | 'entity' | 'company' | 'person' | 'country';

export interface InterestDTO {
  id: string;
  interest_type: InterestType;
  value: string;
  weight: number;
  is_muted: boolean;
}

export interface CreateInterestRequest {
  interest_type: InterestType;
  value: string;
}

export interface InterestsResponse {
  interests: InterestDTO[];
}
