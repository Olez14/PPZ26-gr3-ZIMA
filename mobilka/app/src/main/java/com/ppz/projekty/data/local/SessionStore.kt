package com.ppz.projekty.data.local

import android.content.Context
import android.util.Base64
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.ppz.projekty.data.crypto.DeviceKeys
import com.ppz.projekty.data.crypto.SignalKeyGenerator
import com.ppz.projekty.data.crypto.fromBase64
import com.ppz.projekty.data.crypto.toBase64
import com.ppz.projekty.data.crypto.toFingerprint
import com.ppz.projekty.data.model.DeviceInfo
import com.ppz.projekty.data.model.User
import com.ppz.projekty.data.model.capitalized
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import org.signal.libsignal.protocol.IdentityKeyPair
import org.signal.libsignal.protocol.state.PreKeyRecord
import org.signal.libsignal.protocol.state.SignedPreKeyRecord

private val Context.sessionDataStore by preferencesDataStore(name = "session")

class SessionStore(private val context: Context) {

    private val userIdKey = stringPreferencesKey("user_id")
    private val usernameKey = stringPreferencesKey("username")
    private val tokenKey = stringPreferencesKey("token")
    private val deviceIdKey = intPreferencesKey("device_id")
    private val identityKeyPairKey = stringPreferencesKey("identity_key_pair")
    private val registrationIdKey = intPreferencesKey("registration_id")
    private val signedPreKeyKey = stringPreferencesKey("signed_prekey")
    private val oneTimePreKeysKey = stringSetPreferencesKey("one_time_prekeys")
    private val nextPreKeyIdKey = intPreferencesKey("next_prekey_id")

    val session: Flow<User?> = context.sessionDataStore.data.map { prefs ->
        val id = prefs[userIdKey]
        val username = prefs[usernameKey]
        if (id == null || username == null || prefs[tokenKey] == null) null
        else User(id = id, name = username.capitalized(), username = username)
    }

    val token: Flow<String?> = context.sessionDataStore.data.map { it[tokenKey] }

    val nextPreKeyId: Flow<Int> = context.sessionDataStore.data.map { it[nextPreKeyIdKey] ?: (SignalKeyGenerator.ONE_TIME_BATCH + 1) }

    val deviceInfo: Flow<DeviceInfo?> = context.sessionDataStore.data.map { prefs ->
        val deviceId = prefs[deviceIdKey]
        val registrationId = prefs[registrationIdKey]
        val identity = prefs[identityKeyPairKey]
        if (deviceId == null || registrationId == null || identity == null) null
        else DeviceInfo(
            deviceId = deviceId,
            registrationId = registrationId,
            fingerprint = IdentityKeyPair(Base64.decode(identity, Base64.NO_WRAP))
                .publicKey.serialize().toFingerprint()
        )
    }

    suspend fun addOneTimePreKeys(records: List<PreKeyRecord>) {
        context.sessionDataStore.edit { prefs ->
            val current = prefs[oneTimePreKeysKey] ?: emptySet()
            prefs[oneTimePreKeysKey] = current + records.map { it.serialize().toBase64() }
            prefs[nextPreKeyIdKey] = records.maxOf { it.id } + 1
        }
    }

    suspend fun saveSession(userId: String, username: String, deviceId: Int, token: String, keys: DeviceKeys) {
        context.sessionDataStore.edit { prefs ->
            prefs[userIdKey] = userId
            prefs[usernameKey] = username
            prefs[deviceIdKey] = deviceId
            prefs[tokenKey] = token
            prefs[identityKeyPairKey] = keys.identityKeyPair.serialize().toBase64()
            prefs[registrationIdKey] = keys.registrationId
            prefs[signedPreKeyKey] = keys.signedPreKey.serialize().toBase64()
            prefs[oneTimePreKeysKey] = keys.oneTimePreKeys.map { it.serialize().toBase64()}.toSet()
            prefs[nextPreKeyIdKey] = keys.oneTimePreKeys.maxOf { it.id } + 1
        }
    }

    private suspend fun prefs() = context.sessionDataStore.data.first()

    suspend fun identityKeyPair(): IdentityKeyPair? =
        prefs()[identityKeyPairKey]?.let { IdentityKeyPair(it.fromBase64()) }

    suspend fun registrationId(): Int? = prefs()[registrationIdKey]

    suspend fun signedPreKey(): SignedPreKeyRecord? =
        prefs()[signedPreKeyKey]?.let { SignedPreKeyRecord(it.fromBase64()) }

    suspend fun oneTimePreKey(id: Int): PreKeyRecord? =
        prefs()[oneTimePreKeysKey].orEmpty()
            .map { PreKeyRecord(it.fromBase64()) }
            .firstOrNull { it.id == id }

    suspend fun removeOneTimePreKey(id: Int) {
        context.sessionDataStore.edit { prefs ->
            prefs[oneTimePreKeysKey] = prefs[oneTimePreKeysKey].orEmpty()
                .filterNot { PreKeyRecord(it.fromBase64()).id == id }
                .toSet()
        }
    }
    suspend fun clearSession() {
        context.sessionDataStore.edit { it.clear() }
    }
}

