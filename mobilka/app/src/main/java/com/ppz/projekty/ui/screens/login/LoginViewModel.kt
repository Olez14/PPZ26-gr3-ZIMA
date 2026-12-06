package com.ppz.projekty.ui.screens.login

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.ppz.projekty.data.repository.AuthRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class LoginUiState(
    val email: String = "",
    val password: String = "",
    val confirmPassword: String = "",
    val username: String = "",
    val isRegister: Boolean = false,
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val isLoggedIn: Boolean = false
)

class LoginViewModel(private val authRepository: AuthRepository) : ViewModel() {
    private val _uiState = MutableStateFlow(LoginUiState())
    val uiState: StateFlow<LoginUiState> = _uiState.asStateFlow()

    fun onPasswordChange(value: String) = _uiState.update { it.copy(password = value, errorMessage = null) }
    fun onConfirmPasswordChange(value: String) = _uiState.update { it.copy(confirmPassword = value, errorMessage = null) }
    fun onUsernameChange(value: String) = _uiState.update { it.copy(username = value, errorMessage = null) }
    fun onModeChange(isRegister: Boolean) = _uiState.update { it.copy(isRegister = isRegister, errorMessage = null) }

    fun submit() {
        val state = _uiState.value
        if (state.isLoading) return

        val error = validate(state)
        if(error != null) {
            _uiState.update { it.copy(errorMessage = error) }
            return
        }

        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }

            val username = state.username.trim().lowercase()
            val result = if (state.isRegister) {
                authRepository.register(username, state.password)
            } else {
                authRepository.login(username, state.password)
            }

            result
                .onSuccess { _uiState.update { it.copy(isLoading = false, isLoggedIn = true) } }
                .onFailure { e -> _uiState.update { it.copy(isLoading = false, errorMessage = e.message ?: "Nieznany błąd") } }
        }
    }

    private val usernameRegex = Regex("^[a-z0-9_]{3,16}$")

    private fun validate(state: LoginUiState): String? {
        if (!usernameRegex.matches(state.username.trim().lowercase())) {
            return "Login musi mieć 3–16 znaków (małe litery, cyfry i _)"
        }
        if (state.password.isEmpty()) {
            return "Podaj hasło"
        }
        if (state.isRegister && state.password.length < 8) {
            return "Hasło musi mieć co najmniej 8 znaków"
        }
        if (state.isRegister && state.password != state.confirmPassword) {
            return "Hasła nie są identyczne"
        }
        return null
    }
}