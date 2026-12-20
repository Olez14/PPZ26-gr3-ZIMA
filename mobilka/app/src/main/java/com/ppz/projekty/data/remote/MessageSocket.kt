package com.ppz.projekty.data.remote

import android.util.Log
import com.ppz.projekty.data.remote.dto.AckRequest
import com.ppz.projekty.data.remote.dto.PresenceDto
import com.ppz.projekty.data.remote.dto.PresenceEvent
import com.ppz.projekty.data.remote.dto.PresenceSnapshotDto
import com.ppz.projekty.data.remote.dto.ReceivedMessageDto
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.put
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import java.util.concurrent.TimeUnit

@Serializable
private data class SocketEnvelope(
    val event: String,
    val data: JsonElement = JsonNull
)

class MessageSocket(
    private val client: OkHttpClient,
    private val json: Json,
    private val url: String,
    private val tokenProvider: suspend () -> String?
) {
    @Volatile
    private var socket: WebSocket? = null

    private val wsClient = client.newBuilder().pingInterval(20, TimeUnit.SECONDS).build()

    private val channel = Channel<ReceivedMessageDto>(Channel.UNLIMITED)
    val incoming: Flow<ReceivedMessageDto> = channel.receiveAsFlow()
    private val presenceChannel = Channel<PresenceEvent>(Channel.UNLIMITED)
    val presence: Flow<PresenceEvent> = presenceChannel.receiveAsFlow()

    suspend fun connect() {
        if (socket != null) return
        val token = tokenProvider() ?: return
        val request = Request.Builder().url(url).build()

        socket = wsClient.newWebSocket(request, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                webSocket.send(event("auth", buildJsonObject { put("token", token) }))
            }

            override fun onMessage(webSocket: WebSocket, text: String) {
                runCatching {
                    val envelope = json.decodeFromString<SocketEnvelope>(text)
                    when (envelope.event) {
                        "message" -> channel.trySend(json.decodeFromJsonElement<ReceivedMessageDto>(envelope.data))
                        "presence" -> {
                            val dto = json.decodeFromJsonElement<PresenceDto>(envelope.data)
                            presenceChannel.trySend(PresenceEvent.Changed(dto.username, dto.online))
                        }
                        "presence_snapshot" -> {
                            val dto = json.decodeFromJsonElement<PresenceSnapshotDto>(envelope.data)
                            presenceChannel.trySend(PresenceEvent.Snapshot(dto.online.toSet()))
                        }
                    }
                }.onFailure { Log.w("MessageSocket", "Nie udało się obsłużyć zdarzenia", it) }
            }

            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                Log.w("MessageSocket", "Błąd połączenia", t)
                if (socket === webSocket) dropped()
            }

            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                if (socket === webSocket) dropped()
            }
        })
    }

    fun ack(ids: List<String>) {
        socket?.send(event("ack", json.encodeToJsonElement(AckRequest(ids))))
    }

    fun disconnect() {
        socket?.close(1000, "Koniec")
        dropped()
    }

    private fun dropped() {
        socket = null
        presenceChannel.trySend(PresenceEvent.Snapshot(emptySet()))
    }

    private fun event(name: String, data: JsonElement): String =
        json.encodeToString(SocketEnvelope(name, data))
}