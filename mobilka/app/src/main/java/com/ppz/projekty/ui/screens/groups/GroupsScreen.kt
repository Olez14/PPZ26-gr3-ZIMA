package com.ppz.projekty.ui.screens.groups

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.ppz.projekty.R
import com.ppz.projekty.data.model.Group
import com.ppz.projekty.ui.components.Avatar
import com.ppz.projekty.ui.components.FlameBackground
import com.ppz.projekty.ui.components.GlassCard
import com.ppz.projekty.ui.components.SectionLabel
import com.ppz.projekty.ui.theme.ProjektYTheme

@Composable
fun GroupsScreen(
    uiState: GroupsUiState,
    onGroupClick: (groupId: String) -> Unit,
    onCreateClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier.fillMaxSize(),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 4.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            SectionLabel("GRUPY", Modifier.padding(start = 4.dp).weight(1f))
            TextButton(onClick = onCreateClick) {
                Icon(
                    painter = painterResource(R.drawable.outline_group_24),
                    contentDescription = null,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text("Nowa grupa")
            }
        }

        if (uiState.groups.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                contentAlignment = Alignment.Center
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = "Nie masz jeszcze żadnej grupy",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = "Utwórz grupę i zaproś znajomych",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                contentPadding = PaddingValues(bottom = 16.dp)
            ) {
                items(uiState.groups, key = { it.id }) { group ->
                    GroupRow(group = group, onClick = { onGroupClick(group.id) })
                }
            }
        }
    }
}

@Composable
private fun GroupRow(
    group: Group,
    onClick: () -> Unit
) {
    GlassCard(
        modifier = Modifier.fillMaxWidth(),
        onClick = onClick
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Avatar(initials = group.initials, isOnline = false, showStatus = false)

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = group.name,
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = "${group.memberIds.size} członków",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Preview
@Composable
private fun GroupsScreenPreview() {
    ProjektYTheme {
        FlameBackground {
            GroupsScreen(
                uiState = GroupsUiState(
                    groups = listOf(
                        Group("1", "Projekt PPZ", listOf("0", "2", "3", "4"), "0"),
                        Group("2", "Sobota wieczór", listOf("0", "5"), "0")
                    )
                ),
                onGroupClick = {},
                onCreateClick = {},
                modifier = Modifier.padding(16.dp)
            )
        }
    }
}