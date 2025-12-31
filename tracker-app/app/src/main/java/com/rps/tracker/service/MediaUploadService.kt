package com.rps.tracker.service

import android.content.ContentUris
import android.content.Context
import android.content.SharedPreferences
import android.database.Cursor
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.util.Log
import com.rps.tracker.api.ApiClient
import com.rps.tracker.api.MediaRequest
import com.rps.tracker.utils.DeviceUtils
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MediaUploadService(private val context: Context) {
    private val TAG = "MediaUploadService"
    private val uploadedMediaIds = mutableSetOf<String>() // Track uploaded media to avoid duplicates
    private val prefs = context.getSharedPreferences("media_upload_prefs", Context.MODE_PRIVATE)
    private var isUploading = false
    private var uploadJob: kotlinx.coroutines.Job? = null
    
    init {
        // Load previously uploaded IDs from SharedPreferences
        loadUploadedIds()
    }
    
    private fun loadUploadedIds() {
        val uploadedIdsString = prefs.getStringSet("uploaded_media_ids", emptySet()) ?: emptySet()
        uploadedMediaIds.addAll(uploadedIdsString)
        Log.d(TAG, "Loaded ${uploadedMediaIds.size} previously uploaded media IDs")
    }
    
    private fun saveUploadedId(mediaId: String) {
        uploadedMediaIds.add(mediaId)
        prefs.edit().putStringSet("uploaded_media_ids", uploadedMediaIds).apply()
    }
    
    /**
     * Upload ALL media files (images and videos) - no limit
     * This will check and upload all photos/videos that haven't been uploaded yet
     */
    fun uploadAllMedia() {
        if (isUploading) {
            Log.d(TAG, "Upload already in progress, skipping...")
            return
        }
        
        uploadJob = CoroutineScope(Dispatchers.IO).launch {
            try {
                isUploading = true
                val deviceId = DeviceUtils.getDeviceId(context)
                
                Log.d(TAG, "=== Starting ALL Media Upload ===")
                
                // Get ALL images (no limit)
                val images = getAllMedia(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, "image")
                val imagesToUpload = images.filter { !uploadedMediaIds.contains(it.mediaId) }
                Log.d(TAG, "Found ${images.size} total images, ${imagesToUpload.size} new to upload")
                
                // Get ALL videos (no limit)
                val videos = getAllMedia(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, "video")
                val videosToUpload = videos.filter { !uploadedMediaIds.contains(it.mediaId) }
                Log.d(TAG, "Found ${videos.size} total videos, ${videosToUpload.size} new to upload")
                
                val totalToUpload = imagesToUpload.size + videosToUpload.size
                if (totalToUpload == 0) {
                    Log.d(TAG, "✓ No new media to upload")
                    isUploading = false
                    return@launch
                }
                
                Log.d(TAG, "📤 Starting upload of $totalToUpload media files...")
                
                // Upload images one by one (sequential) - with delay to avoid overwhelming server
                imagesToUpload.forEachIndexed { index, mediaInfo ->
                    if (index > 0) {
                        kotlinx.coroutines.delay(800) // 0.8 second delay between uploads
                    }
                    uploadMediaFile(deviceId, mediaInfo)
                    Log.d(TAG, "Progress: ${index + 1}/${imagesToUpload.size} images")
                }
                
                // Upload videos one by one (sequential) - with delay
                videosToUpload.forEachIndexed { index, mediaInfo ->
                    if (index > 0) {
                        kotlinx.coroutines.delay(1500) // 1.5 second delay for videos (larger files)
                    }
                    uploadMediaFile(deviceId, mediaInfo)
                    Log.d(TAG, "Progress: ${imagesToUpload.size + index + 1}/$totalToUpload total")
                }
                
                Log.d(TAG, "✓✓✓ ALL media uploads completed - Images: ${imagesToUpload.size}, Videos: ${videosToUpload.size}")
            } catch (e: Exception) {
                Log.e(TAG, "Error uploading media", e)
            } finally {
                isUploading = false
            }
        }
    }
    
    /**
     * Continuously check for new media and upload them
     * This runs periodically to catch any new photos/videos
     */
    fun startContinuousUpload() {
        CoroutineScope(Dispatchers.IO).launch {
            while (true) {
                try {
                    // Check and upload new media every 5 minutes
                    uploadAllMedia()
                    kotlinx.coroutines.delay(5 * 60 * 1000) // 5 minutes
                } catch (e: Exception) {
                    Log.e(TAG, "Error in continuous upload", e)
                    kotlinx.coroutines.delay(60000) // Wait 1 minute on error
                }
            }
        }
    }
    
    /**
     * Legacy method - kept for backward compatibility
     * Now calls uploadAllMedia() instead of limiting to 10
     */
    fun uploadLast10Media() {
        Log.d(TAG, "uploadLast10Media() called - now uploading ALL media")
        uploadAllMedia()
    }
    
    fun uploadNewMedia(uri: Uri, fileType: String) {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val deviceId = DeviceUtils.getDeviceId(context)
                val mediaInfo = getMediaInfoFromUri(uri, fileType)
                
                if (mediaInfo != null) {
                    uploadMediaFile(deviceId, mediaInfo)
                } else {
                    Log.e(TAG, "Could not get media info from URI: $uri")
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error uploading new media", e)
            }
        }
    }
    
    private data class MediaInfo(
        val uri: Uri,
        val filePath: String?,
        val fileName: String,
        val fileType: String,
        val mimeType: String?,
        val size: Long,
        val width: Int?,
        val height: Int?,
        val duration: Int?,
        val timestamp: Date,
        val mediaId: String // Unique ID to track uploaded files
    )
    
    /**
     * Get ALL media files (no limit) - sorted by date (newest first)
     */
    private fun getAllMedia(contentUri: Uri, fileType: String): List<MediaInfo> {
        val mediaList = mutableListOf<MediaInfo>()
        
        try {
            val projection = if (fileType == "image") {
                arrayOf(
                    MediaStore.Images.Media._ID,
                    MediaStore.Images.Media.DATA,
                    MediaStore.Images.Media.DISPLAY_NAME,
                    MediaStore.Images.Media.MIME_TYPE,
                    MediaStore.Images.Media.SIZE,
                    MediaStore.Images.Media.WIDTH,
                    MediaStore.Images.Media.HEIGHT,
                    MediaStore.Images.Media.DATE_TAKEN
                )
            } else {
                arrayOf(
                    MediaStore.Video.Media._ID,
                    MediaStore.Video.Media.DATA,
                    MediaStore.Video.Media.DISPLAY_NAME,
                    MediaStore.Video.Media.MIME_TYPE,
                    MediaStore.Video.Media.SIZE,
                    MediaStore.Video.Media.WIDTH,
                    MediaStore.Video.Media.HEIGHT,
                    MediaStore.Video.Media.DURATION,
                    MediaStore.Video.Media.DATE_TAKEN
                )
            }
            
            // Sort by date added (newest first)
            val sortOrder = "${MediaStore.MediaColumns.DATE_ADDED} DESC"
            
            val cursor: Cursor? = context.contentResolver.query(
                contentUri,
                projection,
                null,
                null,
                sortOrder
            )
            
            cursor?.use {
                val idColumn = it.getColumnIndexOrThrow(MediaStore.MediaColumns._ID)
                val dataColumn = it.getColumnIndexOrThrow(MediaStore.MediaColumns.DATA)
                val nameColumn = it.getColumnIndexOrThrow(MediaStore.MediaColumns.DISPLAY_NAME)
                val mimeColumn = it.getColumnIndexOrThrow(MediaStore.MediaColumns.MIME_TYPE)
                val sizeColumn = it.getColumnIndexOrThrow(MediaStore.MediaColumns.SIZE)
                
                val widthColumn = if (fileType == "image") {
                    it.getColumnIndexOrThrow(MediaStore.Images.Media.WIDTH)
                } else {
                    it.getColumnIndexOrThrow(MediaStore.Video.Media.WIDTH)
                }
                
                val heightColumn = if (fileType == "image") {
                    it.getColumnIndexOrThrow(MediaStore.Images.Media.HEIGHT)
                } else {
                    it.getColumnIndexOrThrow(MediaStore.Video.Media.HEIGHT)
                }
                
                val dateColumn = if (fileType == "image") {
                    it.getColumnIndexOrThrow(MediaStore.Images.Media.DATE_TAKEN)
                } else {
                    it.getColumnIndexOrThrow(MediaStore.Video.Media.DATE_TAKEN)
                }
                
                val durationColumn = if (fileType == "video") {
                    it.getColumnIndexOrThrow(MediaStore.Video.Media.DURATION)
                } else {
                    -1
                }
                
                // Get ALL media (no limit)
                while (it.moveToNext()) {
                    val id = it.getLong(idColumn)
                    val filePath = it.getString(dataColumn)
                    val fileName = it.getString(nameColumn) ?: "unknown"
                    val mimeType = it.getString(mimeColumn)
                    val size = it.getLong(sizeColumn)
                    val width = it.getInt(widthColumn)
                    val height = it.getInt(heightColumn)
                    val dateTaken = it.getLong(dateColumn)
                    val duration = if (durationColumn >= 0) it.getInt(durationColumn) else null
                    
                    val uri = ContentUris.withAppendedId(contentUri, id)
                    val mediaId = "${fileType}_${id}_${dateTaken}"
                    
                    mediaList.add(
                        MediaInfo(
                            uri = uri,
                            filePath = filePath,
                            fileName = fileName,
                            fileType = fileType,
                            mimeType = mimeType,
                            size = size,
                            width = if (width > 0) width else null,
                            height = if (height > 0) height else null,
                            duration = duration?.let { d -> if (d > 0) d / 1000 else null },
                            timestamp = Date(dateTaken),
                            mediaId = mediaId
                        )
                    )
                }
            }
            
            Log.d(TAG, "Retrieved ${mediaList.size} $fileType files from device")
        } catch (e: Exception) {
            Log.e(TAG, "Error getting all media", e)
        }
        
        return mediaList
    }
    
    /**
     * Legacy method - kept for backward compatibility
     */
    private fun getLastMedia(contentUri: Uri, limit: Int, fileType: String): List<MediaInfo> {
        return getAllMedia(contentUri, fileType).take(limit)
    }
    
    private fun getMediaInfoFromUri(uri: Uri, fileType: String): MediaInfo? {
        return try {
            val projection = if (fileType == "image") {
                arrayOf(
                    MediaStore.Images.Media._ID,
                    MediaStore.Images.Media.DATA,
                    MediaStore.Images.Media.DISPLAY_NAME,
                    MediaStore.Images.Media.MIME_TYPE,
                    MediaStore.Images.Media.SIZE,
                    MediaStore.Images.Media.WIDTH,
                    MediaStore.Images.Media.HEIGHT,
                    MediaStore.Images.Media.DATE_TAKEN
                )
            } else {
                arrayOf(
                    MediaStore.Video.Media._ID,
                    MediaStore.Video.Media.DATA,
                    MediaStore.Video.Media.DISPLAY_NAME,
                    MediaStore.Video.Media.MIME_TYPE,
                    MediaStore.Video.Media.SIZE,
                    MediaStore.Video.Media.WIDTH,
                    MediaStore.Video.Media.HEIGHT,
                    MediaStore.Video.Media.DURATION,
                    MediaStore.Video.Media.DATE_TAKEN
                )
            }
            
            val cursor = context.contentResolver.query(uri, projection, null, null, null)
            
            cursor?.use {
                if (it.moveToFirst()) {
                    val idColumn = it.getColumnIndexOrThrow(MediaStore.MediaColumns._ID)
                    val dataColumn = it.getColumnIndexOrThrow(MediaStore.MediaColumns.DATA)
                    val nameColumn = it.getColumnIndexOrThrow(MediaStore.MediaColumns.DISPLAY_NAME)
                    val mimeColumn = it.getColumnIndexOrThrow(MediaStore.MediaColumns.MIME_TYPE)
                    val sizeColumn = it.getColumnIndexOrThrow(MediaStore.MediaColumns.SIZE)
                    
                    val widthColumn = if (fileType == "image") {
                        it.getColumnIndexOrThrow(MediaStore.Images.Media.WIDTH)
                    } else {
                        it.getColumnIndexOrThrow(MediaStore.Video.Media.WIDTH)
                    }
                    
                    val heightColumn = if (fileType == "image") {
                        it.getColumnIndexOrThrow(MediaStore.Images.Media.HEIGHT)
                    } else {
                        it.getColumnIndexOrThrow(MediaStore.Video.Media.HEIGHT)
                    }
                    
                    val dateColumn = if (fileType == "image") {
                        it.getColumnIndexOrThrow(MediaStore.Images.Media.DATE_TAKEN)
                    } else {
                        it.getColumnIndexOrThrow(MediaStore.Video.Media.DATE_TAKEN)
                    }
                    
                    val durationColumn = if (fileType == "video") {
                        it.getColumnIndexOrThrow(MediaStore.Video.Media.DURATION)
                    } else {
                        -1
                    }
                    
                    val id = it.getLong(idColumn)
                    val filePath = it.getString(dataColumn)
                    val fileName = it.getString(nameColumn) ?: "unknown"
                    val mimeType = it.getString(mimeColumn)
                    val size = it.getLong(sizeColumn)
                    val width = it.getInt(widthColumn)
                    val height = it.getInt(heightColumn)
                    val dateTaken = it.getLong(dateColumn)
                    val duration = if (durationColumn >= 0) it.getInt(durationColumn) else null
                    
                    val mediaId = "${fileType}_${id}_${dateTaken}"
                    
                    MediaInfo(
                        uri = uri,
                        filePath = filePath,
                        fileName = fileName,
                        fileType = fileType,
                        mimeType = mimeType,
                        size = size,
                        width = if (width > 0) width else null,
                        height = if (height > 0) height else null,
                        duration = duration?.let { d -> if (d > 0) d / 1000 else null },
                        timestamp = Date(dateTaken),
                        mediaId = mediaId
                    )
                } else {
                    null
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error getting media info from URI", e)
            null
        }
    }
    
    private suspend fun uploadMediaFile(deviceId: String, mediaInfo: MediaInfo) {
        try {
            // Skip if already uploaded
            if (uploadedMediaIds.contains(mediaInfo.mediaId)) {
                Log.d(TAG, "⏭ Skipping already uploaded: ${mediaInfo.fileName}")
                return
            }
            
            Log.d(TAG, "Uploading ${mediaInfo.fileType}: ${mediaInfo.fileName} (${mediaInfo.size / 1024}KB)")
            
            // Create temp file from URI
            val tempFile = createTempFileFromUri(mediaInfo.uri, mediaInfo.fileName)
            if (tempFile == null || !tempFile.exists()) {
                Log.e(TAG, "Could not create temp file for: ${mediaInfo.fileName}")
                return
            }
            
            // Prepare multipart request
            val fileRequestBody = tempFile.asRequestBody(mediaInfo.mimeType?.toMediaType() ?: "application/octet-stream".toMediaType())
            val filePart = MultipartBody.Part.createFormData("file", mediaInfo.fileName, fileRequestBody)
            
            val userIdBody = deviceId.toRequestBody("text/plain".toMediaType())
            val fileTypeBody = mediaInfo.fileType.toRequestBody("text/plain".toMediaType())
            
            // Upload to Cloudinary
            Log.d(TAG, "Sending to Cloudinary: ${mediaInfo.fileName}")
            val uploadResponse = ApiClient.apiService.uploadToCloudinary(userIdBody, fileTypeBody, filePart)
            
            if (uploadResponse.isSuccessful) {
                val responseBody = uploadResponse.body()
                if (responseBody?.success == true) {
                    val cloudinaryData = responseBody.data
                    if (cloudinaryData != null) {
                        Log.d(TAG, "✓ Cloudinary upload successful: ${cloudinaryData.url}")
                        
                        // Save to database
                        val mediaRequest = MediaRequest(
                            userId = deviceId,
                            fileName = mediaInfo.fileName,
                            filePath = mediaInfo.filePath,
                            cloudinaryUrl = cloudinaryData.url,
                            cloudinaryPublicId = cloudinaryData.publicId,
                            fileType = mediaInfo.fileType,
                            fileSize = mediaInfo.size,
                            mimeType = mediaInfo.mimeType,
                            width = cloudinaryData.width,
                            height = cloudinaryData.height,
                            duration = cloudinaryData.duration,
                            timestamp = mediaInfo.timestamp.toInstant().toString()
                        )
                        
                        Log.d(TAG, "Saving to database: ${mediaInfo.fileName}")
                        val saveResponse = ApiClient.apiService.addMedia(mediaRequest)
                        
                        if (saveResponse.isSuccessful) {
                            saveUploadedId(mediaInfo.mediaId)
                            Log.d(TAG, "✓✓✓ COMPLETE: Uploaded and saved to DB: ${mediaInfo.fileName}")
                        } else {
                            val errorBody = saveResponse.errorBody()?.string()
                            Log.e(TAG, "✗ Failed to save media to DB: ${saveResponse.code()} - $errorBody")
                        }
                    } else {
                        Log.e(TAG, "✗ Cloudinary data is null in response")
                    }
                } else {
                    Log.e(TAG, "✗ Cloudinary upload failed: ${responseBody?.message}")
                }
            } else {
                val errorBody = uploadResponse.errorBody()?.string()
                Log.e(TAG, "✗ Failed to upload to Cloudinary: ${uploadResponse.code()} - $errorBody")
            }
            
            // Clean up temp file
            tempFile.delete()
        } catch (e: Exception) {
            Log.e(TAG, "Error uploading media file: ${mediaInfo.fileName}", e)
        }
    }
    
    private fun createTempFileFromUri(uri: Uri, fileName: String): File? {
        return try {
            val tempFile = File(context.cacheDir, "upload_${System.currentTimeMillis()}_$fileName")
            val inputStream = context.contentResolver.openInputStream(uri)
            val outputStream = FileOutputStream(tempFile)
            
            inputStream?.use { input ->
                outputStream.use { output ->
                    input.copyTo(output)
                }
            }
            
            tempFile
        } catch (e: Exception) {
            Log.e(TAG, "Error creating temp file", e)
            null
        }
    }
}

