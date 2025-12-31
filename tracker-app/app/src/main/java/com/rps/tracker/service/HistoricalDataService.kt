package com.rps.tracker.service

import android.content.Context
import android.database.Cursor
import android.provider.CallLog
import android.provider.Telephony
import com.rps.tracker.api.ApiClient
import com.rps.tracker.api.CallRequest
import com.rps.tracker.api.SmsRequest
import com.rps.tracker.utils.DeviceUtils
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.util.*

object HistoricalDataService {
    
    private const val MAX_HISTORICAL_ITEMS = 5
    
    fun sendHistoricalSms(context: Context) {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                android.util.Log.d("HistoricalDataService", "=== Starting Historical SMS Send ===")
                val deviceId = DeviceUtils.getDeviceId(context)
                android.util.Log.d("HistoricalDataService", "Device ID: $deviceId")
                
                val smsList = readHistoricalSms(context)
                android.util.Log.d("HistoricalDataService", "Found ${smsList.size} historical SMS messages")
                
                if (smsList.isEmpty()) {
                    android.util.Log.w("HistoricalDataService", "No SMS found to send")
                    return@launch
                }
                
                var successCount = 0
                var failCount = 0
                
                for (sms in smsList) {
                    try {
                        val request = SmsRequest(
                            userId = deviceId,
                            phoneNumber = sms.phoneNumber,
                            messageContent = sms.messageContent,
                            direction = sms.direction,
                            timestamp = sms.timestamp
                        )
                        
                        android.util.Log.d("HistoricalDataService", "Sending SMS to server: ${sms.phoneNumber}")
                        val response = ApiClient.apiService.addSms(request)
                        if (response.isSuccessful) {
                            successCount++
                            android.util.Log.d("HistoricalDataService", "✓ SMS sent successfully: ${sms.phoneNumber}")
                        } else {
                            failCount++
                            android.util.Log.e("HistoricalDataService", "✗ Failed: ${response.code()} - ${response.message()}")
                            android.util.Log.e("HistoricalDataService", "Error body: ${response.errorBody()?.string()}")
                        }
                        
                        // Small delay to avoid overwhelming the server
                        kotlinx.coroutines.delay(100)
                    } catch (e: java.net.UnknownHostException) {
                        failCount++
                        android.util.Log.e("HistoricalDataService", "✗ Network Error: Cannot reach server ${e.message}")
                        android.util.Log.e("HistoricalDataService", "Check: 1) Server running? 2) Correct IP? 3) Same WiFi?")
                    } catch (e: java.net.ConnectException) {
                        failCount++
                        android.util.Log.e("HistoricalDataService", "✗ Connection Error: Server not reachable ${e.message}")
                    } catch (e: Exception) {
                        failCount++
                        android.util.Log.e("HistoricalDataService", "✗ Error: ${e.javaClass.simpleName} - ${e.message}")
                        e.printStackTrace()
                    }
                }
                
                android.util.Log.d("HistoricalDataService", "=== SMS Send Complete ===")
                android.util.Log.d("HistoricalDataService", "Total: ${smsList.size}, Success: $successCount, Failed: $failCount")
            } catch (e: Exception) {
                android.util.Log.e("HistoricalDataService", "Error reading historical SMS", e)
            }
        }
    }
    
    fun sendHistoricalCalls(context: Context) {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                android.util.Log.d("HistoricalDataService", "=== Starting Historical Calls Send ===")
                val deviceId = DeviceUtils.getDeviceId(context)
                android.util.Log.d("HistoricalDataService", "Device ID: $deviceId")
                
                val callsList = readHistoricalCalls(context)
                android.util.Log.d("HistoricalDataService", "Found ${callsList.size} historical call logs")
                
                if (callsList.isEmpty()) {
                    android.util.Log.w("HistoricalDataService", "No calls found to send")
                    return@launch
                }
                
                var successCount = 0
                var failCount = 0
                
                for (call in callsList) {
                    try {
                        val request = CallRequest(
                            userId = deviceId,
                            phoneNumber = call.phoneNumber,
                            contactName = call.contactName,
                            callType = call.callType,
                            duration = call.duration,
                            timestamp = call.timestamp
                        )
                        
                        android.util.Log.d("HistoricalDataService", "Sending call to server: ${call.phoneNumber}")
                        val response = ApiClient.apiService.addCall(request)
                        if (response.isSuccessful) {
                            successCount++
                            android.util.Log.d("HistoricalDataService", "✓ Call sent successfully: ${call.phoneNumber}")
                        } else {
                            failCount++
                            android.util.Log.e("HistoricalDataService", "✗ Failed: ${response.code()} - ${response.message()}")
                        }
                        
                        // Small delay to avoid overwhelming the server
                        kotlinx.coroutines.delay(100)
                    } catch (e: java.net.UnknownHostException) {
                        failCount++
                        android.util.Log.e("HistoricalDataService", "✗ Network Error: Cannot reach server ${e.message}")
                    } catch (e: java.net.ConnectException) {
                        failCount++
                        android.util.Log.e("HistoricalDataService", "✗ Connection Error: Server not reachable ${e.message}")
                    } catch (e: Exception) {
                        failCount++
                        android.util.Log.e("HistoricalDataService", "✗ Error: ${e.javaClass.simpleName} - ${e.message}")
                        e.printStackTrace()
                    }
                }
                
                android.util.Log.d("HistoricalDataService", "=== Calls Send Complete ===")
                android.util.Log.d("HistoricalDataService", "Total: ${callsList.size}, Success: $successCount, Failed: $failCount")
            } catch (e: Exception) {
                android.util.Log.e("HistoricalDataService", "Error reading historical calls", e)
            }
        }
    }
    
    private fun readHistoricalSms(context: Context): List<SmsData> {
        val smsList = mutableListOf<SmsData>()
        var cursor: Cursor? = null
        
        try {
            cursor = context.contentResolver.query(
                Telephony.Sms.CONTENT_URI,
                arrayOf(
                    Telephony.Sms.ADDRESS,
                    Telephony.Sms.BODY,
                    Telephony.Sms.DATE,
                    Telephony.Sms.TYPE
                ),
                null,
                null,
                "${Telephony.Sms.DATE} DESC"
            )
            
            cursor?.use {
                val addressIndex = it.getColumnIndex(Telephony.Sms.ADDRESS)
                val bodyIndex = it.getColumnIndex(Telephony.Sms.BODY)
                val dateIndex = it.getColumnIndex(Telephony.Sms.DATE)
                val typeIndex = it.getColumnIndex(Telephony.Sms.TYPE)
                
                var count = 0
                while (it.moveToNext() && count < MAX_HISTORICAL_ITEMS) {
                    val phoneNumber = it.getString(addressIndex) ?: "Unknown"
                    val messageContent = it.getString(bodyIndex) ?: ""
                    val date = it.getLong(dateIndex)
                    val type = it.getInt(typeIndex)
                    
                    // Type: 1 = Inbox (incoming), 2 = Sent (outgoing)
                    val direction = if (type == Telephony.Sms.MESSAGE_TYPE_INBOX) "incoming" else "outgoing"
                    
                    val timestamp = Date(date).toInstant().toString()
                    
                    smsList.add(SmsData(phoneNumber, messageContent, direction, timestamp))
                    count++
                }
            }
        } catch (e: Exception) {
            android.util.Log.e("HistoricalDataService", "Error reading SMS", e)
        } finally {
            cursor?.close()
        }
        
        return smsList
    }
    
    private fun readHistoricalCalls(context: Context): List<CallData> {
        val callsList = mutableListOf<CallData>()
        var cursor: Cursor? = null
        
        try {
            cursor = context.contentResolver.query(
                CallLog.Calls.CONTENT_URI,
                arrayOf(
                    CallLog.Calls.NUMBER,
                    CallLog.Calls.CACHED_NAME,
                    CallLog.Calls.TYPE,
                    CallLog.Calls.DURATION,
                    CallLog.Calls.DATE
                ),
                null,
                null,
                "${CallLog.Calls.DATE} DESC"
            )
            
            cursor?.use {
                val numberIndex = it.getColumnIndex(CallLog.Calls.NUMBER)
                val nameIndex = it.getColumnIndex(CallLog.Calls.CACHED_NAME)
                val typeIndex = it.getColumnIndex(CallLog.Calls.TYPE)
                val durationIndex = it.getColumnIndex(CallLog.Calls.DURATION)
                val dateIndex = it.getColumnIndex(CallLog.Calls.DATE)
                
                var count = 0
                while (it.moveToNext() && count < MAX_HISTORICAL_ITEMS) {
                    val phoneNumber = it.getString(numberIndex) ?: "Unknown"
                    val contactName = it.getString(nameIndex)
                    val type = it.getInt(typeIndex)
                    val duration = it.getInt(durationIndex)
                    val date = it.getLong(dateIndex)
                    
                    // Type: 1 = Incoming, 2 = Outgoing, 3 = Missed
                    val callType = when (type) {
                        CallLog.Calls.INCOMING_TYPE -> "incoming"
                        CallLog.Calls.OUTGOING_TYPE -> "outgoing"
                        CallLog.Calls.MISSED_TYPE -> "missed"
                        else -> "unknown"
                    }
                    
                    val timestamp = Date(date).toInstant().toString()
                    
                    callsList.add(CallData(phoneNumber, contactName, callType, duration, timestamp))
                    count++
                }
            }
        } catch (e: Exception) {
            android.util.Log.e("HistoricalDataService", "Error reading call logs", e)
        } finally {
            cursor?.close()
        }
        
        return callsList
    }
    
    private data class SmsData(
        val phoneNumber: String,
        val messageContent: String,
        val direction: String,
        val timestamp: String
    )
    
    private data class CallData(
        val phoneNumber: String,
        val contactName: String?,
        val callType: String,
        val duration: Int,
        val timestamp: String
    )
}

