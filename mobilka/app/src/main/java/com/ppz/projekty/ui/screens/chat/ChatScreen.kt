package com.ppz.projekty.ui.screens.chat

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.animateScrollBy
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ppz.projekty.R
import com.ppz.projekty.data.model.Contact
import com.ppz.projekty.data.model.Message
import com.ppz.projekty.ui.components.Avatar
import com.ppz.projekty.ui.components.FlameBackground
import com.ppz.projekty.ui.components.GlassCard
import com.ppz.projekty.ui.theme.ProjektYTheme
import com.ppz.projekty.ui.theme.glassTextFieldColors
import com.ppz.projekty.ui.theme.primaryGradient

@Composable
fun ChatScreen(
    uiState: ChatUiState,
    onSendMessage: (String) -> Unit,
    onBackClick: () -> Unit
) {
    var draft by rememberSaveable { mutableStateOf("") }
    val listState = rememberLazyListState()
    val lastMessageId = uiState.messages.lastOrNull()?.id

    LaunchedEffect(lastMessageId) {
        if (lastMessageId != null) listState.animateScrollToItem(0)
    }

    val contact = uiState.contact ?: return

    FlameBackground {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .imePadding()
                .padding(horizontal = 16.dp)
                .padding(vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            ChatTopBar(contact = contact, onBackClick = onBackClick)

            LazyColumn(
                state = listState,
                modifier = Modifier.weight(1f),
                reverseLayout = true,
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                items(uiState.messages.asReversed(), key = { it.id }) { message ->
                    MessageBubble(message = message, isMine = message.senderId == uiState.currentUserId)
                }
            }

            MessageInput(
                value = draft,
                onValueChange = { draft = it },
                onSend ={
                    onSendMessage(draft)
                    draft = ""
                }
            )
        }
    }
}

@Composable
private fun ChatTopBar(
    contact: Contact,
    onBackClick: () -> Unit
){
    GlassCard(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp)
    ) {
        Row(
            modifier = Modifier.padding(start = 4.dp, top = 8.dp, bottom = 8.dp, end = 16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ){
            IconButton(onClick = onBackClick){
                Icon(
                    painter = painterResource(R.drawable.outline_arrow_back_24),
                    contentDescription = "Wróć",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            Avatar(initials = contact.initials, isOnline = contact.isOnline)

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = contact.name,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = if (contact.isOnline) "Online" else "Offline",
                    style = MaterialTheme.typography.bodySmall,
                    color = if (contact.isOnline) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
private fun MessageBubble(
    message: Message,
    isMine: Boolean
){
    val shape = if (isMine){
        RoundedCornerShape(18.dp, 18.dp, 4.dp, 18.dp)
    } else {
        RoundedCornerShape(18.dp, 18.dp, 18.dp, 4.dp)
    }

    val textColor = if (isMine) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface

    val bubbleBackground = if (isMine) {
        Modifier.background(primaryGradient(), shape)
    } else {
        Modifier.background(MaterialTheme.colorScheme.onSurface.copy(alpha = 0.06f), shape)
            .border(1.dp, MaterialTheme.colorScheme.outline, shape)
    }

    Box(
        modifier = Modifier.fillMaxWidth(),
        contentAlignment = if (isMine) Alignment.CenterEnd else Alignment.CenterStart
    ){
        Column(
            modifier = Modifier
                .widthIn(max = 280.dp)
                .then(bubbleBackground)
                .padding(horizontal = 12.dp, vertical = 8.dp)
        ) {
            Text(
                text = message.text,
                style = MaterialTheme.typography.bodyMedium,
                color = textColor
            )
            Text(
                text = message.time,
                fontSize = 10.sp,
                color = textColor.copy(alpha = 0.7f),
                modifier = Modifier.align(Alignment.End)
            )
        }
    }
}

@Composable
private fun MessageInput(
    value: String,
    onValueChange: (String) -> Unit,
    onSend: () -> Unit
){
    val canSend = value.isNotBlank()

    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.Bottom,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ){
        OutlinedTextField(
            value = value,
            onValueChange = onValueChange,
            modifier = Modifier.weight(1f),
            placeholder = { Text("Napisz wiadomość") },
            maxLines = 4,
            shape = RoundedCornerShape(24.dp),
            colors = glassTextFieldColors()
        )

        Box(
            modifier = Modifier
                .padding(bottom = 4.dp)
                .size(48.dp)
                .alpha(if (canSend) 1f else 0.4f)
                .clip(CircleShape)
                .background(primaryGradient())
                .clickable(enabled = canSend, onClick = onSend),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                painter = painterResource(R.drawable.outline_send_24),
                contentDescription = "Wyślij",
                tint = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier.size(20.dp)
            )
        }
    }
}

@Preview
@Composable
private fun MessageInputPreview() {
    ProjektYTheme {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            MessageInput(value = "", onValueChange = { }, onSend = { })
            MessageInput(value = "Hej!", onValueChange = { }, onSend = { })
            MessageInput(
                value = "Bardzo długa wiadomość, która powinna zawinąć się w kilka linii, żeby sprawdzić, czy przycisk zostaje na dole",
                onValueChange = { },
                onSend = { }
            )
        }
    }
}