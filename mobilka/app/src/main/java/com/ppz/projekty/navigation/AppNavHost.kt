package com.ppz.projekty.navigation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.ppz.projekty.data.AppContainer
import com.ppz.projekty.ui.components.FlameBackground
import com.ppz.projekty.ui.screens.chat.ChatScreen
import com.ppz.projekty.ui.screens.chat.ChatViewModel
import com.ppz.projekty.ui.screens.groups.NewGroupScreen
import com.ppz.projekty.ui.screens.groups.NewGroupViewModel
import com.ppz.projekty.ui.screens.login.LoginScreen
import com.ppz.projekty.ui.screens.login.LoginViewModel
import com.ppz.projekty.ui.screens.main.MainScreen

@Composable
fun AppNavHost(){
    val appViewModel: AppViewModel = viewModel {
        AppViewModel(AppContainer.authRepository, AppContainer.chatRepository)
    }
    val sessionState by appViewModel.sessionState.collectAsStateWithLifecycle()

    if (sessionState is SessionState.Loading) {
        FlameBackground { }
        return
    }

    val navController = rememberNavController()
    val startDestination: Any = remember {
        if (sessionState is SessionState.LoggedIn) Main else Login
    }
    LaunchedEffect(sessionState) {
        val onLogin = navController.currentDestination?.hasRoute<Login>() == true
        if (sessionState is SessionState.LoggedOut && !onLogin) {
            navController.navigate(Login) {
                popUpTo(navController.graph.id) { inclusive = true }
            }
        }
    }


    NavHost(navController = navController, startDestination = startDestination) {
        composable<Login>{
            val viewModel: LoginViewModel = viewModel {LoginViewModel(AppContainer.authRepository)}
            val uiState by viewModel.uiState.collectAsStateWithLifecycle()

            LaunchedEffect(uiState.isLoggedIn) {
                if (uiState.isLoggedIn) {
                    navController.navigate(Main) {
                        popUpTo<Login> { inclusive = true }
                    }
                }
            }

            LoginScreen(
                uiState = uiState,
                onPasswordChange = viewModel::onPasswordChange,
                onConfirmPasswordChange = viewModel::onConfirmPasswordChange,
                onUsernameChange = viewModel::onUsernameChange,
                onModeChange = viewModel::onModeChange,
                onSubmit = viewModel::submit
            )
        }

        composable<Main>{
            MainScreen(
                onChatClick = { chatId -> navController.navigate(Chat(chatId))},
                onGroupClick = { },
                onCreateGroupClick = { navController.navigate(NewGroup) },
                onLogoutClick = { appViewModel.logout() }
            )
        }
        composable<Chat>{
            val viewModel: ChatViewModel = viewModel {
                ChatViewModel(
                    savedStateHandle = createSavedStateHandle(),
                    repository = AppContainer.chatRepository
                )
            }
            val uiState by viewModel.uiState.collectAsStateWithLifecycle()

            ChatScreen(
                uiState = uiState,
                onSendMessage = viewModel::sendMessage,
                onBackClick = { navController.popBackStack() }
            )
        }
        composable<NewGroup>{
            val viewModel: NewGroupViewModel = viewModel {
                NewGroupViewModel(
                    groupRepository = AppContainer.groupRepository,
                    chatRepository = AppContainer.chatRepository
                )
            }
            val uiState by viewModel.uiState.collectAsStateWithLifecycle()

            LaunchedEffect(uiState.createdGroupId) {
                if (uiState.createdGroupId != null) navController.popBackStack()
            }

            NewGroupScreen(
                uiState = uiState,
                onNameChange = viewModel::onNameChange,
                onToggleMember = viewModel::onToggleMember,
                onCreate = viewModel::create,
                onBackClick = { navController.popBackStack() }
            )
        }
    }
}