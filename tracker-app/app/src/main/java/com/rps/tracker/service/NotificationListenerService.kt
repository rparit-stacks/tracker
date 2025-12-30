package com.rps.tracker.service

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import com.rps.tracker.api.ApiClient
import com.rps.tracker.api.NotificationRequest
import com.rps.tracker.utils.DeviceUtils
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.util.*

class TrackerNotificationListenerService : NotificationListenerService() {
    
    override fun onNotificationPosted(sbn: StatusBarNotification) {
        super.onNotificationPosted(sbn)
        
        val notification = sbn.notification
        val title = notification.extras?.getCharSequence("android.title")?.toString() ?: "No Title"
        val text = notification.extras?.getCharSequence("android.text")?.toString() ?: ""
        val packageName = sbn.packageName
        
        sendNotificationToServer(
            title = title,
            message = text,
            type = "info",
            packageName = packageName
        )
    }
    
    private fun sendNotificationToServer(title: String, message: String, type: String, packageName: String) {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val deviceId = DeviceUtils.getDeviceId(this@NotificationListenerService)
                val request = NotificationRequest(
                    userId = deviceId,
                    title = "$packageName: $title",
                    message = message,
                    type = type,
                    timestamp = Date().toInstant().toString(),
                    read = false
                )
                
                val response = ApiClient.apiService.addNotification(request)
                if (response.isSuccessful) {
                    android.util.Log.d("NotificationListener", "Notification logged successfully")
                } else {
                    android.util.Log.e("NotificationListener", "Failed to log notification: ${response.message()}")
                }
            } catch (e: Exception) {
                android.util.Log.e("NotificationListener", "Error logging notification", e)
            }
        }
    }
}

