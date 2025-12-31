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
    
    @POST("api/device/status")
    suspend fun updateDeviceStatus(@Body request: DeviceStatusRequest): Response<ApiResponse<DeviceStatusResponse>>
    
    @GET("api/analytics/most-contacted/{userId}")
    suspend fun getMostContacted(@Path("userId") userId: String): Response<ApiResponse<List<MostContactedResponse>>>
    
    @POST("api/analytics/phone-analytics/{userId}")
    suspend fun sendPhoneAnalytics(@Path("userId") userId: String, @Body request: PhoneAnalyticsRequest): Response<ApiResponse<PhoneAnalyticsResponse>>
    
    @Multipart
    @POST("api/upload/cloudinary")
    suspend fun uploadToCloudinary(
        @Part("userId") userId: okhttp3.RequestBody,
        @Part("fileType") fileType: okhttp3.RequestBody,
        @Part file: okhttp3.MultipartBody.Part
    ): Response<ApiResponse<CloudinaryUploadResponse>>
    
    @POST("api/media/add")
    suspend fun addMedia(@Body request: MediaRequest): Response<ApiResponse<MediaResponse>>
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

// Device Status
data class DeviceStatusRequest(
    val userId: String,
    val isRunning: Boolean = true,
    val appVersion: String? = null,
    val deviceInfo: String? = null
)

data class DeviceStatusResponse(
    val id: Int,
    val user_id: String,
    val is_running: Boolean,
    val last_connection: String,
    val app_version: String?,
    val device_info: String?
)

// Analytics
data class MostContactedResponse(
    val phoneNumber: String,
    val contactName: String?,
    val callCount: Int,
    val totalDuration: Int,
    val incomingCount: Int,
    val outgoingCount: Int,
    val missedCount: Int,
    val lastCallTime: String
)

// Phone Analytics
data class PhoneAnalyticsRequest(
    val screenTime: Long? = null, // Total screen time in seconds
    val appUsage: List<AppUsageItem>? = null,
    val browserHistory: List<BrowserHistoryItem>? = null,
    val simCount: Int? = null,
    val runningApps: List<RunningAppItem>? = null
)

data class AppUsageItem(
    val packageName: String,
    val appName: String,
    val usageTime: Long, // in seconds
    val lastUsed: String
)

data class BrowserHistoryItem(
    val url: String,
    val title: String?,
    val visitCount: Int,
    val lastVisit: String
)

data class RunningAppItem(
    val packageName: String,
    val appName: String,
    val isSystemApp: Boolean
)

data class PhoneAnalyticsResponse(
    val screenTime: Long?,
    val appUsage: List<AppUsageItem>?,
    val browserHistory: List<BrowserHistoryItem>?,
    val simCount: Int?,
    val runningApps: List<RunningAppItem>?,
    val receivedAt: String
)

// Media Upload
data class CloudinaryUploadResponse(
    val url: String,
    val publicId: String,
    val width: Int?,
    val height: Int?,
    val format: String,
    val bytes: Long,
    val duration: Int?
)

data class MediaRequest(
    val userId: String,
    val fileName: String,
    val filePath: String?,
    val cloudinaryUrl: String,
    val cloudinaryPublicId: String?,
    val fileType: String, // "image" or "video"
    val fileSize: Long?,
    val mimeType: String?,
    val width: Int?,
    val height: Int?,
    val duration: Int?,
    val timestamp: String
)

data class MediaResponse(
    val id: Int,
    val user_id: String,
    val file_name: String,
    val file_path: String?,
    val cloudinary_url: String,
    val cloudinary_public_id: String?,
    val file_type: String,
    val file_size: Long?,
    val mime_type: String?,
    val width: Int?,
    val height: Int?,
    val duration: Int?,
    val timestamp: String,
    val created_at: String
)

