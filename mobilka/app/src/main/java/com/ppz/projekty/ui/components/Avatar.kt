package com.ppz.projekty.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ppz.projekty.ui.theme.Emerald400
import com.ppz.projekty.ui.theme.ProjektYTheme
import com.ppz.projekty.ui.theme.Zinc400
import com.ppz.projekty.ui.theme.avatarGradient


@Composable
fun Avatar(
    initials: String,
    isOnline: Boolean,
    modifier: Modifier = Modifier,
    size: Dp = 40.dp,
    statusColor: Color? = null,
    gradient: Brush = avatarGradient(),
    showStatus: Boolean = true
){
    Box(modifier = modifier.size(size)){
        Box(
            modifier = Modifier
                .fillMaxSize()
                .clip(RoundedCornerShape(12.dp))
                .background(gradient),
            contentAlignment = Alignment.Center
        ){
            Text(
                text = initials,
                color = Color.White,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp
            )
        }

        if(showStatus) {
            StatusDot(
                color = statusColor ?: if (isOnline) Emerald400 else Zinc400,
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .offset(x = 3.dp, y = 3.dp)
            )
        }
    }
}

@Composable
private fun StatusDot(
    color: Color,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .size(12.dp)
            .shadow(4.dp, CircleShape, spotColor = if (color == Zinc400) Color.Transparent else color)
            .clip(CircleShape)
            .background(MaterialTheme.colorScheme.background)
            .padding(2.dp)
            .background(color, CircleShape)
    )
}

@Composable
private fun StatusDot(
    isOnline: Boolean,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .size(12.dp)
            .shadow(4.dp, CircleShape, spotColor = if (isOnline) Emerald400 else Color.Transparent)
            .clip(CircleShape)
            .background(MaterialTheme.colorScheme.background)
            .padding(2.dp)
            .background(
                if (isOnline) Emerald400 else Zinc400,
                CircleShape
            )

    )
}

@Preview
@Composable
private fun AvatarPreview() {
    ProjektYTheme {
        Row(
            modifier = Modifier.padding(16.dp),
            horizontalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Avatar(initials = "EM", isOnline = true)
            Avatar(initials = "WM", isOnline = false)
            Avatar(initials = "SZ", isOnline = true, size = 56.dp)
        }
    }
}