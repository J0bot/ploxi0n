package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Events;
import android.provider.CalendarContract.Instances;
import com.getcapacitor.JSArray;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.TimeZone;

/* ▦ PloxiAgenda sur Android (2.1.0) : le contrat de l'iPhone (Plugions.swift). Android n'a pas de rappels à lui : ils sont refusés en clair. */
@CapacitorPlugin(name = "PloxiAgenda", permissions = @Permission(alias = "agenda", strings = { Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR }))
public class PloxiAgenda extends Plugin {
    @PluginMethod public void evenements(PluginCall c) { avec(c); }
    @PluginMethod public void ajouter(PluginCall c) { avec(c); }
    @PluginMethod public void retirer(PluginCall c) { avec(c); }
    @PluginMethod public void rappels(PluginCall c) { c.reject("les Rappels sont une app de l'iPhone", "SEULEMENT_IPHONE"); }
    @PluginMethod public void rappelAjouter(PluginCall c) { rappels(c); }
    @PluginMethod public void rappelFait(PluginCall c) { rappels(c); }
    private void avec(PluginCall c) { if (getPermissionState("agenda") != PermissionState.GRANTED) requestPermissionForAlias("agenda", c, "apres"); else execute(() -> faire(c)); }
    @PermissionCallback private void apres(PluginCall c) { if (getPermissionState("agenda") == PermissionState.GRANTED) execute(() -> faire(c)); else c.reject("accès au Calendrier refusé"); }

    private void faire(PluginCall c) {
        ContentResolver r = getContext().getContentResolver();
        try {
            if (c.getMethodName().equals("evenements")) {
                long jour = System.currentTimeMillis() / 86400000L * 86400000L, a = c.getDouble("debut", (double) jour).longValue(), b = c.getDouble("fin", a + 14 * 86400000.0).longValue(); JSArray l = new JSArray();
                Uri.Builder u = Instances.CONTENT_URI.buildUpon(); ContentUris.appendId(u, a); ContentUris.appendId(u, b);
                try (Cursor q = r.query(u.build(), new String[] { Instances.EVENT_ID, Instances.TITLE, Instances.EVENT_LOCATION, Instances.ALL_DAY, Instances.CALENDAR_DISPLAY_NAME, Instances.BEGIN, Instances.END, Instances.CUSTOM_APP_PACKAGE }, null, null, Instances.BEGIN)) {
                    while (q != null && q.moveToNext() && l.length() < 2000) l.put(o("id", q.getString(0), "titre", n(q.getString(1)), "lieu", n(q.getString(2)), "journee", q.getInt(3) == 1, "agenda", n(q.getString(4)), "debut", q.getLong(5), "fin", q.getLong(6), "ploxi0n", getContext().getPackageName().equals(q.getString(7))));
                }
                c.resolve(o("evenements", l));
            } else if (c.getMethodName().equals("ajouter")) {
                String t = c.getString("titre", ""); Double d = c.getDouble("debut"); if (t.isEmpty() || d == null) { c.reject("ajouter : un titre et un début"); return; }
                long agenda = -1; try (Cursor q = r.query(Calendars.CONTENT_URI, new String[] { Calendars._ID }, Calendars.CALENDAR_ACCESS_LEVEL + " >= 500 AND " + Calendars.VISIBLE + " = 1", null, Calendars.IS_PRIMARY + " DESC")) { if (q != null && q.moveToFirst()) agenda = q.getLong(0); }
                if (agenda < 0) { c.reject("aucun agenda où écrire sur ce téléphone"); return; }
                ContentValues v = new ContentValues(); v.put(Events.CALENDAR_ID, agenda); v.put(Events.TITLE, t); v.put(Events.DTSTART, d.longValue()); v.put(Events.DTEND, c.getDouble("fin", d + 3600000).longValue()); v.put(Events.ALL_DAY, Boolean.TRUE.equals(c.getBoolean("journee", false)) ? 1 : 0); v.put(Events.EVENT_TIMEZONE, TimeZone.getDefault().getID());
                v.put(Events.EVENT_LOCATION, c.getString("lieu")); v.put(Events.DESCRIPTION, c.getString("notes")); v.put(Events.CUSTOM_APP_PACKAGE, getContext().getPackageName()); v.put(Events.CUSTOM_APP_URI, "ploxi0n://px/agenda");
                Uri u = r.insert(Events.CONTENT_URI, v); if (u == null) throw new Exception("refusé"); long id = ContentUris.parseId(u); Double m = c.getDouble("rappelMin");
                if (m != null) { ContentValues w = new ContentValues(); w.put(CalendarContract.Reminders.EVENT_ID, id); w.put(CalendarContract.Reminders.MINUTES, m.intValue()); w.put(CalendarContract.Reminders.METHOD, CalendarContract.Reminders.METHOD_ALERT); r.insert(CalendarContract.Reminders.CONTENT_URI, w); }
                c.resolve(o("id", String.valueOf(id)));
            } else {
                String id = c.getString("id", ""); if (!id.matches("\\d+")) { c.reject("événement introuvable"); return; }
                // ploxi0n n'enlève que ce qu'il a ajouté
                Uri u = ContentUris.withAppendedId(Events.CONTENT_URI, Long.parseLong(id)); boolean mien = false; try (Cursor q = r.query(u, new String[] { Events.CUSTOM_APP_PACKAGE }, null, null, null)) { mien = q != null && q.moveToFirst() && getContext().getPackageName().equals(q.getString(0)); }
                if (mien && r.delete(u, null, null) > 0) c.resolve(); else c.reject("ploxi0n n'enlève que ce qu'il a ajouté");
            }
        } catch (Exception e) { c.reject("l'agenda : " + e.getMessage()); }
    }
    private static String n(String s) { return s == null ? "" : s; }
}
