package com.ppz.projekty.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class LoginRequest(
    val username: String,
    val password: String,
    val registrationId: Int,
    val identityKey: String
)

@Serializable
data class RegisterRequest(
    val username: String,
    val password: String,
    val registrationId: Int,
    val identityKey: String
)

@Serializable
data class AuthResponse(
    val userId: String,
    val username: String,
    val deviceId: Int,
    val token: String
)

@Serializable
data class UserDto(
    val id: String,
    val username: String,
    val identityKey: String? = null
)

@Serializable
data class ErrorResponse(
    val statusCode: Int,
    val message: String,
    val error: String? = null
)