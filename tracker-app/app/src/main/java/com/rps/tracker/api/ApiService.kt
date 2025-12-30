package com.rps.tracker.api

import retrofit2.Response
import retrofit2.http.*

interface ApiService {
    
    @POST("api/location/add")
    suspend fun addLocation(@Body request: LocationRequest): Response<ApiResponse<LocationResponse>>
    
    @POST("api/calls/add")
    suspend fun addCall(@Body request: CallRequest): Response<ApiResponse<CallResponse>>
    
    @POST("api/sms/add")
    suspend fun addSms(@Body request: SmsRequest): Response<ApiResponse<SmsResponse>>
    
    @POST("api/notifications/add")
    suspend fun addNotification(@Body request: NotificationRequest): Response<ApiResponse<NotificationResponse>>
}

data class ApiResponse<T>(
    val success: Boolean,
    val message: String?,
    val data: T?
)

// Location
data class LocationRequest(
    val userId: String,
    val latitude: Double,
    val longitude: Double,
    val accuracy: Double?,
    val timestamp: String
)

data class LocationResponse(
    val id: Int,
    val user_id: String,
    val latitude: Double,
    val longitude: Double,
    val accuracy: Double?,
    val timestamp: String
)

// Calls
data class CallRequest(
    val userId: String,
    val phoneNumber: String,
    val contactName: String?,
    val callType: String, // incoming, outgoing, missed
    val duration: Int,
    val timestamp: String
)

data class CallResponse(
    val id: Int,
    val user_id: String,
    val phone_number: String,
    val contact_name: String?,
    val call_type: String,
    val duration: Int,
    val timestamp: String
)

// SMS
data class SmsRequest(
    val userId: String,
    val phoneNumber: String,
    val messageContent: String,
    val direction: String, // incoming, outgoing
    val timestamp: String
)

data class SmsResponse(
    val id: Int,
    val user_id: String,
    val phone_number: String,
    val message_content: String,
    val direction: String,
    val timestamp: String
)

// Notifications
data class NotificationRequest(
    val userId: String,
    val title: String,
    val message: String,
    val type: String,
    val timestamp: String,
    val read: Boolean = false
)

data class NotificationResponse(
    val id: Int,
    val user_id: String,
    val title: String,
    val message: String,
    val type: String,
    val timestamp: String,
    val read: Boolean
)

