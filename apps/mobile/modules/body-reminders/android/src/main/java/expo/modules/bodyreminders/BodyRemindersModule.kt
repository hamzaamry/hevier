package expo.modules.bodyreminders

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// What the app can ask of the reminders (modules/body-reminders/index.ts).
class BodyRemindersModule : Module() {
  private val context: Context
    get() = (appContext.reactContext ?: throw Exceptions.ReactContextLost()).applicationContext

  override fun definition() = ModuleDefinition {
    Name("BodyReminders")

    Function("plan") { json: String, fresh: Boolean -> Reminders.plan(context, json, fresh) }
    Function("replies") { ReminderStore(context).replies.toString() }
    Function("clearReplies") { until: Double -> Reminders.clearReplies(context, until.toLong()) }
    Function("later") { ReminderStore(context).later }
    Function("allowed") { ReminderNotifications.allowed(context) }
  }
}
