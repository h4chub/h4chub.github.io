# Runs after "bubblewrap update": teaches the launcher your Meta username and hands it to the game as #me=name.
# Asking never holds up the launch. The answer is kept for next time, and if Meta says no the game just carries on without it.
import json
APP = json.load(open('twa-manifest.json'))['applicationId']; J = 'app/src/main/java/io/github/h4chub/spotless/LauncherActivity.java'; G = 'app/build.gradle'
def edit(p, rs):
    s = open(p).read()
    for a, b in rs: assert s.count(a) == 1, (p, a, s.count(a)); s = s.replace(a, b)
    open(p, 'w').write(s)
edit(J, [
 ('        super.onCreate(savedInstanceState);\n', '        super.onCreate(savedInstanceState);\n        askName(getApplicationContext());\n'),
 ('        return uri;\n', '''        String me = getSharedPreferences("spotless", 0).getString("me", "");
        if (!me.isEmpty()) uri = uri.buildUpon().encodedFragment("me=" + Uri.encode(me)).build();
        return uri;
'''),
 ('    @Override\n    protected void onCreate(', '''    private static void askName(final android.content.Context app) {
        Thread t = new Thread(() -> {
            try {
                com.meta.horizon.platform.ovr.Core.asyncInitialize("''' + APP + '''", app);
                final boolean[] done = {false};
                com.meta.horizon.platform.ovr.requests.Users.getLoggedInUser().onSuccess(u -> {
                    String n = u.getOculusID(); done[0] = true;
                    android.util.Log.i("Spotless", "username " + (n == null || n.isEmpty() ? "is empty" : "received"));
                    if (n != null && !n.isEmpty()) app.getSharedPreferences("spotless", 0).edit().putString("me", n).apply();
                }).onError(e -> { done[0] = true; android.util.Log.w("Spotless", "no username: " + e.getMessage()); });
                for (int i = 0; i < 60 && !done[0]; i++) { com.meta.horizon.platform.ovr.requests.Request.runCallbacks(); Thread.sleep(200); }
            } catch (Throwable e) { android.util.Log.w("Spotless", "no username: " + e); }
        }, "username");
        t.setDaemon(true);
        t.start();
    }

    @Override
    protected void onCreate('''),
])
edit(G, [
 ('            minifyEnabled true\n', "            minifyEnabled true\n            proguardFiles 'spotless.pro'\n"),
 ('        // The name for the application\n', "        ndk { abiFilters 'arm64-v8a' }\n\n        // The name for the application\n"),
])
open('app/spotless.pro', 'w').write('-keep class com.meta.horizon.platform.ovr.** { *; }\n-dontwarn com.meta.horizon.**\n')
edit(G, [("    implementation fileTree(include: ['*.jar'], dir: 'libs')\n", "    implementation fileTree(include: ['*.jar'], dir: 'libs')\n    implementation 'com.meta.horizon.platform.ovr:android-platform-sdk:77'\n")])
print('launcher patched for app', APP)
