package com.ppz.projekty.data.repository

import com.ppz.projekty.data.model.AppSettings
import com.ppz.projekty.data.model.Contact
import com.ppz.projekty.data.model.Message
import com.ppz.projekty.data.model.User
import com.ppz.projekty.data.model.capitalized
import com.ppz.projekty.data.model.withSettings
import com.ppz.projekty.data.remote.ApiService
import com.ppz.projekty.data.remote.dto.UserDto
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import retrofit2.HttpException
import java.io.IOException
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.util.UUID

class ApiChatRepository(
    private val api: ApiService,
    private val session: Flow<User?>,
    private val settings: Flow<AppSettings>
) : ChatRepository {

    private val users = MutableStateFlow<List<UserDto>>(emptyList())
    private val messages = MutableStateFlow<List<Message>>(emptyList())

    override fun observeCurrentUser(): Flow<User?> = combine(session, settings) { user, settings -> user?.withSettings(settings) }

    override fun observeContacts(): Flow<List<Contact>> =
        combine(users, session) { users, me ->
            users
                .filter { it.id != me?.id }
                .map { it.toContact() }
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

    override fun observeMessages(chatId: String): Flow<List<Message>> =
        messages.map { all -> all.filter { it.chatId == chatId } }

    override suspend fun sendMessage(chatId: String, text: String) {
        val me = session.first() ?: return
        val message = Message(
            id = UUID.randomUUID().toString(),
            chatId = chatId,
            senderId = me.id,
            text = text,
            time = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"))
        )
        messages.update { it + message }
    }

    private fun UserDto.toContact() = Contact(
        id = id,
        name = username.capitalized(),
        lastMessage = "Brak wiadomości",
        time = "",
        isOnline = false
    )
}