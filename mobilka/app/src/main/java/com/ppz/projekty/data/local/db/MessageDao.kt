package com.ppz.projekty.data.local.db

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface MessageDao {

    @Query("SELECT * FROM messages WHERE ownerId = :ownerId AND chatId = :chatId ORDER BY sentAt")
    fun observeChat(ownerId: String, chatId: String): Flow<List<MessageEntity>>

    @Query("SELECT EXISTS(SELECT 1 FROM messages WHERE id = :id)")
    suspend fun exists(id: String): Boolean

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insert(message: MessageEntity)

    @Query("SELECT * FROM messages WHERE ownerId = :ownerId ORDER BY sentAt")
    fun observeAll(ownerId: String): Flow<List<MessageEntity>>

    @Query("UPDATE messages SET isRead = 1 WHERE ownerId = :ownerId AND chatId = :chatId AND isRead = 0")
    suspend fun markChatRead(ownerId: String, chatId: String)
}