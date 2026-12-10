package com.ppz.projekty.data.local.db

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query

@Dao
interface SignalDao {

    @Query("SELECT record FROM signal_sessions WHERE address = :address")
    fun loadSession(address: String): ByteArray?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    fun saveSession(session: SignalSessionEntity)

    @Query("SELECT deviceId FROM signal_sessions WHERE name = :name")
    fun sessionDeviceIds(name: String): List<Int>

    @Query("DELETE FROM signal_sessions WHERE address = :address")
    fun deleteSession(address: String)

    @Query("DELETE FROM signal_sessions WHERE name = :name")
    fun deleteAllSessions(name: String)

    @Query("SELECT identityKey FROM signal_identities WHERE address = :address")
    fun loadIdentity(address: String): ByteArray?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    fun saveIdentity(identity: SignalIdentityEntity)

    @Query("DELETE FROM signal_sessions")
    fun clearSessions()

    @Query("DELETE FROM signal_identities")
    fun clearIdentities()
}

