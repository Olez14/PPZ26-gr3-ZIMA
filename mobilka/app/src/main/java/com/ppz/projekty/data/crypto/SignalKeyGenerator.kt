package com.ppz.projekty.data.crypto

import android.util.Base64
import org.signal.libsignal.protocol.IdentityKeyPair
import org.signal.libsignal.protocol.ecc.Curve
import org.signal.libsignal.protocol.state.PreKeyRecord
import org.signal.libsignal.protocol.state.SignedPreKeyRecord
import org.signal.libsignal.protocol.util.KeyHelper

data class DeviceKeys(
    val identityKeyPair: IdentityKeyPair,
    val registrationId: Int,
    val signedPreKey: SignedPreKeyRecord,
    val oneTimePreKeys: List<PreKeyRecord>,
) {
    val identityKeyBase64: String get() = identityKeyPair.publicKey.serialize().toBase64()
}

object SignalKeyGenerator {

    const val ONE_TIME_BATCH = 100

    fun generate(): DeviceKeys {
        val identity = IdentityKeyPair.generate()
        return DeviceKeys(
            identityKeyPair = identity,
            registrationId = KeyHelper.generateRegistrationId(false),
            signedPreKey = generateSignedPreKey(identity, keyId = 1),
            oneTimePreKeys = generateOneTimePreKeys(startId = 1, count = ONE_TIME_BATCH),
        )
    }

    fun generateSignedPreKey(identity: IdentityKeyPair, keyId: Int): SignedPreKeyRecord {
        val keyPair = Curve.generateKeyPair()
        val signature = identity.privateKey.calculateSignature(keyPair.publicKey.serialize())
        return SignedPreKeyRecord(keyId, System.currentTimeMillis(), keyPair, signature)
    }

    fun generateOneTimePreKeys(startId: Int, count: Int): List<PreKeyRecord> =
        (startId until startId + count).map { id -> PreKeyRecord(id, Curve.generateKeyPair()) }
}

fun ByteArray.toBase64(): String = Base64.encodeToString(this, Base64.NO_WRAP)
fun String.fromBase64(): ByteArray = Base64.decode(this, Base64.NO_WRAP)
fun ByteArray.toFingerprint(): String = drop(1).joinToString("") { "%02X".format(it) }.chunked(4).joinToString(" ")