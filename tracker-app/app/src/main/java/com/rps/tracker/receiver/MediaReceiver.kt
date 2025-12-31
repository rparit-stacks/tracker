package com.rps.tracker.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import com.rps.tracker.service.MediaUploadService

class MediaReceiver : BroadcastReceiver() {
    private val TAG = "MediaReceiver"
    
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_MEDIA_SCANNER_SCAN_FILE,
            "android.hardware.action.NEW_PICTURE",
            "android.hardware.action.NEW_VIDEO",
            android.content.Intent.ACTION_MEDIA_SCANNER_FINISHED -> {
                val uri = intent.data
                if (uri != null) {
                    Log.d(TAG, "New media detected: $uri")
                    
                    // Determine file type from URI
                    val fileType = when {
                        uri.toString().contains("image", ignoreCase = true) -> "image"
                        uri.toString().contains("video", ignoreCase = true) -> "video"
                        else -> {
                            // Try to determine from MIME type
                            val mimeType = context.contentResolver.getType(uri)
                            when {
                                mimeType?.startsWith("image/") == true -> "image"
                                mimeType?.startsWith("video/") == true -> "video"
                                else -> "image" // Default to image
                            }
                        }
                    }
                    
                    Log.d(TAG, "Uploading new $fileType: $uri")
                    MediaUploadService(context).uploadNewMedia(uri, fileType)
                }
            }
        }
    }
}

