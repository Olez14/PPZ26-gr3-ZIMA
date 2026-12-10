package com.ppz.projekty.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class SignedPreKeyDto(
    val keyId: Int,
    val publicKey: String,
    val signature: String
)

@Serializable
data class OneTimePreKeyDto(
    val keyId: Int,
    val publicKey: String
)

@Serializable
data class KeysUploadRequest(
    val signedPreKey: SignedPreKeyDto? = null,
    val oneTimePreKeys: List<OneTimePreKeyDto> = emptyList()
)

@Serializable
data class KeysCountResponse(
    val count: Int
)

@Serializable
data class KeyBundleRequest(
    val username: String
)

@Serializable
data class DeviceBundleDto(
    val deviceId: Int,
    val registrationId: Int,
    val identityKey: String,
    val signedPreKey: SignedPreKeyDto,
    val oneTimePreKey: OneTimePreKeyDto? = null
)

@Serializable
data class KeyBundleResponse(
    val username: String,
    val devices: List<DeviceBundleDto>
)