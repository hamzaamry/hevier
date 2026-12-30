package expo.modules.bodyreminders

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.RemoteInput

// The two notifications, one of each at most: a new one takes the place of the one before.
object ReminderNotifications {
  private const val CHANNEL = "body_reminders"
  private const val SAVED_CHANNEL = "body_reminders_saved" // no sound: it answers what was just typed
  private const val COLOR = 0xFF008CFF.toInt()

  fun allowed(context: Context): Boolean {
    val manager = NotificationManagerCompat.from(context)
    return manager.areNotificationsEnabled() && manager.getNotificationChannelCompat(CHANNEL)?.importance != NotificationManagerCompat.IMPORTANCE_NONE
  }

  fun cancel(context: Context, kind: String) = NotificationManagerCompat.from(context).cancel(kind, 0)

  fun showing(context: Context, kind: String) = NotificationManagerCompat.from(context).activeNotifications.any { it.tag == kind }

  fun weigh(context: Context, text: String? = null, silent: Boolean = false) {
    val store = ReminderStore(context)
    val unit = store.plan.optString("unit", "kg")
    val input = RemoteInput.Builder(ReminderReceiver.TEXT).setLabel("Weight in $unit").build()
    // Mutable, as Android writes the typed text in it.
    val enter = NotificationCompat.Action.Builder(0, "Enter weight", button(context, ReminderReceiver.REPLY, mutable = true)).addRemoteInput(input).build()
    show(context, Reminders.WEIGH, if (silent) SAVED_CHANNEL else CHANNEL, "Weigh in", text ?: ReminderText.lastTime(store.lastWeight(), unit), "weight", enter)
  }

  fun saved(context: Context, value: String, against: String) =
    show(context, Reminders.WEIGH, SAVED_CHANNEL, "Saved $value", against, "weight", NotificationCompat.Action(0, "Undo", button(context, ReminderReceiver.UNDO)))

  fun measure(context: Context, text: String) =
    show(context, Reminders.MEASURE, CHANNEL, "Tapes and photos", text, "waist", NotificationCompat.Action(0, "Tomorrow instead", button(context, ReminderReceiver.TOMORROW)))

  private fun button(context: Context, action: String, mutable: Boolean = false): PendingIntent {
    val flag = if (!mutable) PendingIntent.FLAG_IMMUTABLE else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
    return PendingIntent.getBroadcast(context, 0, Intent(context, ReminderReceiver::class.java).setAction(action), flag or PendingIntent.FLAG_UPDATE_CURRENT)
  }

  // Not allowed: `allowed` is checked, and Settings → Reminders says so.
  @SuppressLint("MissingPermission")
  private fun show(context: Context, kind: String, channel: String, title: String, text: String, opens: String, action: NotificationCompat.Action) {
    if (!allowed(context)) return
    val manager = NotificationManagerCompat.from(context)
    manager.createNotificationChannelsCompat(
      listOf(
        NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_DEFAULT)
          .setName(context.getString(R.string.reminder_channel_name))
          .setDescription(context.getString(R.string.reminder_channel_description))
          .build(),
        NotificationChannelCompat.Builder(SAVED_CHANNEL, NotificationManagerCompat.IMPORTANCE_LOW)
          .setName(context.getString(R.string.reminder_saved_channel_name))
          .setDescription(context.getString(R.string.reminder_saved_channel_description))
          .build(),
      )
    )
    // `at` makes each tap a new one for the page, even when it is already open.
    val link = Intent(Intent.ACTION_VIEW, Uri.parse("hevier://body?kind=$opens&at=${System.currentTimeMillis()}")).setPackage(context.packageName)
    val open = PendingIntent.getActivity(context, kind.hashCode(), link, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val notification = NotificationCompat.Builder(context, channel)
      .setSmallIcon(R.drawable.ic_body_reminder)
      .setColor(COLOR)
      .setContentTitle(title)
      .setContentText(text)
      .setContentIntent(open)
      .setAutoCancel(true)
      .setCategory(NotificationCompat.CATEGORY_REMINDER)
      .addAction(action)
      .build()
    manager.notify(kind, 0, notification)
  }
}
