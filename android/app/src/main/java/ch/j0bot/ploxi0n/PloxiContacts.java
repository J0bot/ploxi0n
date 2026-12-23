package ch.j0bot.ploxi0n;

import android.Manifest;
import android.database.Cursor;
import android.provider.ContactsContract;
import android.provider.ContactsContract.CommonDataKinds;
import android.provider.ContactsContract.Data;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.LinkedHashMap;
import java.util.Map;

/*
 * ◍ PloxiContacts sur Android (2.1.0) : le même contrat que l'iPhone (AppDelegate.swift), en lecture seule.
 *   lister() → { contacts: [{ prenom, famille, org, tels, mails, social, anniversaire? « --MM-JJ » }] }
 */
@CapacitorPlugin(name = "PloxiContacts", permissions = @Permission(alias = "contacts", strings = { Manifest.permission.READ_CONTACTS }))
public class PloxiContacts extends Plugin {

    private static class Fiche {
        String prenom = "", famille = "", org = "", nom = "", naissance = null;
        final JSArray tels = new JSArray(), mails = new JSArray();
        final JSObject social = new JSObject();
    }

    @PluginMethod
    public void lister(PluginCall call) {
        if (getPermissionState("contacts") != PermissionState.GRANTED) { requestPermissionForAlias("contacts", call, "apres"); return; }
        execute(() -> lire(call));
    }

    @PermissionCallback
    private void apres(PluginCall call) {
        if (getPermissionState("contacts") == PermissionState.GRANTED) execute(() -> lire(call)); else call.reject("accès aux Contacts refusé");
    }

    private static String s(Cursor c, String k) { int i = c.getColumnIndex(k); String v = i < 0 ? null : c.getString(i); return v == null ? "" : v; }

    private void lire(PluginCall call) {
        Map<Long, Fiche> m = new LinkedHashMap<>();
        String[] types = { CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE, CommonDataKinds.Phone.CONTENT_ITEM_TYPE, CommonDataKinds.Email.CONTENT_ITEM_TYPE,
                CommonDataKinds.Organization.CONTENT_ITEM_TYPE, CommonDataKinds.Event.CONTENT_ITEM_TYPE };
        String[] colonnes = { Data.CONTACT_ID, Data.MIMETYPE, Data.DISPLAY_NAME, Data.DATA1, Data.DATA2, Data.DATA3 };
        try (Cursor c = getContext().getContentResolver().query(Data.CONTENT_URI, colonnes, Data.MIMETYPE + " IN (?,?,?,?,?)", types, Data.CONTACT_ID)) {
            while (c != null && c.moveToNext()) {
                Fiche f = m.computeIfAbsent(c.getLong(0), (k) -> new Fiche());
                String t = c.getString(1), v = s(c, Data.DATA1);
                f.nom = s(c, Data.DISPLAY_NAME);
                if (CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE.equals(t)) { f.prenom = s(c, CommonDataKinds.StructuredName.GIVEN_NAME); f.famille = s(c, CommonDataKinds.StructuredName.FAMILY_NAME); }
                else if (v.isEmpty()) continue;
                else if (CommonDataKinds.Phone.CONTENT_ITEM_TYPE.equals(t)) f.tels.put(v);
                else if (CommonDataKinds.Email.CONTENT_ITEM_TYPE.equals(t)) f.mails.put(v);
                else if (CommonDataKinds.Organization.CONTENT_ITEM_TYPE.equals(t)) f.org = v;
                else if (CommonDataKinds.Event.CONTENT_ITEM_TYPE.equals(t) && String.valueOf(CommonDataKinds.Event.TYPE_BIRTHDAY).equals(s(c, CommonDataKinds.Event.TYPE))) {
                    java.util.regex.Matcher d = java.util.regex.Pattern.compile("(\\d{2})-(\\d{2})$").matcher(v);
                    if (d.find()) f.naissance = "--" + d.group(1) + "-" + d.group(2);
                }
            }
        } catch (Exception e) { call.reject("les Contacts : " + e.getMessage()); return; }
        JSArray l = new JSArray();
        for (Fiche f : m.values()) {
            JSObject o = new JSObject();
            o.put("prenom", f.prenom.isEmpty() && f.famille.isEmpty() ? f.nom : f.prenom); o.put("famille", f.famille); o.put("org", f.org);
            o.put("tels", f.tels); o.put("mails", f.mails); o.put("social", f.social);
            if (f.naissance != null) o.put("anniversaire", f.naissance);
            l.put(o);
        }
        JSObject r = new JSObject(); r.put("contacts", l); call.resolve(r);
    }
}
