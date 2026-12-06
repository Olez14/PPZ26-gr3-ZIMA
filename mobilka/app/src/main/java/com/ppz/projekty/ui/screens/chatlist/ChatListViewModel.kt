package com.ppz.projekty.ui.screens.chatlist

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.ppz.projekty.data.model.Contact
import com.ppz.projekty.data.model.User
import com.ppz.projekty.data.repository.ChatRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class ChatListUiState(
    val currentUser: User? = null,
    val query: String = "",
    val contacts: List<Contact> = emptyList(),
    val onlineCount: Int = 0,
    val isLoading: Boolean = false,
    val errorMessage: String? = null
)

private data class LoadState(
    val isLoading: Boolean = false,
    val errorMessage: String? = null
)

class ChatListViewModel(
    private val repository: ChatRepository
) : ViewModel() {

    private val query = MutableStateFlow("")
    private val loadState = MutableStateFlow(LoadState())

    val uiState: StateFlow<ChatListUiState> = combine(
        repository.observeCurrentUser(),
        repository.observeContacts(),
        query,
        loadState
    ) { user, contacts, query, load ->
        ChatListUiState(
            currentUser = user,
            query = query,
            contacts = if (query.isBlank()) contacts
            else contacts.filter { it.name.contains(query.trim(), ignoreCase = true) },
            onlineCount = contacts.count { it.isOnline },
            isLoading = load.isLoading,
            errorMessage = load.errorMessage
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = ChatListUiState()
    )

    init {
        refresh()
    }

    fun onQueryChange(newQuery: String) {
        query.value = newQuery
    }

    fun refresh() {
        viewModelScope.launch {
            loadState.value = LoadState(isLoading = true)
            repository.refreshContacts()
                .onSuccess { loadState.value = LoadState() }
                .onFailure { e -> loadState.value = LoadState(errorMessage = e.message) }
        }
    }
}