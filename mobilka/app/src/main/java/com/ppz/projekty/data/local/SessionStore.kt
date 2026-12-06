package com.ppz.projekty.data.local

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.ppz.projekty.data.crypto.DeviceKeys
import com.ppz.projekty.data.crypto.toBase64
import com.ppz.projekty.data.model.User
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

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

    val session: Flow<User?> = context.sessionDataStore.data.map { prefs ->
        val id = prefs[userIdKey]
        val username = prefs[usernameKey]
        if (id == null || username == null || prefs[tokenKey] == null) null
        else User(id = id, name = username.replaceFirstChar { it.uppercase() }, username = username)
    }

    val token: Flow<String?> = context.sessionDataStore.data.map { it[tokenKey] }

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
        }
    }

    suspend fun clearSession() {
        context.sessionDataStore.edit { it.clear() }
    }
}

