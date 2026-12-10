package com.ppz.projekty.data.crypto

import com.ppz.projekty.data.remote.dto.DeviceBundleDto

class EncryptedMessage(
    val type: Int,
    val content: ByteArray
)

interface MessageCipher {
    suspend fun encrypt(recipient: String, device: DeviceBundleDto, text: String): EncryptedMessage
    suspend fun decrypt(sender: String, senderDeviceId: Int, type: Int, content: ByteArray): String

    suspend fun reset(recipient: String) {}
}


class PlaintextCipher : MessageCipher {
    override suspend fun encrypt(recipient: String, device: DeviceBundleDto, text: String) =
        EncryptedMessage(type = 2, content = text.toByteArray(Charsets.UTF_8))

    override suspend fun decrypt(sender: String, senderDeviceId: Int, type: Int, content: ByteArray) =
        String(content, Charsets.UTF_8)

}
