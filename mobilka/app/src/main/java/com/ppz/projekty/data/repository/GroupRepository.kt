package com.ppz.projekty.data.repository

import com.ppz.projekty.data.model.Group
import com.ppz.projekty.data.model.User
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import java.util.UUID

interface GroupRepository {
    fun observeGroups(): Flow<List<Group>>
    fun observeGroup(groupId: String): Flow<Group?>
    suspend fun createGroup(name: String, memberIds: Set<String>): Result<Group>
}

// Tymczasowo w pamięci - do podmiany na ApiGroupRepository, gdy backend doda grupy
class LocalGroupRepository(
    private val session: Flow<User?>
) : GroupRepository {

    private val groups = MutableStateFlow<List<Group>>(emptyList())

    override fun observeGroups(): Flow<List<Group>> = groups

    override fun observeGroup(groupId: String): Flow<Group?> =
        groups.map { all -> all.firstOrNull { it.id == groupId } }

    override suspend fun createGroup(name: String, memberIds: Set<String>): Result<Group> {
        val me = session.first() ?: return Result.failure(Exception("Brak sesji"))
        val group = Group(
            id = UUID.randomUUID().toString(),
            name = name.trim(),
            memberIds = listOf(me.id) + memberIds,
            ownerId = me.id
        )
        groups.update { it + group }
        return Result.success(group)
    }
}