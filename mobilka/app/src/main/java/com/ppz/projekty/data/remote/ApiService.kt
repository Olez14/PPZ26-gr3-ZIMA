package com.ppz.projekty.data.remote

import com.ppz.projekty.data.remote.dto.AuthResponse
import com.ppz.projekty.data.remote.dto.KeysCountResponse
import com.ppz.projekty.data.remote.dto.KeysUploadRequest
import com.ppz.projekty.data.remote.dto.LoginRequest
import com.ppz.projekty.data.remote.dto.RegisterRequest
import com.ppz.projekty.data.remote.dto.UserDto
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.POST
import retrofit2.http.PUT

interface ApiService {

    @POST("auth/register")
    suspend fun register(@Body body: RegisterRequest): AuthResponse

    @POST("auth/login")
    suspend fun login(@Body body: LoginRequest): AuthResponse

    @GET("users")
    suspend fun getUsers(): List<UserDto>

    @POST("auth/logout")
    suspend fun logout(@Header("Authorization") auth: String)

    @PUT("keys")
    suspend fun uploadKeys(@Header("Authorization") auth: String, @Body body: KeysUploadRequest)

    @GET("keys/count")
    suspend fun getKeysCount(): KeysCountResponse
}

