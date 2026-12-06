package com.ppz.projekty.data.repository

import com.ppz.projekty.data.local.SettingsStore
import com.ppz.projekty.data.model.AppSettings
import kotlinx.coroutines.flow.Flow

interface SettingsRepository {
    val settings: Flow<AppSettings>
    suspend fun update(transform: (AppSettings) -> AppSettings)
}

class LocalSettingsRepository(
    private val store: SettingsStore
) : SettingsRepository {

    override val settings: Flow<AppSettings> = store.settings

    override suspend fun update(transform: (AppSettings) -> AppSettings) =
        store.update(transform)
}

