package expo.modules.bodyreminders

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

// One alarm at a time, for the next reminder of the plan the app handed over.
object Reminders {
  const val WEIGH = "weigh"
  const val MEASURE = "measure"

  private class Item(val kind: String, val at: String, val text: String) {
    val day = at.substringBefore('T')
    val millis = ReminderText.millis(at)
  }

  @Synchronized
  fun plan(context: Context, json: String, fresh: Boolean) {
    val store = ReminderStore(context)
    val unit = store.plan.optString("unit")
    store.plan = JSONObject(json)
    if (fresh) store.shownAt = System.currentTimeMillis()
    val planned = planned(store)
    // The app leaves it out once the measures are done, or its day is over.
    if (planned.none { it.kind == MEASURE && it.at == store.later }) store.later = null
    // Logged in the app or turned off: today's reminder has nothing left to ask.
    val today = ReminderText.dayKey(System.currentTimeMillis())
    val kinds = planned.filter { it.day == today }.map { it.kind }
    when {
      store.replies.length() > 0 -> {} // it says "Saved"
      WEIGH !in kinds -> ReminderNotifications.cancel(context, WEIGH)
      // It has to name the unit a typed weight is read in.
      unit != store.plan.optString("unit") && ReminderNotifications.showing(context, WEIGH) -> ReminderNotifications.weigh(context, silent = true)
    }
    if (MEASURE !in kinds) ReminderNotifications.cancel(context, MEASURE)
    showDue(context)
  }

  // Shows what is due today and not shown yet, then sets the alarm of the next one.
  @Synchronized
  fun showDue(context: Context) {
    val store = ReminderStore(context)
    val now = System.currentTimeMillis()
    val today = ReminderText.dayKey(now)
    // The clock was a day or more ahead: what it showed then doesn't count.
    if (ReminderText.dayKey(store.shownAt) > today) store.shownAt = now
    val all = items(store)
    val due = all.filter { it.day == today && it.millis in (store.shownAt + 1)..now }
    if (due.any { it.kind == WEIGH } && store.lastWeight()?.optString("day") != today) ReminderNotifications.weigh(context)
    due.find { it.kind == MEASURE }?.let { ReminderNotifications.measure(context, it.text) }
    if (due.isNotEmpty()) store.shownAt = now

    val next = all.map { it.millis }.filter { it > now }.minOrNull()
    val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val alarm = PendingIntent.getBroadcast(context, 0, Intent(context, ReminderReceiver::class.java).setAction(ReminderReceiver.DUE), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    // Without the exact kind Android can be an hour late.
    val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
    when {
      next == null -> alarms.cancel(alarm)
      exact -> alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, alarm)
      else -> alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, alarm)
    }
  }

  @Synchronized
  fun reply(context: Context, text: String) {
    val store = ReminderStore(context)
    val plan = store.plan
    val unit = plan.optString("unit", "kg")
    val value = ReminderText.parse(text, unit, plan.optDouble("min", 20.0), plan.optDouble("max", 400.0))
    if (value == null) {
      ReminderNotifications.weigh(context, "Enter ${ReminderText.number(plan.optDouble("min", 20.0))} to ${ReminderText.number(plan.optDouble("max", 400.0))} $unit", silent = true)
      return
    }
    val before = store.lastWeight()
    store.replies = store.replies.put(JSONObject().put("value", value).put("unit", unit).put("at", System.currentTimeMillis()))
    ReminderNotifications.saved(context, "${ReminderText.number(value)} $unit", ReminderText.against(before, value, unit))
  }

  @Synchronized
  fun undo(context: Context) {
    val store = ReminderStore(context)
    val replies = store.replies
    if (replies.length() > 0) store.replies = replies.apply { remove(length() - 1) }
    ReminderNotifications.weigh(context, silent = true)
  }

  @Synchronized
  fun tomorrow(context: Context) {
    ReminderNotifications.cancel(context, MEASURE)
    val store = ReminderStore(context)
    val usual = planned(store).find { it.kind == MEASURE } ?: return
    val tomorrow = Calendar.getInstance().apply { add(Calendar.DAY_OF_MONTH, 1) }.timeInMillis
    store.later = "${ReminderText.dayKey(tomorrow)}T${usual.at.substringAfter('T')}"
    showDue(context)
  }

  // False when the one typed at `until` was undone.
  @Synchronized
  fun clearReplies(context: Context, until: Long): Boolean {
    val store = ReminderStore(context)
    val all = store.replies.let { replies -> (0 until replies.length()).map { replies.getJSONObject(it) } }
    val rest = all.filter { it.getLong("at") > until }
    store.replies = JSONArray(rest)
    val held = all.any { it.getLong("at") == until }
    if (held && rest.isEmpty()) ReminderNotifications.cancel(context, WEIGH)
    return held
  }

  private fun planned(store: ReminderStore): List<Item> {
    val items = store.plan.getJSONArray("items")
    return (0 until items.length()).map { items.getJSONObject(it) }.map { Item(it.getString("kind"), it.getString("at"), it.optString("text")) }
  }

  // With "Tomorrow instead", which the plan has only once the app was opened.
  private fun items(store: ReminderStore): List<Item> {
    val planned = planned(store)
    val later = store.later ?: return planned
    val text = planned.find { it.kind == MEASURE }?.text ?: return planned
    return if (planned.any { it.kind == MEASURE && it.at == later }) planned else planned + Item(MEASURE, later, text)
  }
}
