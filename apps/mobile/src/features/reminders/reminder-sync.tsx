import * as Notifications from 'expo-notifications';
import { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';

import { useCurrentUser } from '@/features/auth/use-session';
import { useEvents } from '@/features/calendar/events-context';
import { timeLabel } from '@/features/calendar/dates';
import { useChat } from '@/features/chat/chat-context';
import { usePreferences } from '@/lib/preferences';

/** The phone allows about 64 pending notifications, so only the soonest are scheduled. */
const MAX_SCHEDULED = 50;
const CHANNEL = 'reminders';

// While the app is open a reminder still shows as a banner, instead of being swallowed.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

type Reminder = { id: string; title: string; body: string; at: number };

/**
 * Keeps this phone's own reminders in step with the band's events and chat reminders. Nothing leaves the
 * phone: they are scheduled locally, so they work offline. Push to other members' phones needs a real build.
 * Renders nothing.
 */
export function ReminderSync() {
  const { events } = useEvents();
  const { messages } = useChat();
  const me = useCurrentUser();
  const { eventReminders, chatReminders } = usePreferences().preferences;

  const reminders = useMemo(() => {
    const now = Date.now();
    const list: Reminder[] = [];
    for (const event of events) {
      if (!eventReminders || event.reminderMinutes === null) continue;
      const start = new Date(event.startsAt);
      const at = start.getTime() - event.reminderMinutes * 60_000;
      if (at > now) list.push({ id: `event:${event.id}`, title: event.title, body: `Starts at ${timeLabel(start)}${event.location ? ` · ${event.location}` : ''}`, at });
    }
    for (const message of chatReminders ? messages : []) {
      const reminder = message.reminder;
      if (!reminder || reminder.doneBy.includes(me.id)) continue;
      const at = new Date(reminder.remindAt).getTime();
      if (at > now) list.push({ id: `message:${message.id}`, title: 'Reminder', body: message.text, at });
    }
    return list.sort((a, b) => a.at - b.at).slice(0, MAX_SCHEDULED);
  }, [events, messages, me.id, eventReminders, chatReminders]);

  // A plain string, so the effect runs only when something that matters changed.
  const signature = JSON.stringify(reminders);

  useEffect(() => {
    let cancelled = false;
    const schedule = async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (reminders.length === 0 || cancelled) return;

      let { status } = await Notifications.getPermissionsAsync();
      // The question is asked only once someone actually has a reminder to be told about.
      if (status === 'undetermined') status = (await Notifications.requestPermissionsAsync()).status;
      if (status !== 'granted' || cancelled) return;

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Reminders', importance: Notifications.AndroidImportance.HIGH });
      }
      for (const reminder of reminders) {
        if (cancelled) return;
        await Notifications.scheduleNotificationAsync({
          identifier: reminder.id,
          content: { title: reminder.title, body: reminder.body },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(reminder.at), channelId: CHANNEL },
        });
      }
    };
    schedule().catch(() => {
      // Reminders are a convenience. If the phone refuses, the rest of the app carries on.
    });
    return () => {
      cancelled = true;
    };
    // `reminders` is read through its signature.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return null;
}
