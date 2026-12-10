package com.ppz.projekty.data.crypto

import com.ppz.projekty.data.remote.dto.DeviceBundleDto
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.signal.libsignal.protocol.IdentityKey
import org.signal.libsignal.protocol.SessionBuilder
import org.signal.libsignal.protocol.SessionCipher
import org.signal.libsignal.protocol.SignalProtocolAddress
import org.signal.libsignal.protocol.ecc.Curve
import org.signal.libsignal.protocol.message.CiphertextMessage
import org.signal.libsignal.protocol.message.PreKeySignalMessage
import org.signal.libsignal.protocol.message.SignalMessage
import org.signal.libsignal.protocol.state.PreKeyBundle

private const val TYPE_PREKEY = 1
private const val TYPE_NORMAL = 2

class SignalCipher(private val store: SignalStore) : MessageCipher {

    private val mutex = Mutex()

    override suspend fun encrypt(recipient: String, device: DeviceBundleDto, text: String): EncryptedMessage =
        locked {
            val address = SignalProtocolAddress(recipient, device.deviceId)

            if (!store.containsSession(address)) {
                SessionBuilder(store, address).process(device.toPreKeyBundle())
            }

            val message = SessionCipher(store, address).encrypt(text.toByteArray(Charsets.UTF_8))
            EncryptedMessage(
                type = if (message.type == CiphertextMessage.PREKEY_TYPE) TYPE_PREKEY else TYPE_NORMAL,
                content = message.serialize()
            )
        }

    override suspend fun decrypt(sender: String, senderDeviceId: Int, type: Int, content: ByteArray): String =
        locked {
            val cipher = SessionCipher(store, SignalProtocolAddress(sender, senderDeviceId))
            val plain = if (type == TYPE_PREKEY) cipher.decrypt(PreKeySignalMessage(content))
            else cipher.decrypt(SignalMessage(content))
            String(plain, Charsets.UTF_8)
        }

    override suspend fun reset(recipient: String) = locked { store.deleteAllSessions(recipient) }
    private suspend fun <T> locked(block: () -> T): T =
        withContext(Dispatchers.IO) { mutex.withLock { block() } }

    private fun DeviceBundleDto.toPreKeyBundle() = PreKeyBundle(
        registrationId,
        deviceId,
        oneTimePreKey?.keyId ?: -1,
        oneTimePreKey?.let { Curve.decodePoint(it.publicKey.fromBase64(), 0) },
        signedPreKey.keyId,
        Curve.decodePoint(signedPreKey.publicKey.fromBase64(), 0),
        signedPreKey.signature.fromBase64(),
        IdentityKey(identityKey.fromBase64(), 0)
    )
}
