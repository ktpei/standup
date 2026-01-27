export interface RegisterDeviceRequest {
  token: string;
  platform?: 'ios' | 'macos';
}

export interface DeviceResponse {
  id: string;
  is_active: boolean;
}
