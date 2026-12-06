package com.ppz.projekty.ui.screens.main

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.ppz.projekty.data.AppContainer
import com.ppz.projekty.ui.components.FlameBackground
import com.ppz.projekty.ui.screens.chatlist.ChatListScreen
import com.ppz.projekty.ui.screens.chatlist.ChatListViewModel
import com.ppz.projekty.ui.screens.groups.GroupsScreen
import com.ppz.projekty.ui.screens.groups.GroupsViewModel
import com.ppz.projekty.ui.screens.profile.ProfileScreen
import com.ppz.projekty.ui.screens.profile.ProfileViewModel
import com.ppz.projekty.ui.theme.ProjektYTheme

@Composable
fun MainScreen(
    onChatClick: (String) -> Unit,
    onGroupClick: (String) -> Unit,
    onCreateGroupClick: () -> Unit,
    onLogoutClick: () -> Unit
){
    var selectedTab by rememberSaveable { mutableStateOf(MainTab.Chats) }

    BackHandler(enabled = selectedTab != MainTab.Chats) {
        selectedTab = MainTab.Chats
    }

    FlameBackground {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .imePadding()
                .padding(horizontal = 16.dp)
                .padding(top = 8.dp, bottom = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(modifier = Modifier.weight(1f)) {
                when (selectedTab) {
                    MainTab.Chats -> {
                        val chatListViewModel: ChatListViewModel = viewModel {
                            ChatListViewModel(AppContainer.chatRepository)
                        }
                        val chatListState by chatListViewModel.uiState.collectAsStateWithLifecycle()

                        ChatListScreen(
                            uiState = chatListState,
                            onQueryChange = chatListViewModel::onQueryChange,
                            onRetry = chatListViewModel::refresh,
                            onChatClick = onChatClick,
                            onLogoutClick = onLogoutClick,
                            onSettingsClick = { selectedTab = MainTab.Profile },
                        )
                    }

                    MainTab.Groups -> {
                        val groupsViewModel: GroupsViewModel = viewModel {
                            GroupsViewModel(AppContainer.groupRepository)
                        }
                        val groupsState by groupsViewModel.uiState.collectAsStateWithLifecycle()

                        GroupsScreen(
                            uiState = groupsState,
                            onGroupClick = onGroupClick,
                            onCreateClick = onCreateGroupClick
                        )
                    }
                    MainTab.Profile -> {
                        val profileViewModel: ProfileViewModel = viewModel {
                            ProfileViewModel(
                                authRepository = AppContainer.authRepository,
                                chatRepository = AppContainer.chatRepository,
                                settingsRepository = AppContainer.settingsRepository
                            )
                        }
                        val profileState by profileViewModel.uiState.collectAsStateWithLifecycle()

                        ProfileScreen(
                            uiState = profileState,
                            onPresenceChange = profileViewModel::onPresenceChange,
                            onDisplayNameSave = profileViewModel::onDisplayNameSave,
                            onAvatarColorChange = profileViewModel::onAvatarColorChange,
                            onRefreshCount = profileViewModel::refreshCount,
                            onLogoutClick = onLogoutClick
                        )
                    }
                }
            }
            GlassBottomBar(
                selected = selectedTab,
                onSelect = { selectedTab = it }
            )
        }
    }
}

@Preview
@Composable
private fun MainScreenPreview(){
    ProjektYTheme {
        MainScreen(
            onChatClick = { },
            onGroupClick = { },
            onCreateGroupClick = { },
            onLogoutClick = { }
        )
    }
}