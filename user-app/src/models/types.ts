// Types for all data models

export interface Notification {
    id?: number;
    userId: string;
    title: string;
    message: string;
    type: string; // 'alert', 'info', 'warning'
    timestamp: string;
    read: boolean;
    created_at?: string;
}

export interface SMS {
    id?: number;
    userId: string;
    phoneNumber: string;
    messageContent: string;
    direction: 'incoming' | 'outgoing'; // incoming or outgoing
    timestamp: string;
    created_at?: string;
}

export interface CallLog {
    id?: number;
    userId: string;
    phoneNumber: string;
    contactName?: string;
    callType: 'incoming' | 'outgoing' | 'missed'; // incoming, outgoing, missed
    duration: number; // in seconds
    timestamp: string;
    created_at?: string;
}

export interface LiveLocation {
    id?: number;
    userId: string;
    latitude: number;
    longitude: number;
    accuracy: number; // in meters
    timestamp: string;
    created_at?: string;
}

export interface User {
    id?: number;
    phone: string;
    deviceId: string;
    name?: string;
    email?: string;
    created_at?: string;
    updated_at?: string;
}
