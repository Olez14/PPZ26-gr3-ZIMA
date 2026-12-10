package com.ppz.projekty.data.remote.dto

import kotlinx.serialization.Serializable


@Serializable
data class OutgoingMessageDto(
    val deviceId: Int,
    val registrationId: Int,
    val type: Int,
    val content: String
)

@Serializable
data class SendMessageRequest(
    val username: String,
    val messages: List<OutgoingMessageDto>
)

@Serializable
data class ReceivedMessageDto(
    val id: String,
    val guid: String,
    val type: Int,
    val content: String,
    val createdAt: String,
    val senderUsername: String? = null,
    val senderDeviceId: Int? = null
)

@Serializable
data class AckRequest(
    val ids: List<String>
)

