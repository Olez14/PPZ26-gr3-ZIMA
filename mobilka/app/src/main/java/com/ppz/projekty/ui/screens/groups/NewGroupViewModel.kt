package com.ppz.projekty.ui.screens.groups

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.ppz.projekty.data.model.Contact
import com.ppz.projekty.data.repository.ChatRepository
import com.ppz.projekty.data.repository.GroupRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

const val MAX_GROUP_NAME = 40

data class NewGroupUiState(
    val name: String = "",
    val contacts: List<Contact> = emptyList(),
    val selectedIds: Set<String> = emptySet(),
    val isCreating: Boolean = false,
    val errorMessage: String? = null,
    val createdGroupId: String? = null
) {
    val canCreate: Boolean
        get() = name.isNotBlank() && selectedIds.isNotEmpty() && !isCreating
}

class NewGroupViewModel(
    private val groupRepository: GroupRepository,
    private val chatRepository: ChatRepository
) : ViewModel() {

    private val form = MutableStateFlow(NewGroupUiState())

    val uiState: StateFlow<NewGroupUiState> = combine(
        form,
        chatRepository.observeContacts()
    ) { form, contacts ->
        form.copy(contacts = contacts)
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = NewGroupUiState()
    )

    init {
        viewModelScope.launch { chatRepository.refreshContacts() }
    }

    fun onNameChange(name: String) {
        if (name.length <= MAX_GROUP_NAME) {
            form.update { it.copy(name = name, errorMessage = null) }
        }
    }

    fun onToggleMember(contactId: String) {
        form.update { state ->
            val selected = if (contactId in state.selectedIds) state.selectedIds - contactId
            else state.selectedIds + contactId
            state.copy(selectedIds = selected)
        }
    }

    fun create() {
        val state = form.value
        if (state.name.isBlank() || state.selectedIds.isEmpty() || state.isCreating) return

        viewModelScope.launch {
            form.update { it.copy(isCreating = true, errorMessage = null) }
            groupRepository.createGroup(state.name, state.selectedIds)
                .onSuccess { group ->
                    form.update { it.copy(isCreating = false, createdGroupId = group.id) }
                }
                .onFailure { e ->
                    form.update { it.copy(isCreating = false, errorMessage = e.message) }
                }
        }
    }
}