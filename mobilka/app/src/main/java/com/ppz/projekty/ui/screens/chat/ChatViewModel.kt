package com.ppz.projekty.ui.screens.chat

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.navigation.toRoute
import com.ppz.projekty.data.model.Contact
import com.ppz.projekty.data.model.Message
import com.ppz.projekty.data.repository.ChatRepository
import com.ppz.projekty.navigation.Chat
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class ChatUiState(
    val contact: Contact? = null,
    val messages: List<Message> = emptyList(),
    val currentUserId: String = ""
)

class ChatViewModel(
    savedStateHandle: SavedStateHandle,
    private val repository: ChatRepository
) : ViewModel() {
    private val chatId = savedStateHandle.toRoute<Chat>().chatId


    val uiState: StateFlow<ChatUiState> = combine(
        repository.observeCurrentUser(),
        repository.observeContacts(),
        repository.observeMessages(chatId)
    ) { user, contacts, messages ->
        ChatUiState(
            contact = contacts.firstOrNull { it.id == chatId },
            messages = messages,
            currentUserId = user?.id ?: ""
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = ChatUiState()
    )

    init {
        viewModelScope.launch {
            repository.observeMessages(chatId).collect { repository.markChatRead(chatId) }
        }
    }
    fun sendMessage(text: String) {
        if (text.isBlank()) return
        viewModelScope.launch {
            repository.sendMessage(chatId, text.trim())
        }
    }
}