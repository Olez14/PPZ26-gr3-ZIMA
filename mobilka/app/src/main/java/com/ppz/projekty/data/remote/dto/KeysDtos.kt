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

