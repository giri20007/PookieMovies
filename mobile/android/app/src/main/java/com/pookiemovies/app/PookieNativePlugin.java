package com.pookiemovies.app;

import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Native bridge plugin giving the exact PookieMovies web UI:
 * - Hardware-accelerated Media3 / ExoPlayer playback (online + offline)
 * - Real device-file downloads via Android DownloadManager (no IndexedDB limits)
 * - Persistent offline downloads list accessible even with zero internet
 */
@CapacitorPlugin(name = "PookieNative")
public class PookieNativePlugin extends Plugin {
    private static final String PREFS = "pookiemovies_native_downloads";
    private static final String KEY_ITEMS = "items_json";

    @PluginMethod
    public void playVideo(PluginCall call) {
        String url = call.getString("url", "");
        String title = call.getString("title", "PookieMovies");
        if (url == null || url.isEmpty()) {
            call.reject("Missing url");
            return;
        }

        ArrayList<String> subUrls = new ArrayList<>();
        ArrayList<String> subLangs = new ArrayList<>();
        JSArray subs = call.getArray("subtitles");
        if (subs != null) {
            for (int i = 0; i < subs.length(); i++) {
                try {
                    JSONObject s = subs.getJSONObject(i);
                    String su = s.optString("url", "");
                    if (!su.isEmpty()) {
                        subUrls.add(su);
                        subLangs.add(s.optString("lang", "en"));
                    }
                } catch (Exception ignored) { }
            }
        }

        Intent intent = new Intent(getContext(), NativePlayerActivity.class);
        intent.putExtra(NativePlayerActivity.EXTRA_URL, url);
        intent.putExtra(NativePlayerActivity.EXTRA_TITLE, title);
        intent.putStringArrayListExtra(NativePlayerActivity.EXTRA_SUB_URLS, subUrls);
        intent.putStringArrayListExtra(NativePlayerActivity.EXTRA_SUB_LANGS, subLangs);
        getActivity().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void downloadVideo(PluginCall call) {
        String url = call.getString("url", "");
        String title = call.getString("title", "PookieMovie");
        String rawName = call.getString("fileName", "");
        String posterUrl = call.getString("posterUrl", "");
        String qualityBadge = call.getString("qualityBadge", "HD");

        if (url == null || !url.startsWith("http")) {
            call.reject("Invalid download URL");
            return;
        }

        try {
            String safeBase = title.replaceAll("[^a-zA-Z0-9._ -]", "").trim();
            if (safeBase.isEmpty()) safeBase = "PookieMovie";
            if (safeBase.length() > 44) safeBase = safeBase.substring(0, 44);
            String ext = rawName != null && rawName.toLowerCase().contains(".mkv") ? "mkv" : "mp4";
            String fileName = safeBase + "_" + qualityBadge.replace(" ", "") + "_" + (System.currentTimeMillis() % 10000) + "." + ext;

            DownloadManager dm = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url))
                .setTitle(title)
                .setDescription("Downloading " + qualityBadge + " for offline playback")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setAllowedOverMetered(true)
                .setAllowedOverRoaming(true)
                .setDestinationInExternalFilesDir(getContext(), Environment.DIRECTORY_MOVIES, fileName);

            long dmId = dm.enqueue(req);
            File dest = new File(getContext().getExternalFilesDir(Environment.DIRECTORY_MOVIES), fileName);
            String id = "dl_" + dmId;

            JSONObject entry = new JSONObject();
            entry.put("id", id);
            entry.put("dmId", dmId);
            entry.put("title", title);
            entry.put("posterUrl", posterUrl);
            entry.put("qualityBadge", qualityBadge);
            entry.put("fileName", fileName);
            entry.put("localUri", Uri.fromFile(dest).toString());
            entry.put("createdAt", System.currentTimeMillis());

            JSONArray arr = loadItems();
            JSONArray next = new JSONArray();
            next.put(entry);
            for (int i = 0; i < arr.length(); i++) {
                next.put(arr.get(i));
            }
            saveItems(next);

            JSObject ret = new JSObject();
            ret.put("id", id);
            ret.put("dmId", dmId);
            ret.put("fileName", fileName);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Download failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void listDownloads(PluginCall call) {
        try {
            DownloadManager dm = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            JSONArray arr = loadItems();
            JSArray out = new JSArray();

            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                long dmId = o.optLong("dmId", -1L);
                int status = -1;
                long received = 0L;
                long total = 0L;
                String localUri = o.optString("localUri", "");

                if (dmId > 0 && dm != null) {
                    Cursor c = dm.query(new DownloadManager.Query().setFilterById(dmId));
                    if (c != null) {
                        try {
                            if (c.moveToFirst()) {
                                status = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                                received = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                                total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                                String qUri = c.getString(c.getColumnIndexOrThrow(DownloadManager.COLUMN_LOCAL_URI));
                                if (qUri != null && !qUri.isEmpty()) localUri = qUri;
                            }
                        } finally {
                            c.close();
                        }
                    }
                }

                String statusLabel = "queued";
                if (status == DownloadManager.STATUS_SUCCESSFUL) statusLabel = "completed";
                else if (status == DownloadManager.STATUS_RUNNING) statusLabel = "downloading";
                else if (status == DownloadManager.STATUS_PAUSED) statusLabel = "paused";
                else if (status == DownloadManager.STATUS_FAILED) statusLabel = "failed";

                JSObject item = new JSObject();
                item.put("id", o.optString("id"));
                item.put("title", o.optString("title"));
                item.put("posterUrl", o.optString("posterUrl"));
                item.put("qualityBadge", o.optString("qualityBadge"));
                item.put("fileName", o.optString("fileName"));
                item.put("localUri", localUri);
                item.put("status", statusLabel);
                item.put("receivedBytes", received);
                item.put("totalBytes", total);
                out.put(item);
            }

            JSObject ret = new JSObject();
            ret.put("items", out);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Could not list downloads: " + e.getMessage());
        }
    }

    @PluginMethod
    public void deleteDownload(PluginCall call) {
        String id = call.getString("id", "");
        if (id == null || id.isEmpty()) {
            call.reject("Missing id");
            return;
        }
        try {
            DownloadManager dm = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            JSONArray arr = loadItems();
            JSONArray next = new JSONArray();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                if (id.equals(o.optString("id"))) {
                    long dmId = o.optLong("dmId", -1L);
                    if (dmId > 0 && dm != null) {
                        try { dm.remove(dmId); } catch (Exception ignored) { }
                    }
                    String fName = o.optString("fileName", "");
                    if (!fName.isEmpty()) {
                        File f = new File(getContext().getExternalFilesDir(Environment.DIRECTORY_MOVIES), fName);
                        if (f.exists()) f.delete();
                    }
                } else {
                    next.put(o);
                }
            }
            saveItems(next);
            call.resolve();
        } catch (Exception e) {
            call.reject("Delete failed: " + e.getMessage());
        }
    }

    private JSONArray loadItems() {
        SharedPreferences sp = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            return new JSONArray(sp.getString(KEY_ITEMS, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    private void saveItems(JSONArray arr) {
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_ITEMS, arr.toString())
            .apply();
    }
}
