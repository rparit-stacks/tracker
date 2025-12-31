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
    
    companion object {
        private const val TAG = "NotificationListener"
    }
    
    override fun onCreate() {
        super.onCreate()
        android.util.Log.d(TAG, "Service created")
    }
    
    override fun onNotificationPosted(sbn: StatusBarNotification) {
        super.onNotificationPosted(sbn)
        
        android.util.Log.d(TAG, "=== Notification Received ===")
        
        val notification = sbn.notification
        val packageName = sbn.packageName
        
        android.util.Log.d("NotificationListener", "Package: $packageName")
        
        // Get app name from package manager
        val appName = try {
            val pm = applicationContext.packageManager
            val appInfo = pm.getApplicationInfo(packageName, 0)
            pm.getApplicationLabel(appInfo).toString()
        } catch (e: Exception) {
            android.util.Log.w("NotificationListener", "Could not get app name for $packageName", e)
            packageName
        }
        
        android.util.Log.d("NotificationListener", "App Name: $appName")
        
        // Extract notification content properly
        val extras = notification.extras
        val title = extras?.getCharSequence("android.title")?.toString() 
            ?: extras?.getCharSequence("android.title.big")?.toString()
            ?: extras?.getString("android.title")
            ?: "No Title"
        
        // Get all text content - try multiple keys
        var text = extras?.getCharSequence("android.text")?.toString() 
            ?: extras?.getCharSequence("android.text.big")?.toString()
            ?: extras?.getCharSequence("android.bigText")?.toString()
            ?: extras?.getCharSequence("android.summaryText")?.toString()
            ?: extras?.getString("android.text")
            ?: extras?.getString("android.bigText")
            ?: ""
        
        // WhatsApp specific extraction - read full message content
        if (packageName.contains("whatsapp", ignoreCase = true)) {
            android.util.Log.d(TAG, "WhatsApp notification detected - extracting full message...")
            
            // WhatsApp uses textLines array for messages
            val textLines = extras?.getCharSequenceArray("android.textLines")
            if (textLines != null && textLines.isNotEmpty()) {
                // Join all message lines
                text = textLines.joinToString("\n") { it.toString().trim() }
                android.util.Log.d(TAG, "WhatsApp message extracted (${textLines.size} lines): ${text.take(100)}...")
            } else {
                // Fallback to single text
                val whatsappText = extras?.getCharSequence("android.text")?.toString()
                    ?: extras?.getCharSequence("android.bigText")?.toString()
                    ?: extras?.getString("android.text")
                    ?: extras?.getString("android.bigText")
                    ?: ""
                
                if (whatsappText.isNotEmpty()) {
                    text = whatsappText
                    android.util.Log.d(TAG, "WhatsApp single message: ${text.take(100)}...")
                }
            }
            
            // Try to get conversation title (sender name/group name)
            val conversationTitle = extras?.getCharSequence("android.conversationTitle")?.toString()
                ?: extras?.getString("android.conversationTitle") ?: ""
            
            if (conversationTitle.isNotEmpty()) {
                android.util.Log.d(TAG, "WhatsApp Conversation/Sender: $conversationTitle")
            }
            
            // Log all available keys for debugging
            android.util.Log.d(TAG, "WhatsApp notification keys: ${extras?.keySet()?.joinToString(", ")}")
        }
        
        // Instagram specific extraction
        if (packageName.contains("instagram", ignoreCase = true)) {
            android.util.Log.d(TAG, "Instagram notification detected - extracting message...")
            
            // Instagram uses textLines for DMs
            val textLines = extras?.getCharSequenceArray("android.textLines")
            if (textLines != null && textLines.isNotEmpty()) {
                text = textLines.joinToString("\n") { it.toString().trim() }
                android.util.Log.d(TAG, "Instagram message extracted (${textLines.size} lines): ${text.take(100)}...")
            } else {
                // Try other Instagram keys
                val instaText = extras?.getCharSequence("android.text")?.toString()
                    ?: extras?.getCharSequence("android.bigText")?.toString()
                    ?: extras?.getString("android.text")
                    ?: ""
                if (instaText.isNotEmpty()) {
                    text = instaText
                }
            }
            
            // Log all keys for debugging
            android.util.Log.d(TAG, "Instagram notification keys: ${extras?.keySet()?.joinToString(", ")}")
        }
        
        // Snapchat specific extraction
        if (packageName.contains("snapchat", ignoreCase = true)) {
            android.util.Log.d(TAG, "Snapchat notification detected - extracting message...")
            
            // Snapchat message extraction
            val textLines = extras?.getCharSequenceArray("android.textLines")
            if (textLines != null && textLines.isNotEmpty()) {
                text = textLines.joinToString("\n") { it.toString().trim() }
                android.util.Log.d(TAG, "Snapchat message extracted (${textLines.size} lines): ${text.take(100)}...")
            } else {
                val snapText = extras?.getCharSequence("android.text")?.toString()
                    ?: extras?.getCharSequence("android.bigText")?.toString()
                    ?: extras?.getString("android.text")
                    ?: ""
                if (snapText.isNotEmpty()) {
                    text = snapText
                }
            }
            
            android.util.Log.d(TAG, "Snapchat notification keys: ${extras?.keySet()?.joinToString(", ")}")
        }
        
        // Telegram specific
        if (packageName.contains("telegram", ignoreCase = true)) {
            android.util.Log.d(TAG, "Telegram notification detected")
            val textLines = extras?.getCharSequenceArray("android.textLines")
            if (textLines != null && textLines.isNotEmpty()) {
                text = textLines.joinToString("\n") { it.toString().trim() }
            } else {
                val telegramText = extras?.getCharSequence("android.text")?.toString()
                    ?: extras?.getCharSequence("android.bigText")?.toString()
                    ?: ""
                if (telegramText.isNotEmpty()) {
                    text = telegramText
                }
            }
        }
        
        // Facebook Messenger
        if (packageName.contains("messenger", ignoreCase = true) || packageName.contains("orca", ignoreCase = true)) {
            android.util.Log.d(TAG, "Facebook Messenger notification detected")
            val textLines = extras?.getCharSequenceArray("android.textLines")
            if (textLines != null && textLines.isNotEmpty()) {
                text = textLines.joinToString("\n") { it.toString().trim() }
            } else {
                val messengerText = extras?.getCharSequence("android.text")?.toString()
                    ?: extras?.getCharSequence("android.bigText")?.toString()
                    ?: ""
                if (messengerText.isNotEmpty()) {
                    text = messengerText
                }
            }
        }
        
        // Signal
        if (packageName.contains("signal", ignoreCase = true)) {
            android.util.Log.d(TAG, "Signal notification detected")
            val textLines = extras?.getCharSequenceArray("android.textLines")
            if (textLines != null && textLines.isNotEmpty()) {
                text = textLines.joinToString("\n") { it.toString().trim() }
            }
        }
        
        // Discord
        if (packageName.contains("discord", ignoreCase = true)) {
            android.util.Log.d(TAG, "Discord notification detected")
            val textLines = extras?.getCharSequenceArray("android.textLines")
            if (textLines != null && textLines.isNotEmpty()) {
                text = textLines.joinToString("\n") { it.toString().trim() }
            }
        }
        
        // Viber
        if (packageName.contains("viber", ignoreCase = true)) {
            android.util.Log.d(TAG, "Viber notification detected")
            val textLines = extras?.getCharSequenceArray("android.textLines")
            if (textLines != null && textLines.isNotEmpty()) {
                text = textLines.joinToString("\n") { it.toString().trim() }
            }
        }
        
        // Line
        if (packageName.contains("line", ignoreCase = true)) {
            android.util.Log.d(TAG, "Line notification detected")
            val textLines = extras?.getCharSequenceArray("android.textLines")
            if (textLines != null && textLines.isNotEmpty()) {
                text = textLines.joinToString("\n") { it.toString().trim() }
            }
        }
        
        // Universal extraction - Try to get message from different notification styles
        // This works for ALL apps (messaging, social media, etc.)
        if (text.isEmpty()) {
            // Try NotificationCompat style - get all text lines (most common for messaging apps)
            val textLines = extras?.getCharSequenceArray("android.textLines")
            if (textLines != null && textLines.isNotEmpty()) {
                text = textLines.joinToString("\n") { it.toString().trim() }
                android.util.Log.d(TAG, "Extracted from textLines array: ${textLines.size} lines")
            } else {
                // Try as string array
                val textLinesString = extras?.getStringArray("android.textLines")
                if (textLinesString != null && textLinesString.isNotEmpty()) {
                    text = textLinesString.joinToString("\n")
                    android.util.Log.d(TAG, "Extracted from textLines string array: ${textLinesString.size} lines")
                }
            }
        }
        
        // If still empty, try all possible text keys (universal fallback)
        if (text.isEmpty()) {
            android.util.Log.d(TAG, "Trying universal text extraction...")
            val possibleKeys = listOf(
                "android.text",
                "android.bigText",
                "android.textLines",
                "text",
                "message",
                "body",
                "content",
                "summaryText"
            )
            
            for (key in possibleKeys) {
                try {
                    val value = extras?.get(key)
                    when (value) {
                        is CharSequence -> {
                            if (value.toString().isNotEmpty()) {
                                text = value.toString()
                                android.util.Log.d(TAG, "Found text in key: $key")
                                break
                            }
                        }
                        is String -> {
                            if (value.isNotEmpty()) {
                                text = value
                                android.util.Log.d(TAG, "Found text in key: $key")
                                break
                            }
                        }
                        is Array<*> -> {
                            val arrayText = value.joinToString("\n") { it?.toString() ?: "" }
                            if (arrayText.isNotEmpty()) {
                                text = arrayText
                                android.util.Log.d(TAG, "Found text array in key: $key")
                                break
                            }
                        }
                    }
                } catch (e: Exception) {
                    // Skip this key
                }
            }
        }
        
        // Get additional info
        val subText = extras?.getCharSequence("android.subText")?.toString() 
            ?: extras?.getString("android.subText") ?: ""
        val infoText = extras?.getCharSequence("android.infoText")?.toString() 
            ?: extras?.getString("android.infoText") ?: ""
        
        // Get conversation info (for messaging apps)
        val conversationTitle = extras?.getCharSequence("android.conversationTitle")?.toString()
            ?: extras?.getString("android.conversationTitle") ?: ""
        
        // Combine all text content with proper formatting
        val fullMessage = buildString {
            // Add conversation title if available (sender name)
            if (conversationTitle.isNotEmpty() && !title.contains(conversationTitle)) {
                append("From: $conversationTitle\n")
            }
            
            // Main message text
            if (text.isNotEmpty()) {
                append(text)
            }
            
            // Additional info
            if (subText.isNotEmpty()) {
                if (isNotEmpty()) append("\n")
                append("Sub: $subText")
            }
            
            if (infoText.isNotEmpty()) {
                if (isNotEmpty()) append("\n")
                append("Info: $infoText")
            }
            
            // If still empty, try to get any available text
            if (isEmpty()) {
                // Last resort - get all extras keys that might contain text
                extras?.keySet()?.forEach { key ->
                    if (key.contains("text", ignoreCase = true) || 
                        key.contains("message", ignoreCase = true) ||
                        key.contains("body", ignoreCase = true)) {
                        val value = extras.get(key)?.toString()
                        if (value != null && value.isNotEmpty() && value != "null") {
                            if (isNotEmpty()) append("\n")
                            append("$key: $value")
                        }
                    }
                }
            }
        }
        
        android.util.Log.d(TAG, "Title: $title")
        android.util.Log.d(TAG, "Message Length: ${fullMessage.length} chars")
        android.util.Log.d(TAG, "Message Preview: ${fullMessage.take(200)}...")
        
        // For messaging apps, include sender in title if available
        val detailedTitle = if (conversationTitle.isNotEmpty() && !title.contains(conversationTitle)) {
            "$appName: $conversationTitle - $title"
        } else {
            "$appName ($packageName): $title"
        }
        
        sendNotificationToServer(
            title = detailedTitle,
            message = fullMessage.ifEmpty { "No content available" },
            type = "info",
            packageName = packageName
        )
    }
    
    override fun onListenerConnected() {
        super.onListenerConnected()
        android.util.Log.d("NotificationListener", "✓ Notification Listener Service Connected!")
    }
    
    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        android.util.Log.e("NotificationListener", "✗ Notification Listener Service Disconnected!")
    }
    
    private fun sendNotificationToServer(title: String, message: String, type: String, packageName: String) {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                android.util.Log.d("NotificationListener", "Sending notification to server...")
                val deviceId = DeviceUtils.getDeviceId(this@TrackerNotificationListenerService)
                val request = NotificationRequest(
                    userId = deviceId,
                    title = title,
                    message = message,
                    type = type,
                    timestamp = Date().toInstant().toString(),
                    read = false
                )
                
                android.util.Log.d("NotificationListener", "Request: userId=$deviceId, title=$title")
                
                val response = ApiClient.apiService.addNotification(request)
                if (response.isSuccessful) {
                    android.util.Log.d("NotificationListener", "✓ Notification logged successfully: ${response.body()?.data?.id}")
                } else {
                    android.util.Log.e("NotificationListener", "✗ Failed: ${response.code()} - ${response.message()}")
                    android.util.Log.e("NotificationListener", "Error body: ${response.errorBody()?.string()}")
                }
            } catch (e: java.net.SocketException) {
                android.util.Log.e("NotificationListener", "✗ Connection reset: ${e.message}")
            } catch (e: java.net.ConnectException) {
                android.util.Log.e("NotificationListener", "✗ Connection error: ${e.message}")
            } catch (e: Exception) {
                android.util.Log.e("NotificationListener", "✗ Error: ${e.javaClass.simpleName} - ${e.message}")
                e.printStackTrace()
            }
        }
    }
}

