package com.ppz.projekty.navigation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.ppz.projekty.data.model.User
import com.ppz.projekty.data.repository.AuthRepository
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.filterIsInstance
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

sealed interface SessionState {
    data object Loading : SessionState
    data object LoggedOut : SessionState
    data class LoggedIn(val user: User) : SessionState
}

class AppViewModel(
    private val authRepository: AuthRepository
) : ViewModel() {

    val sessionState: StateFlow<SessionState> = authRepository.session
        .map { user -> if (user == null) SessionState.LoggedOut else SessionState.LoggedIn(user) }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.Eagerly,
            initialValue = SessionState.Loading
        )
    init {
        viewModelScope.launch {
            sessionState.filterIsInstance<SessionState.LoggedIn>().collect { authRepository.refillPreKeysIfNeeded() }
        }
    }

    fun logout() {
        viewModelScope.launch { authRepository.logout() }
    }
}

