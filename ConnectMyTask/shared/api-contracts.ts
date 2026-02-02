// Task-related DTOs
export interface TaskDTO {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  status: TaskStatus;
  location: string;
  latitude?: number;
  longitude?: number;
  budget?: number;
  aiSuggestedPrice?: number;
  deadline?: string;
  clientId: string;
  providerId?: string;
  matchingScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskDTO {
  title: string;
  description: string;
  category: TaskCategory;
  location: string;
  latitude?: number;
  longitude?: number;
  budget?: number;
  deadline?: string;
}

export interface TaskResponseDTO {
  success: boolean;
  data?: TaskDTO;
  message?: string;
  error?: string;
}

// AI Service Contracts
export interface PricePredictionRequest {
  category: string;
  location: string;
  budget: number;
  complexity?: string;
  urgency?: string;
  clientRating?: number;
}

export interface PricePredictionResponse {
  success: boolean;
  aiSuggestedPrice: number;
  currency: string;
  confidence: number;
}

export interface ProviderMatchRequest {
  taskId: string;
  providerIds: string[];
  taskCategory: string;
  location: {
    latitude: number;
    longitude: number;
  };
  budget: number;
}

export interface ProviderMatchResponse {
  success: boolean;
  taskId: string;
  matches: ProviderMatch[];
  algorithm: string;
}

export interface ProviderMatch {
  providerId: string;
  matchScore: number;
  estimatedPrice: number;
  distanceKm: number;
}

// IoT Tracking Contracts
export interface LocationUpdateDTO {
  taskId: string;
  providerId: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  speed?: number;
  timestamp: string;
}

export interface TrackingVerification {
  isValid: boolean;
  distanceFromTask: number;
  isAtLocation: boolean;
  timestamp: string;
}

// Enums
export enum TaskCategory {
  DELIVERY = 'DELIVERY',
  HOME_REPAIR = 'HOME_REPAIR',
  CLEANING = 'CLEANING',
  IT_SUPPORT = 'IT_SUPPORT',
  PERSONAL_ASSISTANT = 'PERSONAL_ASSISTANT',
  OTHER = 'OTHER'
}

export enum TaskStatus {
  POSTED = 'POSTED',
  BIDDING = 'BIDDING',
  ASSIGNED = 'ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum UserRole {
  CLIENT = 'CLIENT',
  PROVIDER = 'PROVIDER',
  ADMIN = 'ADMIN'
}