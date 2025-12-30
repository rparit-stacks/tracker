package com.rps.tracker.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.telephony.TelephonyManager
import com.rps.tracker.api.ApiClient
import com.rps.tracker.api.CallRequest
import com.rps.tracker.utils.DeviceUtils
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.util.*

class CallReceiver : BroadcastReceiver() {
    
    private var lastState = TelephonyManager.CALL_STATE_IDLE
    private var callStartTime: Date? = null
    private var isIncoming = false
    private var savedNumber: String? = null
    
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == TelephonyManager.ACTION_PHONE_STATE_CHANGED) {
            val state = intent.getStringExtra(TelephonyManager.EXTRA_STATE)
            val number = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER)
            
            when (state) {
                TelephonyManager.EXTRA_STATE_RINGING -> {
                    // Incoming call
                    isIncoming = true
                    callStartTime = Date()
                    savedNumber = number
                    lastState = TelephonyManager.CALL_STATE_RINGING
                }
                TelephonyManager.EXTRA_STATE_OFFHOOK -> {
                    // Call answered or outgoing call
                    if (lastState != TelephonyManager.CALL_STATE_RINGING) {
                        // Outgoing call
                        isIncoming = false
                        callStartTime = Date()
                        savedNumber = number
                    }
                    lastState = TelephonyManager.CALL_STATE_OFFHOOK
                }
                TelephonyManager.EXTRA_STATE_IDLE -> {
                    // Call ended
                    if (lastState == TelephonyManager.CALL_STATE_RINGING) {
                        // Missed call
                        sendCallToServer(
                            context,
                            savedNumber ?: "Unknown",
                            "missed",
                            0
                        )
                    } else if (callStartTime != null) {
                        // Call completed
                        val duration = ((Date().time - callStartTime!!.time) / 1000).toInt()
                        val callType = if (isIncoming) "incoming" else "outgoing"
                        sendCallToServer(
                            context,
                            savedNumber ?: "Unknown",
                            callType,
                            duration
                        )
                    }
                    lastState = TelephonyManager.CALL_STATE_IDLE
                    callStartTime = null
                    savedNumber = null
                }
            }
        }
    }
    
    private fun sendCallToServer(context: Context, phoneNumber: String, callType: String, duration: Int) {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val deviceId = DeviceUtils.getDeviceId(context)
                val request = CallRequest(
                    userId = deviceId,
                    phoneNumber = phoneNumber,
                    contactName = null,
                    callType = callType,
                    duration = duration,
                    timestamp = Date().toInstant().toString()
                )
                
                val response = ApiClient.apiService.addCall(request)
                if (response.isSuccessful) {
                    android.util.Log.d("CallReceiver", "Call logged successfully")
                } else {
                    android.util.Log.e("CallReceiver", "Failed to log call: ${response.message()}")
                }
            } catch (e: Exception) {
                android.util.Log.e("CallReceiver", "Error logging call", e)
            }
        }
    }
}

