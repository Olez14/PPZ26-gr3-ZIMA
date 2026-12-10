package com.ppz.projekty.data.local.db

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "signal_sessions")
class SignalSessionEntity(
    @PrimaryKey val address: String,
    val name: String,
    val deviceId: Int,
    val record: ByteArray
)

@Entity(tableName = "signal_identities")
class SignalIdentityEntity(
    @PrimaryKey val address: String,
    val identityKey: ByteArray
)

