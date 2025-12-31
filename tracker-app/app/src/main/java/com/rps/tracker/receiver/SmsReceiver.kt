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
                android.util.Log.d("SmsReceiver", "Attempting to send SMS to server: $phoneNumber")
                
                val deviceId = DeviceUtils.getDeviceId(context)
                val request = SmsRequest(
                    userId = deviceId,
                    phoneNumber = phoneNumber,
                    messageContent = messageContent,
                    direction = direction,
                    timestamp = Date().toInstant().toString()
                )
                
                android.util.Log.d("SmsReceiver", "Sending request: userId=$deviceId, phone=$phoneNumber")
                
                val response = ApiClient.apiService.addSms(request)
                
                if (response.isSuccessful) {
                    android.util.Log.d("SmsReceiver", "✓ SMS logged successfully: ${response.body()?.data?.id}")
                } else {
                    android.util.Log.e("SmsReceiver", "✗ Failed to log SMS: ${response.code()} - ${response.message()}")
                    android.util.Log.e("SmsReceiver", "Error body: ${response.errorBody()?.string()}")
                }
            } catch (e: java.net.UnknownHostException) {
                android.util.Log.e("SmsReceiver", "✗ Network Error: Cannot reach server. Check IP address and network connection", e)
            } catch (e: java.net.ConnectException) {
                android.util.Log.e("SmsReceiver", "✗ Connection Error: Server not reachable. Is server running?", e)
            } catch (e: java.net.SocketTimeoutException) {
                android.util.Log.e("SmsReceiver", "✗ Timeout Error: Server took too long to respond", e)
            } catch (e: Exception) {
                android.util.Log.e("SmsReceiver", "✗ Error logging SMS", e)
                android.util.Log.e("SmsReceiver", "Exception type: ${e.javaClass.simpleName}, Message: ${e.message}")
                e.printStackTrace()
            }
        }
    }
}

