package com.ppz.projekty.ui.screens.profile

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.ppz.projekty.data.model.AppSettings
import com.ppz.projekty.data.model.DeviceInfo
import com.ppz.projekty.data.model.Presence
import com.ppz.projekty.data.model.User
import com.ppz.projekty.data.repository.AuthRepository
import com.ppz.projekty.data.repository.ChatRepository
import com.ppz.projekty.data.repository.SettingsRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

const val MAX_DISPLAY_NAME = 32

data class ProfileUiState(
    val user: User? = null,
    val settings: AppSettings = AppSettings(),
    val device: DeviceInfo? = null,
    val preKeyCount: Int? = null,
    val isCountLoading: Boolean = false
)

private data class CountState(
    val value: Int? = null,
    val isLoading: Boolean = false
)

class ProfileViewModel(
    private val authRepository: AuthRepository,
    chatRepository: ChatRepository,
    private val settingsRepository: SettingsRepository
) : ViewModel() {

    private val countState = MutableStateFlow(CountState())

    val uiState: StateFlow<ProfileUiState> = combine(
        chatRepository.observeCurrentUser(),
        settingsRepository.settings,
        authRepository.deviceInfo,
        countState
    ) { user, settings, device, count ->
        ProfileUiState(
            user = user,
            settings = settings,
            device = device,
            preKeyCount = count.value,
            isCountLoading = count.isLoading
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = ProfileUiState()
    )

    init {
        refreshCount()
    }

    fun refreshCount() {
        viewModelScope.launch {
            countState.update { it.copy(isLoading = true) }
            val result = authRepository.preKeyCount()
            countState.value = CountState(value = result.getOrNull(), isLoading = false)
        }
    }

    fun onPresenceChange(presence: Presence) = updateSettings { it.copy(presence = presence) }

    fun onAvatarColorChange(index: Int) = updateSettings { it.copy(avatarColor = index) }

    fun onDisplayNameSave(name: String) =
        updateSettings { it.copy(displayName = name.trim().take(MAX_DISPLAY_NAME)) }

    private fun updateSettings(transform: (AppSettings) -> AppSettings) {
        viewModelScope.launch { settingsRepository.update(transform) }
    }
}