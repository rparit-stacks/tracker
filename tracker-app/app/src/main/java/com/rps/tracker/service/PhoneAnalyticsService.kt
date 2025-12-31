package com.rps.tracker.service

import android.app.ActivityManager
import android.app.usage.UsageStats
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
// Browser history access is deprecated in newer Android versions
// import android.provider.Browser
import android.provider.Settings
import android.telephony.TelephonyManager
import android.util.Log
import com.rps.tracker.api.ApiClient
import com.rps.tracker.api.AppUsageItem
import com.rps.tracker.api.BrowserHistoryItem
import com.rps.tracker.api.PhoneAnalyticsRequest
import com.rps.tracker.api.RunningAppItem
import com.rps.tracker.utils.DeviceUtils
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.util.concurrent.TimeUnit

class PhoneAnalyticsService(private val context: Context) {
    private val TAG = "PhoneAnalyticsService"
    
    fun collectAndSendAnalytics() {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val deviceId = DeviceUtils.getDeviceId(context)
                
                // Check if usage stats permission is granted
                if (!isUsageStatsPermissionGranted()) {
                    Log.w(TAG, "⚠ Usage Stats permission not granted. Some analytics may be incomplete.")
                    Log.w(TAG, "Please enable in: Settings → Apps → Special app access → Usage access")
                }
                
                // Collect all analytics
                val screenTime = getTotalScreenTime()
                val appUsage = getAppUsageStats()
                val browserHistory = getBrowserHistory()
                val simCount = getSimCount()
                val runningApps = getRunningApps()
                
                Log.d(TAG, "Analytics collected: ScreenTime=${screenTime}s, Apps=${appUsage.size}, Browser=${browserHistory.size}, SIMs=$simCount, Running=${runningApps.size}")
                
                // Send to backend
                val request = PhoneAnalyticsRequest(
                    screenTime = screenTime,
                    appUsage = appUsage,
                    browserHistory = browserHistory,
                    simCount = simCount,
                    runningApps = runningApps
                )
                
                val response = ApiClient.apiService.sendPhoneAnalytics(deviceId, request)
                
                if (response.isSuccessful) {
                    Log.d(TAG, "✓ Phone analytics sent successfully")
                } else {
                    Log.e(TAG, "✗ Failed to send analytics: ${response.code()} - ${response.message()}")
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error collecting/sending analytics", e)
            }
        }
    }
    
    private fun isUsageStatsPermissionGranted(): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                val usageStatsManager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
                val time = System.currentTimeMillis()
                val stats = usageStatsManager.queryUsageStats(
                    UsageStatsManager.INTERVAL_DAILY,
                    time - 1000,
                    time
                )
                stats != null && stats.isNotEmpty()
            } else {
                false
            }
        } catch (e: Exception) {
            false
        }
    }
    
    private fun getTotalScreenTime(): Long {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                val usageStatsManager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
                val time = System.currentTimeMillis()
                
                // Get last 7 days for better accuracy
                val stats = usageStatsManager.queryUsageStats(
                    UsageStatsManager.INTERVAL_DAILY,
                    time - TimeUnit.DAYS.toMillis(7),
                    time
                )
                
                if (stats == null || stats.isEmpty()) {
                    Log.w(TAG, "⚠ No usage stats for screen time calculation")
                    return 0L
                }
                
                var totalTime = 0L
                stats.forEach { stat ->
                    totalTime += stat.totalTimeInForeground
                }
                
                val totalSeconds = TimeUnit.MILLISECONDS.toSeconds(totalTime)
                val hours = totalSeconds / 3600
                val minutes = (totalSeconds % 3600) / 60
                Log.d(TAG, "Total Screen Time (last 7 days): ${hours}h ${minutes}m (${totalSeconds}s)")
                
                totalSeconds
            } else {
                0L
            }
        } catch (e: SecurityException) {
            Log.e(TAG, "⚠ SecurityException: Usage Stats permission not granted for screen time", e)
            0L
        } catch (e: Exception) {
            Log.e(TAG, "Error getting screen time", e)
            0L
        }
    }
    
    private fun getAppUsageStats(): List<AppUsageItem> {
        val appUsageList = mutableListOf<AppUsageItem>()
        
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                val usageStatsManager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
                val time = System.currentTimeMillis()
                
                // Get last 7 days of usage data for better accuracy
                val stats = usageStatsManager.queryUsageStats(
                    UsageStatsManager.INTERVAL_DAILY,
                    time - TimeUnit.DAYS.toMillis(7),
                    time
                )
                
                if (stats == null || stats.isEmpty()) {
                    Log.w(TAG, "⚠ No usage stats available - Usage Stats permission may not be granted")
                    return appUsageList
                }
                
                val pm = context.packageManager
                val appUsageMap = mutableMapOf<String, AppUsageItem>()
                
                // Aggregate usage across all days
                stats.forEach { stat ->
                    try {
                        val appInfo = pm.getApplicationInfo(stat.packageName, 0)
                        val appName = pm.getApplicationLabel(appInfo).toString()
                        
                        // Skip system apps if you want (optional)
                        // if ((appInfo.flags and ApplicationInfo.FLAG_SYSTEM) != 0) return@forEach
                        
                        val existing = appUsageMap[stat.packageName]
                        if (existing != null) {
                            // Add to existing usage time
                            appUsageMap[stat.packageName] = existing.copy(
                                usageTime = existing.usageTime + TimeUnit.MILLISECONDS.toSeconds(stat.totalTimeInForeground),
                                lastUsed = if (stat.lastTimeUsed > java.time.Instant.parse(existing.lastUsed).toEpochMilli()) {
                                    java.util.Date(stat.lastTimeUsed).toInstant().toString()
                                } else {
                                    existing.lastUsed
                                }
                            )
                        } else {
                            // Create new entry
                            appUsageMap[stat.packageName] = AppUsageItem(
                                packageName = stat.packageName,
                                appName = appName,
                                usageTime = TimeUnit.MILLISECONDS.toSeconds(stat.totalTimeInForeground),
                                lastUsed = java.util.Date(stat.lastTimeUsed).toInstant().toString()
                            )
                        }
                    } catch (e: PackageManager.NameNotFoundException) {
                        // App not found, skip
                        Log.d(TAG, "App not found: ${stat.packageName}")
                    } catch (e: Exception) {
                        Log.e(TAG, "Error processing app: ${stat.packageName}", e)
                    }
                }
                
                // Convert map to list and sort by usage time (descending)
                appUsageList.addAll(appUsageMap.values)
                appUsageList.sortByDescending { it.usageTime }
                
                // Log top 10 apps
                Log.d(TAG, "=== Top 10 Apps by Usage Time ===")
                appUsageList.take(10).forEachIndexed { index, app ->
                    val hours = app.usageTime / 3600
                    val minutes = (app.usageTime % 3600) / 60
                    Log.d(TAG, "${index + 1}. ${app.appName} (${app.packageName}): ${hours}h ${minutes}m")
                }
                Log.d(TAG, "Total apps tracked: ${appUsageList.size}")
            }
        } catch (e: SecurityException) {
            Log.e(TAG, "⚠ SecurityException: Usage Stats permission not granted", e)
            Log.e(TAG, "Please enable: Settings → Apps → Special app access → Usage access")
        } catch (e: Exception) {
            Log.e(TAG, "Error getting app usage stats", e)
        }
        
        return appUsageList
    }
    
    private fun getBrowserHistory(): List<BrowserHistoryItem> {
        val historyList = mutableListOf<BrowserHistoryItem>()
        
        // Note: Browser.BOOKMARKS_URI and Browser.BookmarkColumns are deprecated
        // and removed in newer Android versions. Browser history access requires
        // special permissions and is not easily accessible in modern Android.
        // This functionality is disabled for now.
        
        try {
            // Try to access browser history using ContentResolver
            // This may not work on all devices/browsers
            val browserUri = android.net.Uri.parse("content://browser/bookmarks")
            
            val cursor = context.contentResolver.query(
                browserUri,
                arrayOf("url", "title", "visits", "date"),
                "bookmark = 0 AND url IS NOT NULL",
                null,
                "date DESC LIMIT 100"
            )
            
            cursor?.use {
                val urlIndex = it.getColumnIndex("url")
                val titleIndex = it.getColumnIndex("title")
                val visitsIndex = it.getColumnIndex("visits")
                val dateIndex = it.getColumnIndex("date")
                
                if (urlIndex >= 0 && dateIndex >= 0) {
                    while (it.moveToNext()) {
                        val url = if (urlIndex >= 0) it.getString(urlIndex) else null
                        if (url == null) continue
                        
                        val title = if (titleIndex >= 0) it.getString(titleIndex) ?: "" else ""
                        val visits = if (visitsIndex >= 0) it.getInt(visitsIndex) else 0
                        val date = if (dateIndex >= 0) it.getLong(dateIndex) else System.currentTimeMillis()
                        
                        historyList.add(
                            BrowserHistoryItem(
                                url = url,
                                title = title,
                                visitCount = visits,
                                lastVisit = java.util.Date(date).toInstant().toString()
                            )
                        )
                    }
                }
            }
        } catch (e: Exception) {
            Log.w(TAG, "Browser history access not available (deprecated API): ${e.message}")
            // Browser history access is not available on modern Android versions
            // This is expected and not an error
        }
        
        return historyList
    }
    
    private fun getSimCount(): Int {
        return try {
            val telephonyManager = context.getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager
            
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP_MR1) {
                telephonyManager.phoneCount
            } else {
                // Fallback: check if dual SIM
                if (telephonyManager.simState == TelephonyManager.SIM_STATE_READY) {
                    1 // At least one SIM
                } else {
                    0
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error getting SIM count", e)
            0
        }
    }
    
    private fun getRunningApps(): List<RunningAppItem> {
        val runningAppsList = mutableListOf<RunningAppItem>()
        
        try {
            val activityManager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
            val pm = context.packageManager
            
            // Use getRunningAppProcesses instead of getRunningTasks (deprecated)
            val runningProcesses = activityManager.runningAppProcesses
            
            runningProcesses?.forEach { processInfo ->
                val packageName = processInfo.processName
                
                try {
                    val appInfo = pm.getApplicationInfo(packageName, 0)
                    val appName = pm.getApplicationLabel(appInfo).toString()
                    val isSystemApp = (appInfo.flags and ApplicationInfo.FLAG_SYSTEM) != 0
                    
                    // Avoid duplicates
                    if (!runningAppsList.any { it.packageName == packageName }) {
                        runningAppsList.add(
                            RunningAppItem(
                                packageName = packageName,
                                appName = appName,
                                isSystemApp = isSystemApp
                            )
                        )
                    }
                } catch (e: PackageManager.NameNotFoundException) {
                    // App not found, skip
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error getting running apps", e)
        }
        
        return runningAppsList
    }
}

