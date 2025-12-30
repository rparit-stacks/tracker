import axios from 'axios';

const API_URL = '/api';

export const apiClient = axios.create({
    baseURL: API_URL,
    timeout: 10000
});

// Types
export interface Notification {
    id: number;
    user_id: number;
    title: string;
    message: string;
    type: string;
    timestamp: string;
    read: boolean;
    created_at: string;
}

export interface SMS {
    id: number;
    user_id: number;
    phone_number: string;
    message_content: string;
    direction: 'incoming' | 'outgoing';
    timestamp: string;
    created_at: string;
}

export interface CallLog {
    id: number;
    user_id: number;
    phone_number: string;
    contact_name?: string;
    call_type: 'incoming' | 'outgoing' | 'missed';
    duration: number;
    timestamp: string;
    created_at: string;
}

export interface Location {
    id: number;
    user_id: number;
    latitude: number;
    longitude: number;
    accuracy?: number;
    timestamp: string;
    created_at: string;
}

// Notifications API
export const notificationsAPI = {
    add: (userId: number, data: Omit<Notification, 'id' | 'user_id' | 'created_at'>) =>
        apiClient.post<{ success: boolean; data: Notification }>('/notifications/add', {
            userId,
            ...data
        }),
    getByUser: (userId: number, limit = 50, offset = 0) =>
        apiClient.get<{ success: boolean; data: Notification[] }>(`/notifications/user/${userId}`, {
            params: { limit, offset }
        }),
    delete: (notificationId: number) =>
        apiClient.delete<{ success: boolean }>(`/notifications/${notificationId}`)
};

// SMS API
export const smsAPI = {
    add: (userId: number, data: Omit<SMS, 'id' | 'user_id' | 'created_at'>) =>
        apiClient.post<{ success: boolean; data: SMS }>('/sms/add', {
            userId,
            ...data
        }),
    getByUser: (userId: number, direction?: string, limit = 50, offset = 0) =>
        apiClient.get<{ success: boolean; data: SMS[] }>(`/sms/user/${userId}`, {
            params: { direction, limit, offset }
        }),
    delete: (smsId: number) =>
        apiClient.delete<{ success: boolean }>(`/sms/${smsId}`)
};

// Calls API
export const callsAPI = {
    add: (userId: number, data: Omit<CallLog, 'id' | 'user_id' | 'created_at'>) =>
        apiClient.post<{ success: boolean; data: CallLog }>('/calls/add', {
            userId,
            ...data
        }),
    getByUser: (userId: number, callType?: string, limit = 50, offset = 0) =>
        apiClient.get<{ success: boolean; data: CallLog[] }>(`/calls/user/${userId}`, {
            params: { callType, limit, offset }
        }),
    getStats: (userId: number) =>
        apiClient.get<{
            success: boolean;
            data: {
                totalCalls: number;
                totalDuration: number;
                incomingCalls: number;
                outgoingCalls: number;
                missedCalls: number;
            };
        }>(`/calls/stats/${userId}`),
    delete: (callLogId: number) =>
        apiClient.delete<{ success: boolean }>(`/calls/${callLogId}`)
};

// Location API
export const locationAPI = {
    add: (userId: number, data: Omit<Location, 'id' | 'user_id' | 'created_at'>) =>
        apiClient.post<{ success: boolean; data: Location }>('/location/add', {
            userId,
            ...data
        }),
    getCurrent: (userId: number) =>
        apiClient.get<{ success: boolean; data: Location | null }>(`/location/current/${userId}`),
    getHistory: (userId: number, limit = 100, offset = 0, startDate?: string, endDate?: string) =>
        apiClient.get<{ success: boolean; data: Location[] }>(`/location/history/${userId}`, {
            params: { limit, offset, startDate, endDate }
        }),
    delete: (locationId: number) =>
        apiClient.delete<{ success: boolean }>(`/location/${locationId}`)
};
