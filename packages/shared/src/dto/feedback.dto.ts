export type FeedbackType =
  | 'more_like_this'
  | 'less_like_this'
  | 'mute_topic'
  | 'mute_entity'
  | 'mute_source';

export interface FeedbackRequest {
  story_id: string;
  feedback_type: FeedbackType;
  target_type?: 'topic' | 'entity' | 'source';
  target_value?: string;
}

export interface FeedbackResponse {
  success: boolean;
}
