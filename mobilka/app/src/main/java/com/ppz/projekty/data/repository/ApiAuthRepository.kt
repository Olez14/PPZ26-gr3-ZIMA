package com.ppz.projekty.data.repository

import com.ppz.projekty.data.crypto.DeviceKeys
import com.ppz.projekty.data.crypto.SignalKeyGenerator
import com.ppz.projekty.data.crypto.toBase64
import com.ppz.projekty.data.local.SessionStore
import com.ppz.projekty.data.model.DeviceInfo
import com.ppz.projekty.data.model.User
import com.ppz.projekty.data.remote.ApiService
import com.ppz.projekty.data.remote.dto.AuthResponse
import com.ppz.projekty.data.remote.dto.ErrorResponse
import com.ppz.projekty.data.remote.dto.KeysUploadRequest
import com.ppz.projekty.data.remote.dto.LoginRequest
import com.ppz.projekty.data.remote.dto.OneTimePreKeyDto
import com.ppz.projekty.data.remote.dto.RegisterRequest
import com.ppz.projekty.data.remote.dto.SignedPreKeyDto
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import org.signal.libsignal.protocol.state.PreKeyRecord
import retrofit2.HttpException
import java.io.IOException

class ApiAuthRepository(
    private val api: ApiService,
    private val sessionStore: SessionStore,
    private val json: Json
) : AuthRepository {

    override val session: Flow<User?> = sessionStore.session
    override val deviceInfo: Flow<DeviceInfo?> = sessionStore.deviceInfo

    override suspend fun login(username: String, password: String): Result<User> = authCall {
        val keys = generateKeys()
        val response = api.login(LoginRequest(username, password, keys.registrationId, keys.identityKeyBase64))
        finishAuth(response, keys)
    }

    override suspend fun register(username: String, password: String): Result<User> = authCall {
        val keys = generateKeys()
        val response = api.register(RegisterRequest(username, password, keys.registrationId, keys.identityKeyBase64))
        finishAuth(response, keys)
    }

    override suspend fun logout() {
        val token = sessionStore.token.first()
        if (token != null) {
            runCatching { api.logout("Bearer $token") }
        }
        sessionStore.clearSession()
    }

    override suspend fun refillPreKeysIfNeeded() {
        runCatching {
            val token = sessionStore.token.first() ?: return
            if (api.getKeysCount().count >= MIN_PREKEYS) return

            val startId = sessionStore.nextPreKeyId.first()
            val newKeys = withContext(Dispatchers.Default) {
                SignalKeyGenerator.generateOneTimePreKeys(startId, SignalKeyGenerator.ONE_TIME_BATCH)
            }
            sessionStore.addOneTimePreKeys(newKeys)
            api.uploadKeys("Bearer $token", KeysUploadRequest(oneTimePreKeys = newKeys.map { it.toDto() }))
        }
    }

    override suspend fun preKeyCount(): Result<Int> = runCatching { api.getKeysCount().count }

    private suspend fun authCall(block: suspend () -> User): Result<User> =
        try {
            Result.success(block())
        } catch (e: HttpException) {
            Result.failure(Exception(e.serverMessage()))
        } catch (e: IOException) {
            Result.failure(Exception("Brak połączenia z serwerem"))
        }

    private fun HttpException.serverMessage(): String {
        if (code() == 429) return "Za dużo prób. Odczekaj minutę."
        val body = response()?.errorBody()?.string() ?: return "Błąd serwera (${code()})"
        return runCatching { json.decodeFromString<ErrorResponse>(body).message }
            .getOrElse { "Błąd serwera (${code()})" }
    }

    private fun AuthResponse.toUser() = User(
        id = userId,
        name = username.replaceFirstChar { it.uppercase() },
        username = username
    )

    private suspend fun generateKeys(): DeviceKeys =
        withContext(Dispatchers.Default) { SignalKeyGenerator.generate() }

    private suspend fun finishAuth(response: AuthResponse, keys: DeviceKeys): User {
        val bearer = "Bearer ${response.token}"
        try {
            api.uploadKeys(bearer, keys.toUploadRequest())
        } catch (e: Exception) {
            runCatching { api.logout(bearer) }
            throw e
        }
        sessionStore.saveSession(response.userId, response.username, response.deviceId, response.token, keys)
        return response.toUser()
    }
    private fun PreKeyRecord.toDto() =
        OneTimePreKeyDto(id, keyPair.publicKey.serialize().toBase64())

    private fun DeviceKeys.toUploadRequest() = KeysUploadRequest(
        signedPreKey = SignedPreKeyDto(
            keyId = signedPreKey.id,
            publicKey = signedPreKey.keyPair.publicKey.serialize().toBase64(),
            signature = signedPreKey.signature.toBase64()
        ),
        oneTimePreKeys = oneTimePreKeys.map { it.toDto() }
    )

    private companion object {
        const val MIN_PREKEYS = 20
    }
}

