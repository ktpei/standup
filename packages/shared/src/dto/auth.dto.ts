export interface AppleAuthRequest {
  identity_token: string;
  authorization_code: string;
}

export interface AuthResponse {
  access_token: string;
  expires_in: number;
  user: {
    id: string;
    email: string | null;
  };
}
