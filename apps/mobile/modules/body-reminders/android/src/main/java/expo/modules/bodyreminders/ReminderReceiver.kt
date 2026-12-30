package expo.modules.bodyreminders

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.RemoteInput

// The alarm, a restart, an update of the app, another clock or time zone, and the buttons of the notifications.
class ReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      REPLY -> Reminders.reply(context, RemoteInput.getResultsFromIntent(intent)?.getCharSequence(TEXT)?.toString() ?: "")
      UNDO -> Reminders.undo(context)
      TOMORROW -> Reminders.tomorrow(context)
      else -> Reminders.showDue(context)
    }
  }

  companion object {
    const val DUE = "expo.modules.bodyreminders.DUE"
    const val REPLY = "expo.modules.bodyreminders.REPLY"
    const val UNDO = "expo.modules.bodyreminders.UNDO"
    const val TOMORROW = "expo.modules.bodyreminders.TOMORROW"
    const val TEXT = "text"
  }
}
