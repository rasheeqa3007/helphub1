import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8080/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("helphub_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export type Role = "ADMIN" | "VOLUNTEER" | "REQUESTER";
export type HelpStatus = "PENDING" | "APPROVED" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "REJECTED" | "CANCELLED";

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  location?: string;
  skills?: string;
  interests?: string;
  availability?: string;
  createdAt?: string;
}

export interface HelpRequest {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: string;
  location: string;
  contactDetails: string;
  requiredDate?: string;
  status: HelpStatus;
  createdAt: string;
  requester?: User | null;
  volunteerName?: string;
  assignmentId?: number;
}

export interface CommunityEvent {
  id: number;
  title: string;
  description: string;
  location: string;
  startsAt: string;
  capacity?: number;
  registeredCount: number;
  organizerName: string;
}

export interface DonationCampaign {
  id: number;
  title: string;
  description: string;
  location: string;
  targetAmount?: number;
  pledgedAmount: number;
  contributors: number;
  endsAt?: string;
  organizerName: string;
}

export interface VolunteerStats {
  totalTasks: number;
  activeTasks: number;
  completedTasks: number;
  availableRequests: number;
}

export interface DashboardStats {
  totalUsers: number;
  totalVolunteers: number;
  totalRequests: number;
  pendingRequests: number;
  completedRequests: number;
  activeEvents: number;
  requestsByCategory: { name: string; value: number }[];
  requestsByStatus: { name: string; value: number }[];
  monthlyCompleted: { name: string; value: number }[];
  volunteerParticipation: { name: string; value: number }[];
  recentActivity: { id: number; action: string; entityType: string; entityId?: number; actorName?: string; createdAt: string }[];
}

export default api;
