package com.ppz.projekty.data.repository

import com.ppz.projekty.data.model.Contact
import com.ppz.projekty.data.model.Message
import com.ppz.projekty.data.model.User
import kotlinx.coroutines.flow.Flow

interface ChatRepository {
    fun observeCurrentUser(): Flow<User?>
    fun observeContacts(): Flow<List<Contact>>
    suspend fun refreshContacts(): Result<Unit>
    fun observeMessages(chatId: String): Flow<List<Message>>
    suspend fun sendMessage(chatId: String, text: String): Result<Unit>
    suspend fun receiveMessages()
    suspend fun markChatRead(chatId: String)
}