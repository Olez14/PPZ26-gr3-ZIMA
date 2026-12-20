package com.ppz.projekty.data.repository

import android.util.Base64
import android.util.Log
import com.ppz.projekty.data.crypto.MessageCipher
import com.ppz.projekty.data.crypto.toBase64
import com.ppz.projekty.data.local.db.MessageDao
import com.ppz.projekty.data.local.db.MessageEntity
import com.ppz.projekty.data.model.AppSettings
import com.ppz.projekty.data.model.Contact
import com.ppz.projekty.data.model.Message
import com.ppz.projekty.data.model.User
import com.ppz.projekty.data.model.capitalized
import com.ppz.projekty.data.model.withSettings
import com.ppz.projekty.data.remote.ApiService
import com.ppz.projekty.data.remote.MessageSocket
import com.ppz.projekty.data.remote.dto.DeviceBundleDto
import com.ppz.projekty.data.remote.dto.KeyBundleRequest
import com.ppz.projekty.data.remote.dto.OutgoingMessageDto
import com.ppz.projekty.data.remote.dto.ReceivedMessageDto
import com.ppz.projekty.data.remote.dto.SendMessageRequest
import com.ppz.projekty.data.remote.dto.UserDto
import com.ppz.projekty.data.remote.dto.PresenceEvent
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import retrofit2.HttpException
import java.io.IOException
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.UUID

private const val RECONNECT_DELAY_MS = 5_000L
class ApiChatRepository(
    private val api: ApiService,
    private val session: Flow<User?>,
    private val settings: Flow<AppSettings>,
    private val cipher: MessageCipher,
    private val socket: MessageSocket,
    private val messageDao: MessageDao
) : ChatRepository {

    private val users = MutableStateFlow<List<UserDto>>(emptyList())
    private val devicesCache = mutableMapOf<String, List<DeviceBundleDto>>()

    private val onlineUsers = MutableStateFlow<Set<String>>(emptySet())

    override fun observeCurrentUser(): Flow<User?> = combine(session, settings) { user, settings -> user?.withSettings(settings) }

    @OptIn(ExperimentalCoroutinesApi::class)
    private val myMessages: Flow<List<MessageEntity>> =
        session.flatMapLatest { me ->
            if (me == null) flowOf(emptyList())
            else messageDao.observeAll(me.id)
        }

    override fun observeContacts(): Flow<List<Contact>> =
        combine(users, session, myMessages, onlineUsers) { users, me, messages, online ->
            val byChat = messages.groupBy { it.chatId }
            users
                .filter { it.id != me?.id }
                .map { user -> user to byChat[user.id].orEmpty() }
                .sortedByDescending { (_, chat) -> chat.lastOrNull()?.sentAt ?: 0L }
                .map { (user, chat) -> user.toContact(chat, isOnline = user.username in online) }
        }

    override suspend fun markChatRead(chatId: String) {
        val me = session.first() ?: return
        messageDao.markChatRead(me.id, chatId)
    }

    override suspend fun refreshContacts(): Result<Unit> =
        try {
            users.value = api.getUsers()
            Result.success(Unit)
        } catch (e: HttpException) {
            Result.failure(Exception("Błąd serwera (${e.code()})"))
        } catch (e: IOException) {
            Result.failure(Exception("Brak połączenia z serwerem"))
        }

    @OptIn(ExperimentalCoroutinesApi::class)
    override fun observeMessages(chatId: String): Flow<List<Message>> =
        session.flatMapLatest { me ->
            if (me == null) flowOf(emptyList())
            else messageDao.observeChat(me.id, chatId)
        }.map { list -> list.map { it.toMessage() } }

    override suspend fun sendMessage(chatId: String, text: String): Result<Unit> {
        val me = session.first() ?: return Result.failure(Exception("Brak sesji"))
        val recipient = users.value.firstOrNull { it.id == chatId }
            ?: return Result.failure(Exception("Nie znaleziono odbiorcy"))

        return try {
            deliverWithRetry(recipient.username, text)
            messageDao.insert(
                MessageEntity(
                    id = UUID.randomUUID().toString(),
                    ownerId = me.id,
                    chatId = chatId,
                    senderId = me.id,
                    text = text,
                    sentAt = System.currentTimeMillis()
                )
            )
            Result.success(Unit)
        } catch (e: HttpException) {
            Result.failure(Exception("Błąd serwera (${e.code()})"))
        } catch (e: IOException) {
            Result.failure(Exception("Brak połączenia z serwerem"))
        }
    }

    private suspend fun deliverWithRetry(username: String, text: String) {
        try {
            deliver(username, text)
        } catch (e: HttpException) {
            if (e.code() != 409 && e.code() != 410) throw e
            devicesCache.remove(username)
            cipher.reset(username)
            deliver(username, text)
        }
    }

    private suspend fun deliver(username: String, text: String) {
        val devices = devicesCache.getOrPut(username) {
            api.getKeyBundle(KeyBundleRequest(username)).devices
        }
        val outgoing = devices.map { device ->
            val encrypted = cipher.encrypt(username, device, text)
            OutgoingMessageDto(
                deviceId = device.deviceId,
                registrationId = device.registrationId,
                type = encrypted.type,
                content = encrypted.content.toBase64()
            )
        }
        api.sendMessage(SendMessageRequest(username, outgoing))
    }

    override suspend fun receiveMessages() {
        coroutineScope {
            launch { socket.incoming.collect { handleIncoming(it) } }
            launch { socket.presence.collect { handlePresence(it) }}

            try {
                while (true) {
                    socket.connect()
                    delay(RECONNECT_DELAY_MS)
                }
            } finally {
                socket.disconnect()
            }
        }
    }

    private suspend fun handleIncoming(dto: ReceivedMessageDto) {
        val senderName = dto.senderUsername ?: return
        if (users.value.none { it.username == senderName }) refreshContacts()
        val sender = users.value.firstOrNull { it.username == senderName } ?: return

        val me = session.first() ?: return

        if (!messageDao.exists(dto.id)) {
            val text = runCatching {
                cipher.decrypt(
                    sender = senderName,
                    senderDeviceId = dto.senderDeviceId ?: 1,
                    type = dto.type,
                    content = Base64.decode(dto.content, Base64.NO_WRAP)
                )
            }.getOrElse { e ->
                Log.w("ApiChatRepository", "Nie udało się odszyfrować ${dto.id}", e)
                "Nie udało się odszyfrować wiadomości"
            }
            messageDao.insert(
                MessageEntity(
                    id = dto.id,
                    ownerId = me.id,
                    chatId = sender.id,
                    senderId = sender.id,
                    text = text,
                    sentAt = dto.createdAt.toEpochMillis(),
                    isRead = false
                )
            )
        }
        socket.ack(listOf(dto.id))
    }

    private fun String.toEpochMillis(): Long =
        runCatching { Instant.parse(this).toEpochMilli() }
            .getOrDefault(System.currentTimeMillis())

    private fun handlePresence(event: PresenceEvent) {
        when (event) {
            is PresenceEvent.Snapshot -> onlineUsers.value = event.online
            is PresenceEvent.Changed -> onlineUsers.update { current ->
                if (event.online) current + event.username else current - event.username
            }
        }
    }

    private fun MessageEntity.toMessage() = Message(
        id = id,
        chatId = chatId,
        senderId = senderId,
        text = text,
        time = sentAt.toTimeLabel()
    )
    private fun Long.toTimeLabel(): String {
        val date = Instant.ofEpochMilli(this).atZone(ZoneId.systemDefault())
        val pattern = if (date.toLocalDate() == LocalDate.now()) "HH:mm" else "dd.MM"
        return date.format(DateTimeFormatter.ofPattern(pattern))
    }

    private fun UserDto.toContact(chat: List<MessageEntity>, isOnline: Boolean): Contact {
        val last = chat.lastOrNull()
        return Contact(
            id = id,
            name = username.capitalized(),
            lastMessage = when {
                last == null -> "Brak wiadomości"
                last.senderId != id -> "Ty: ${last.text}"
                else -> last.text
            },
            time = last?.sentAt?.toTimeLabel() ?: "",
            isOnline = isOnline,
            unreadCount = chat.count { !it.isRead }
        )
    }
}