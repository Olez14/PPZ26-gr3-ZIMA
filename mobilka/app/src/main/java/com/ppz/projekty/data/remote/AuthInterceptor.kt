package com.ppz.projekty.data.remote

import okhttp3.Interceptor
import okhttp3.Response

class AuthInterceptor(
    private val tokenProvider: () -> String?,
    private val onUnauthorized: () -> Unit
) : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val request = chain.request()

        if (request.header("Authorization") != null) return chain.proceed(request)

        val token = tokenProvider() ?: return chain.proceed(request)
        val authorized = request.newBuilder()
            .header("Authorization", "Bearer $token")
            .build()

        val response = chain.proceed(authorized)
        if (response.code == 401) onUnauthorized()
        return response
    }
}