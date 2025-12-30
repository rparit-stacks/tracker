package com.rps.tracker.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony
import android.telephony.SmsMessage
import com.rps.tracker.api.ApiClient
import com.rps.tracker.api.SmsRequest
import com.rps.tracker.utils.DeviceUtils
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.util.*

class SmsReceiver : BroadcastReceiver() {
    
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Telephony.Sms.Intents.SMS_RECEIVED_ACTION) {
            val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
            
            for (message in messages) {
                val phoneNumber = message.displayOriginatingAddress ?: "Unknown"
                val messageBody = message.messageBody ?: ""
                
                sendSmsToServer(context, phoneNumber, messageBody, "incoming")
            }
        }
    }
    
    private fun sendSmsToServer(context: Context, phoneNumber: String, messageContent: String, direction: String) {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val deviceId = DeviceUtils.getDeviceId(context)
                val request = SmsRequest(
                    userId = deviceId,
                    phoneNumber = phoneNumber,
                    messageContent = messageContent,
                    direction = direction,
                    timestamp = Date().toInstant().toString()
                )
                
                val response = ApiClient.apiService.addSms(request)
                if (response.isSuccessful) {
                    android.util.Log.d("SmsReceiver", "SMS logged successfully")
                } else {
                    android.util.Log.e("SmsReceiver", "Failed to log SMS: ${response.message()}")
                }
            } catch (e: Exception) {
                android.util.Log.e("SmsReceiver", "Error logging SMS", e)
            }
        }
    }
}

