package com.ppz.projekty.data.crypto

import com.ppz.projekty.data.local.SessionStore
import com.ppz.projekty.data.local.db.SignalDao
import com.ppz.projekty.data.local.db.SignalIdentityEntity
import com.ppz.projekty.data.local.db.SignalSessionEntity
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import org.signal.libsignal.protocol.IdentityKey
import org.signal.libsignal.protocol.IdentityKeyPair
import org.signal.libsignal.protocol.InvalidKeyIdException
import org.signal.libsignal.protocol.NoSessionException
import org.signal.libsignal.protocol.SignalProtocolAddress
import org.signal.libsignal.protocol.groups.state.SenderKeyRecord
import org.signal.libsignal.protocol.state.IdentityKeyStore
import org.signal.libsignal.protocol.state.KyberPreKeyRecord
import org.signal.libsignal.protocol.state.PreKeyRecord
import org.signal.libsignal.protocol.state.SessionRecord
import org.signal.libsignal.protocol.state.SignalProtocolStore
import org.signal.libsignal.protocol.state.SignedPreKeyRecord
import java.util.UUID

class SignalStore(
    private val keys: SessionStore,
    private val dao: SignalDao
) : SignalProtocolStore {

    suspend fun clear() = withContext(Dispatchers.IO) {
        dao.clearSessions()
        dao.clearIdentities()
    }

    override fun getIdentityKeyPair(): IdentityKeyPair =
        runBlocking { keys.identityKeyPair() } ?: error("Brak kluczy - zaloguj się ponownie")

    override fun getLocalRegistrationId(): Int =
        runBlocking { keys.registrationId() } ?: error("Brak kluczy - zaloguj się ponownie")

    override fun saveIdentity(address: SignalProtocolAddress, identityKey: IdentityKey): IdentityKeyStore.IdentityChange {
        val old = dao.loadIdentity(address.toString())
        dao.saveIdentity(SignalIdentityEntity(address.toString(), identityKey.serialize()))
        return if (old != null && !old.contentEquals(identityKey.serialize()))
            IdentityKeyStore.IdentityChange.REPLACED_EXISTING
        else IdentityKeyStore.IdentityChange.NEW_OR_UNCHANGED
    }

    override fun isTrustedIdentity(
        address: SignalProtocolAddress,
        identityKey: IdentityKey,
        direction: IdentityKeyStore.Direction
    ): Boolean = true

    override fun getIdentity(address: SignalProtocolAddress): IdentityKey? =
        dao.loadIdentity(address.toString())?.let { IdentityKey(it) }

    override fun loadPreKey(preKeyId: Int): PreKeyRecord =
        runBlocking { keys.oneTimePreKey(preKeyId) } ?: throw InvalidKeyIdException("Brak klucza $preKeyId")

    override fun storePreKey(preKeyId: Int, record: PreKeyRecord) =
        runBlocking { keys.addOneTimePreKeys(listOf(record)) }

    override fun containsPreKey(preKeyId: Int): Boolean =
        runBlocking { keys.oneTimePreKey(preKeyId) } != null

    override fun removePreKey(preKeyId: Int) =
        runBlocking { keys.removeOneTimePreKey(preKeyId) }

    override fun loadSignedPreKey(signedPreKeyId: Int): SignedPreKeyRecord =
        runBlocking { keys.signedPreKey() }?.takeIf { it.id == signedPreKeyId }
            ?: throw InvalidKeyIdException("Brak signed prekey $signedPreKeyId")

    override fun loadSignedPreKeys(): List<SignedPreKeyRecord> =
        listOfNotNull(runBlocking { keys.signedPreKey() })

    override fun containsSignedPreKey(signedPreKeyId: Int): Boolean =
        runBlocking { keys.signedPreKey() }?.id == signedPreKeyId

    override fun storeSignedPreKey(signedPreKeyId: Int, record: SignedPreKeyRecord) = Unit
    override fun removeSignedPreKey(signedPreKeyId: Int) = Unit

    override fun loadSession(address: SignalProtocolAddress): SessionRecord =
        dao.loadSession(address.toString())?.let { SessionRecord(it) } ?: SessionRecord()

    override fun loadExistingSessions(addresses: List<SignalProtocolAddress>): List<SessionRecord> =
        addresses.map { address ->
            dao.loadSession(address.toString())?.let { SessionRecord(it) }
                ?: throw NoSessionException("Brak sesji z $address")
        }

    override fun getSubDeviceSessions(name: String): List<Int> =
        dao.sessionDeviceIds(name).filter { it != 1 }

    override fun storeSession(address: SignalProtocolAddress, record: SessionRecord) =
        dao.saveSession(SignalSessionEntity(address.toString(), address.name, address.deviceId, record.serialize()))

    override fun containsSession(address: SignalProtocolAddress): Boolean =
        dao.loadSession(address.toString()) != null

    override fun deleteSession(address: SignalProtocolAddress) =
        dao.deleteSession(address.toString())

    override fun deleteAllSessions(name: String) =
        dao.deleteAllSessions(name)

    override fun storeSenderKey(sender: SignalProtocolAddress, distributionId: UUID, record: SenderKeyRecord) =
        throw UnsupportedOperationException("Grupy Signala nie są obsługiwane")

    override fun loadSenderKey(sender: SignalProtocolAddress, distributionId: UUID): SenderKeyRecord? = null

    override fun loadKyberPreKey(kyberPreKeyId: Int): KyberPreKeyRecord =
        throw InvalidKeyIdException("Kyber nie jest używany")

    override fun loadKyberPreKeys(): List<KyberPreKeyRecord> = emptyList()
    override fun storeKyberPreKey(kyberPreKeyId: Int, record: KyberPreKeyRecord) = Unit
    override fun containsKyberPreKey(kyberPreKeyId: Int): Boolean = false
    override fun markKyberPreKeyUsed(kyberPreKeyId: Int) = Unit
}
