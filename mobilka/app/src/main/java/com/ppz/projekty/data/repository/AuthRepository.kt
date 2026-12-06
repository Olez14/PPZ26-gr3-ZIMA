package com.ppz.projekty.data.repository

import com.ppz.projekty.data.model.DeviceInfo
import com.ppz.projekty.data.model.User
import kotlinx.coroutines.flow.Flow

interface AuthRepository {
    val session: Flow<User?>
    suspend fun login(username: String, password: String): Result<User>
    suspend fun register(username: String, password: String): Result<User>
    suspend fun logout()
    suspend fun refillPreKeysIfNeeded()
    val deviceInfo: Flow<DeviceInfo?>
    suspend fun preKeyCount(): Result<Int>
}
