package com.ppz.projekty.data

import android.content.Context
import androidx.room.Room
import com.ppz.projekty.BuildConfig
import com.ppz.projekty.data.crypto.PlaintextCipher
import com.ppz.projekty.data.crypto.SignalCipher
import com.ppz.projekty.data.crypto.SignalStore
import com.ppz.projekty.data.local.SessionStore
import com.ppz.projekty.data.local.SettingsStore
import com.ppz.projekty.data.local.db.AppDatabase
import com.ppz.projekty.data.remote.ApiService
import com.ppz.projekty.data.remote.AuthInterceptor
import com.ppz.projekty.data.remote.MessageSocket
import com.ppz.projekty.data.repository.ApiAuthRepository
import com.ppz.projekty.data.repository.ApiChatRepository
import com.ppz.projekty.data.repository.AuthRepository
import com.ppz.projekty.data.repository.ChatRepository
import com.ppz.projekty.data.repository.GroupRepository
import com.ppz.projekty.data.repository.LocalGroupRepository
import com.ppz.projekty.data.repository.LocalSettingsRepository
import com.ppz.projekty.data.repository.SettingsRepository
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory

object AppContainer {

    private val json = Json { ignoreUnknownKeys = true }

    private val okHttpClient = OkHttpClient.Builder()
        .addInterceptor(
            AuthInterceptor(
                tokenProvider = { runBlocking { sessionStore.token.first() } },
                onUnauthorized = { runBlocking { sessionStore.clearSession() } }
            )
        )
        .addInterceptor(
            HttpLoggingInterceptor().apply {
                level = if (BuildConfig.DEBUG) HttpLoggingInterceptor.Level.BODY
                else HttpLoggingInterceptor.Level.NONE
                redactHeader("Authorization")
            }
        )
        .build()

    val apiService: ApiService by lazy {
        Retrofit.Builder()
            .baseUrl(BuildConfig.API_BASE_URL)
            .client(okHttpClient)
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
            .create(ApiService::class.java)
    }

    private lateinit var appContext: Context

    fun init(context: Context) {
        appContext = context.applicationContext
    }

    private val sessionStore by lazy { SessionStore(appContext) }

    private val database by lazy {
        Room.databaseBuilder(appContext, AppDatabase::class.java, "projekt-y.db").fallbackToDestructiveMigration(dropAllTables = true).build()
    }

    private val signalStore by lazy { SignalStore(sessionStore, database.signalDao()) }

    private val messageSocket by lazy {
        MessageSocket(
            client = okHttpClient,
            json = json,
            url = BuildConfig.API_BASE_URL + "ws",
            tokenProvider = { sessionStore.token.first() }
        )
    }

    val authRepository: AuthRepository by lazy {
        ApiAuthRepository(
            api = apiService,
            sessionStore = sessionStore,
            signalStore = signalStore,
            json = json
        )
    }

    val chatRepository: ChatRepository by lazy {
        ApiChatRepository(
            api = apiService,
            session = authRepository.session,
            settings = settingsRepository.settings,
            cipher = SignalCipher(signalStore),
            socket = messageSocket,
            messageDao = database.messageDao()
        )
    }

    val settingsRepository: SettingsRepository by lazy {
        LocalSettingsRepository(
            SettingsStore(appContext, userId = authRepository.session.map { it?.id })
        )
    }

    val groupRepository: GroupRepository by lazy {
        LocalGroupRepository(session = authRepository.session)
    }
}